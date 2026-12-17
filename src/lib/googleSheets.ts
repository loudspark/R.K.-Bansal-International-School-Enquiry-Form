import type {
  ConnectedSheetInfo,
  EnquirySubmissionPayload,
  SavedEnquiryRow,
} from '../types';

export const DEFAULT_SPREADSHEET_TITLE =
  'R.K. Bansal International School - Enquiries 2027-28';
export const DEFAULT_TAB_TITLE = 'Enquiries 2027-28';

export const SHEET_HEADERS = [
  'Academic Year',
  'Date',
  'Time',
  'Student Name',
  'Gender',
  'Enquiry for Class',
  'Date of Birth',
  "Father's / Guardian's Name",
  "Father's Occupation",
  "Father's Mobile No.",
  "Father's WhatsApp No.",
  "Mother's / Guardian's Name",
  'Address',
  'Current School',
];

export class WorkspaceAuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.name = 'WorkspaceAuthError';
    this.status = status;
  }
}

async function googleFetch(url: string, accessToken: string, init?: RequestInit) {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (res.status === 401) {
    throw new WorkspaceAuthError(
      'Your Google session expired. Please reconnect your Google account to continue.',
      401
    );
  }

  if (!res.ok) {
    let message = `Google API request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.error?.message) {
        message = errBody.error.message;
      }
    } catch {
      // ignore json parse failure
    }
    throw new Error(message);
  }

  return res.json();
}

export function extractSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (urlMatch?.[1]) {
    return urlMatch[1];
  }

  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

export async function findExistingEnquirySheet(
  accessToken: string
): Promise<ConnectedSheetInfo | null> {
  const query = encodeURIComponent(
    `name = '${DEFAULT_SPREADSHEET_TITLE}' and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false`
  );
  const data = await googleFetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name)&orderBy=modifiedTime desc&pageSize=1`,
    accessToken
  );

  const file = data?.files?.[0];
  if (!file?.id) return null;

  return getSpreadsheetMetadata(accessToken, file.id);
}

export async function getSpreadsheetMetadata(
  accessToken: string,
  spreadsheetId: string
): Promise<ConnectedSheetInfo> {
  const data = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties(sheetId,title)`,
    accessToken
  );

  const firstSheetTitle = data?.sheets?.[0]?.properties?.title || 'Sheet1';
  return {
    spreadsheetId: data.spreadsheetId,
    title: data.properties?.title || 'Connected Spreadsheet',
    sheetTitle: firstSheetTitle,
    spreadsheetUrl:
      data.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
  };
}

export async function createEnquirySheet(
  accessToken: string
): Promise<ConnectedSheetInfo> {
  const created = await googleFetch(
    'https://sheets.googleapis.com/v4/spreadsheets',
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        properties: {
          title: DEFAULT_SPREADSHEET_TITLE,
        },
        sheets: [
          {
            properties: {
              title: DEFAULT_TAB_TITLE,
              gridProperties: {
                frozenRowCount: 1,
              },
            },
          },
        ],
      }),
    }
  );

  const spreadsheetId: string = created.spreadsheetId;
  const sheetId: number = created.sheets?.[0]?.properties?.sheetId ?? 0;
  const sheetTitle: string =
    created.sheets?.[0]?.properties?.title || DEFAULT_TAB_TITLE;

  await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(
      `${sheetTitle}!A1:N1`
    )}?valueInputOption=RAW`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        range: `${sheetTitle}!A1:N1`,
        values: [SHEET_HEADERS],
      }),
    }
  );

  await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            repeatCell: {
              range: {
                sheetId,
                startRowIndex: 0,
                endRowIndex: 1,
                startColumnIndex: 0,
                endColumnIndex: SHEET_HEADERS.length,
              },
              cell: {
                userEnteredFormat: {
                  backgroundColor: { red: 0.12, green: 0.11, blue: 0.1 },
                  textFormat: {
                    foregroundColor: { red: 1, green: 1, blue: 1 },
                    bold: true,
                    fontSize: 10,
                  },
                  horizontalAlignment: 'LEFT',
                  verticalAlignment: 'MIDDLE',
                },
              },
              fields:
                'userEnteredFormat(backgroundColor,textFormat,horizontalAlignment,verticalAlignment)',
            },
          },
          {
            updateDimensionProperties: {
              range: {
                sheetId,
                dimension: 'ROWS',
                startIndex: 0,
                endIndex: 1,
              },
              properties: { pixelSize: 36 },
              fields: 'pixelSize',
            },
          },
          {
            autoResizeDimensions: {
              dimensions: {
                sheetId,
                dimension: 'COLUMNS',
                startIndex: 0,
                endIndex: SHEET_HEADERS.length,
              },
            },
          },
        ],
      }),
    }
  );

  return {
    spreadsheetId,
    title: created.properties?.title || DEFAULT_SPREADSHEET_TITLE,
    sheetTitle,
    spreadsheetUrl:
      created.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
  };
}

export async function checkFirstRowIsEmpty(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string
): Promise<boolean> {
  const data = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(
      `${sheetTitle}!A1:N1`
    )}`,
    accessToken
  );

  const row = data?.values?.[0];
  return !row || row.every((cell: string) => !String(cell).trim());
}

export async function writeHeaderRow(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string
): Promise<void> {
  await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(
      `${sheetTitle}!A1:N1`
    )}?valueInputOption=RAW`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        range: `${sheetTitle}!A1:N1`,
        values: [SHEET_HEADERS],
      }),
    }
  );
}

export async function appendEnquiryRow(
  accessToken: string,
  sheet: ConnectedSheetInfo,
  payload: EnquirySubmissionPayload
): Promise<void> {
  const row = [
    payload.academicYear,
    payload.submissionDate,
    payload.submissionTime,
    payload.studentName,
    payload.gender,
    payload.enquiryForClass,
    payload.dateOfBirth,
    payload.fatherName,
    payload.fatherOccupation,
    payload.fatherMobile,
    payload.fatherWhatsApp,
    payload.motherName,
    payload.address,
    payload.currentSchool,
  ];

  await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${
      sheet.spreadsheetId
    }/values/${encodeURIComponent(
      `${sheet.sheetTitle}!A1`
    )}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        values: [row],
      }),
    }
  );
}

export async function fetchEnquiryRows(
  accessToken: string,
  sheet: ConnectedSheetInfo
): Promise<SavedEnquiryRow[]> {
  const data = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${
      sheet.spreadsheetId
    }/values/${encodeURIComponent(`${sheet.sheetTitle}!A2:N500`)}`,
    accessToken
  );

  const values: string[][] = data?.values || [];
  return values
    .map((cols, idx) => ({
      rowIndex: idx + 2,
      academicYear: cols[0] ?? '',
      submissionDate: cols[1] ?? '',
      submissionTime: cols[2] ?? '',
      studentName: cols[3] ?? '',
      gender: cols[4] ?? '',
      enquiryForClass: cols[5] ?? '',
      dateOfBirth: cols[6] ?? '',
      fatherName: cols[7] ?? '',
      fatherOccupation: cols[8] ?? '',
      fatherMobile: cols[9] ?? '',
      fatherWhatsApp: cols[10] ?? '',
      motherName: cols[11] ?? '',
      address: cols[12] ?? '',
      currentSchool: cols[13] ?? '',
    }))
    .filter((row) => row.studentName || row.fatherName || row.motherName)
    .reverse();
}
