const FIREBASE_SDK_BASE = 'https://www.gstatic.com/firebasejs/11.6.0';
const SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/drive.file',
];

const DEFAULT_SPREADSHEET_TITLE =
  'R.K. Bansal International School - Enquiries 2027-28';
const DEFAULT_TAB_TITLE = 'Enquiries 2027-28';

const SHEET_HEADERS = [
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

// State (access token stored strictly in memory)
let auth = null;
let provider = null;
let firebaseAuthLib = null;
let isSigningIn = false;
let cachedAccessToken = null;
let currentUser = null;
let connectedSheet = null;
let isOwnerUnlocked = false;
let savedRows = [];
let pendingSheetAction = null;
let needsReconnect = false;

// DOM Elements
const loadingScreen = document.getElementById('loading-screen');
const authScreen = document.getElementById('auth-screen');
const parentView = document.getElementById('parent-view');
const ownerView = document.getElementById('owner-view');

const authNotice = document.getElementById('auth-notice');
const googleSigninBtn = document.getElementById('google-signin-btn');
const googleSigninLabel = document.getElementById('google-signin-label');

const enquiryForm = document.getElementById('enquiry-form');
const welcomeCard = document.getElementById('welcome-card');
const liveDatetimeEl = document.getElementById('live-datetime');
const formErrorBanner = document.getElementById('form-error-banner');
const formErrorText = document.getElementById('form-error-text');
const reconnectBtn = document.getElementById('reconnect-btn');
const submitFormBtn = document.getElementById('submit-form-btn');
const resetFormBtn = document.getElementById('reset-form-btn');
const fillAnotherBtn = document.getElementById('fill-another-btn');

const fatherMobileInput = document.getElementById('fatherMobile');
const fatherWhatsAppInput = document.getElementById('fatherWhatsApp');
const copyMobileBtn = document.getElementById('copy-mobile-btn');

const openOwnerBtn = document.getElementById('open-owner-btn');
const lockBackBtn = document.getElementById('lock-back-btn');
const signoutBtn = document.getElementById('signout-btn');
const ownerEmailLabel = document.getElementById('owner-email-label');
const ownerSheetStatus = document.getElementById('owner-sheet-status');
const openGoogleSheetLink = document.getElementById('open-google-sheet-link');
const openSheetSettingsBtn = document.getElementById('open-sheet-settings-btn');
const printBlankBtn = document.getElementById('print-blank-btn');
const ownerSetupError = document.getElementById('owner-setup-error');

const recordsCountHeading = document.getElementById('records-count-heading');
const recordsSheetName = document.getElementById('records-sheet-name');
const recordsSearchInput = document.getElementById('records-search');
const refreshRecordsBtn = document.getElementById('refresh-records-btn');
const exportCsvBtn = document.getElementById('export-csv-btn');
const recordsErrorBox = document.getElementById('records-error-box');
const recordsBody = document.getElementById('records-body');

const ownerPinModal = document.getElementById('owner-pin-modal');
const ownerPinTitle = document.getElementById('owner-pin-title');
const ownerPinDesc = document.getElementById('owner-pin-desc');
const ownerPinForm = document.getElementById('owner-pin-form');
const ownerPinLabel = document.getElementById('owner-pin-label');
const ownerPinInput = document.getElementById('owner-pin-input');
const confirmPinGroup = document.getElementById('confirm-pin-group');
const ownerPinConfirm = document.getElementById('owner-pin-confirm');
const pinError = document.getElementById('pin-error');
const forgotPinBtn = document.getElementById('forgot-pin-btn');
const submitPinBtn = document.getElementById('submit-pin-btn');
const closePinModalBtn = document.getElementById('close-pin-modal');
const cancelPinBtn = document.getElementById('cancel-pin-btn');

const sheetModal = document.getElementById('sheet-modal');
const closeSheetModalBtn = document.getElementById('close-sheet-modal');
const sheetModalEmail = document.getElementById('sheet-modal-email');
const activeSheetBox = document.getElementById('active-sheet-box');
const activeSheetTitle = document.getElementById('active-sheet-title');
const activeSheetTab = document.getElementById('active-sheet-tab');
const activeSheetOpenLink = document.getElementById('active-sheet-open-link');
const sheetModalError = document.getElementById('sheet-modal-error');
const sheetConfirmBox = document.getElementById('sheet-confirm-box');
const sheetConfirmText = document.getElementById('sheet-confirm-text');
const sheetConfirmCancel = document.getElementById('sheet-confirm-cancel');
const sheetConfirmOk = document.getElementById('sheet-confirm-ok');
const sheetControlsBox = document.getElementById('sheet-controls-box');
const linkSheetForm = document.getElementById('link-sheet-form');
const sheetUrlInput = document.getElementById('sheet-url-input');
const createNewSheetBtn = document.getElementById('create-new-sheet-btn');

function renderSchoolCrests() {
  const crestSvg = `
    <svg viewBox="0 0 120 132" fill="none" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;" aria-label="R.K. Bansal International School Crest">
      <path d="M12 14 C38 8, 82 8, 108 14 L108 66 C108 94, 86 113, 60 124 C34 113, 12 94, 12 66 Z" fill="#ECEAE4" stroke="#1C1A17" stroke-width="6" stroke-linejoin="round" />
      <path d="M20 21 C42 16, 78 16, 100 21 L100 66 C100 89, 82 105, 60 115 C38 105, 20 89, 20 66 Z" fill="none" stroke="#1C1A17" stroke-width="1.5" />
      <g stroke="#1C1A17" stroke-width="1.6" stroke-linecap="round">
        <line x1="60" y1="24" x2="60" y2="33" />
        <line x1="46" y1="27" x2="50" y2="35" />
        <line x1="74" y1="27" x2="70" y2="35" />
        <line x1="34" y1="36" x2="41" y2="41" />
        <line x1="86" y1="36" x2="79" y2="41" />
        <line x1="28" y1="48" x2="36" y2="50" />
        <line x1="92" y1="48" x2="84" y2="50" />
        <line x1="53" y1="25" x2="55" y2="33" />
        <line x1="67" y1="25" x2="65" y2="33" />
        <line x1="39" y1="31" x2="45" y2="38" />
        <line x1="81" y1="31" x2="75" y2="38" />
      </g>
      <path d="M42 56 A18 18 0 0 1 78 56 Z" fill="#ECEAE4" stroke="#1C1A17" stroke-width="2.2" />
      <path d="M48 56 A12 12 0 0 1 72 56" fill="none" stroke="#1C1A17" stroke-width="1.4" />
      <path d="M32 54 C42 51, 52 53, 60 59 C68 53, 78 51, 88 54 L88 78 C78 75, 68 77, 60 83 C52 77, 42 75, 32 78 Z" fill="#ECEAE4" stroke="#1C1A17" stroke-width="2.4" stroke-linejoin="round" />
      <line x1="60" y1="59" x2="60" y2="83" stroke="#1C1A17" stroke-width="2.2" />
      <path d="M37 60 C44 58, 51 60, 56 64" stroke="#1C1A17" stroke-width="1.3" stroke-linecap="round" />
      <path d="M37 66 C44 64, 51 66, 56 70" stroke="#1C1A17" stroke-width="1.3" stroke-linecap="round" />
      <path d="M37 72 C44 70, 51 72, 56 76" stroke="#1C1A17" stroke-width="1.3" stroke-linecap="round" />
      <path d="M83 60 C76 58, 69 60, 64 64" stroke="#1C1A17" stroke-width="1.3" stroke-linecap="round" />
      <path d="M83 66 C76 64, 69 66, 64 70" stroke="#1C1A17" stroke-width="1.3" stroke-linecap="round" />
      <path d="M83 72 C76 70, 69 72, 64 76" stroke="#1C1A17" stroke-width="1.3" stroke-linecap="round" />
      <path d="M27 83 C40 89, 80 89, 93 83 L89 96 C78 101, 42 101, 31 96 Z" fill="#ECEAE4" stroke="#1C1A17" stroke-width="2" stroke-linejoin="round" />
      ${[39, 49.5, 60, 70.5, 81]
        .map((cx, i) => {
          const cy = i === 2 ? 93 : i === 1 || i === 3 ? 92.4 : 91.2;
          return `<path d="M${cx} ${cy - 3.6} L${cx + 1.05} ${cy - 1.1} L${cx + 3.6} ${cy - 0.9} L${cx + 1.65} ${cy + 0.85} L${cx + 2.25} ${cy + 3.4} L${cx} ${cy + 2.0} L${cx - 2.25} ${cy + 3.4} L${cx - 1.65} ${cy + 0.85} L${cx - 3.6} ${cy - 0.9} L${cx - 1.05} ${cy - 1.1} Z" fill="#1C1A17" />`;
        })
        .join('')}
    </svg>
  `;

  document.querySelectorAll('.crest-slot').forEach((slot) => {
    const size = slot.getAttribute('data-crest');
    slot.style.width = size === 'large' ? '80px' : '72px';
    slot.style.height = size === 'large' ? '88px' : '80px';
    slot.style.flexShrink = '0';
    slot.innerHTML = crestSvg;
  });
}

function formatDateAndTime(date) {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  const hours24 = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const ampm = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = String(hours24 % 12 || 12).padStart(2, '0');
  return {
    dateStr: `${day}/${month}/${year}`,
    timeStr: `${hours12}:${minutes} ${ampm}`,
  };
}

function updateLiveDateTime() {
  const { dateStr, timeStr } = formatDateAndTime(new Date());
  liveDatetimeEl.textContent = `${dateStr} · ${timeStr}`;
}

function formatDobForSheet(isoDate) {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function getSheetStorageKey(email) {
  return `rkbis_sheet_id_${(email || 'default').toLowerCase()}`;
}

function getOwnerPinStorageKey(email) {
  return `rkbis_owner_pin_${(email || 'default').toLowerCase()}`;
}

function showView(view) {
  loadingScreen.classList.add('hidden');
  authScreen.classList.add('hidden');
  parentView.classList.add('hidden');
  ownerView.classList.add('hidden');

  if (view === 'loading') loadingScreen.classList.remove('hidden');
  if (view === 'auth') authScreen.classList.remove('hidden');
  if (view === 'parent') parentView.classList.remove('hidden');
  if (view === 'owner') ownerView.classList.remove('hidden');
}

class WorkspaceAuthError extends Error {
  constructor(message) {
    super(message);
    this.name = 'WorkspaceAuthError';
  }
}

async function googleFetch(url, accessToken, init = {}) {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });

  if (res.status === 401) {
    throw new WorkspaceAuthError(
      'Session timed out. Please ask school desk staff to reconnect.'
    );
  }

  if (!res.ok) {
    let message = `Google API request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body && body.error && body.error.message) {
        message = body.error.message;
      }
    } catch {
      // ignore json parse failure
    }
    throw new Error(message);
  }

  return res.json();
}

function extractSpreadsheetId(input) {
  const trimmed = (input || '').trim();
  if (!trimmed) return null;
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) return match[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return null;
}

async function getSpreadsheetMetadata(accessToken, spreadsheetId) {
  const data = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties(sheetId,title)`,
    accessToken
  );
  const firstSheetTitle =
    (data.sheets && data.sheets[0] && data.sheets[0].properties && data.sheets[0].properties.title) ||
    'Sheet1';
  return {
    spreadsheetId: data.spreadsheetId,
    title: (data.properties && data.properties.title) || 'Connected Spreadsheet',
    sheetTitle: firstSheetTitle,
    spreadsheetUrl:
      data.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
  };
}

async function findExistingEnquirySheet(accessToken) {
  const query = encodeURIComponent(
    `name = '${DEFAULT_SPREADSHEET_TITLE}' and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false`
  );
  const data = await googleFetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name)&orderBy=modifiedTime desc&pageSize=1`,
    accessToken
  );
  const file = data.files && data.files[0];
  if (!file || !file.id) return null;
  return getSpreadsheetMetadata(accessToken, file.id);
}

async function createEnquirySheet(accessToken) {
  const created = await googleFetch(
    'https://sheets.googleapis.com/v4/spreadsheets',
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        properties: { title: DEFAULT_SPREADSHEET_TITLE },
        sheets: [
          {
            properties: {
              title: DEFAULT_TAB_TITLE,
              gridProperties: { frozenRowCount: 1 },
            },
          },
        ],
      }),
    }
  );

  const spreadsheetId = created.spreadsheetId;
  const sheetId =
    (created.sheets && created.sheets[0] && created.sheets[0].properties && created.sheets[0].properties.sheetId) ||
    0;
  const sheetTitle =
    (created.sheets && created.sheets[0] && created.sheets[0].properties && created.sheets[0].properties.title) ||
    DEFAULT_TAB_TITLE;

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
              range: { sheetId, dimension: 'ROWS', startIndex: 0, endIndex: 1 },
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
    title: (created.properties && created.properties.title) || DEFAULT_SPREADSHEET_TITLE,
    sheetTitle,
    spreadsheetUrl:
      created.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
  };
}

async function checkFirstRowIsEmpty(accessToken, spreadsheetId, sheetTitle) {
  const data = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(
      `${sheetTitle}!A1:N1`
    )}`,
    accessToken
  );
  const row = data.values && data.values[0];
  return !row || row.every((cell) => !String(cell).trim());
}

async function writeHeaderRow(accessToken, spreadsheetId, sheetTitle) {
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

async function appendEnquiryRow(accessToken, sheet, payload) {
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
      body: JSON.stringify({ values: [row] }),
    }
  );
}

async function fetchEnquiryRows(accessToken, sheet) {
  const data = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${
      sheet.spreadsheetId
    }/values/${encodeURIComponent(`${sheet.sheetTitle}!A2:N500`)}`,
    accessToken
  );

  const values = data.values || [];
  return values
    .map((cols, idx) => ({
      rowIndex: idx + 2,
      academicYear: cols[0] || '',
      submissionDate: cols[1] || '',
      submissionTime: cols[2] || '',
      studentName: cols[3] || '',
      gender: cols[4] || '',
      enquiryForClass: cols[5] || '',
      dateOfBirth: cols[6] || '',
      fatherName: cols[7] || '',
      fatherOccupation: cols[8] || '',
      fatherMobile: cols[9] || '',
      fatherWhatsApp: cols[10] || '',
      motherName: cols[11] || '',
      address: cols[12] || '',
      currentSchool: cols[13] || '',
    }))
    .filter((r) => r.studentName || r.fatherName || r.motherName)
    .reverse();
}

function updateOwnerRibbonUI() {
  ownerEmailLabel.textContent = (currentUser && currentUser.email) || '';
  sheetModalEmail.textContent = (currentUser && currentUser.email) || 'Google User';

  if (connectedSheet) {
    ownerSheetStatus.innerHTML = `Sheet: <strong style="color:#1c1a17">${escapeHtml(
      connectedSheet.title
    )}</strong>`;
    openGoogleSheetLink.href = connectedSheet.spreadsheetUrl;
    openGoogleSheetLink.classList.remove('hidden');
    recordsSheetName.textContent = connectedSheet.title;
    activeSheetBox.classList.remove('hidden');
    activeSheetTitle.textContent = connectedSheet.title;
    activeSheetTab.textContent = `Tab: ${connectedSheet.sheetTitle}`;
    activeSheetOpenLink.href = connectedSheet.spreadsheetUrl;
  } else {
    ownerSheetStatus.textContent = 'No spreadsheet connected';
    openGoogleSheetLink.classList.add('hidden');
    recordsSheetName.textContent = 'Google Sheets';
    activeSheetBox.classList.add('hidden');
  }
}

async function initializeSheetForUser(accessToken, email) {
  ownerSheetStatus.textContent = 'Connecting Google Sheet...';
  ownerSetupError.classList.add('hidden');

  try {
    const storageKey = getSheetStorageKey(email);
    const savedId = window.localStorage.getItem(storageKey);

    if (savedId) {
      try {
        connectedSheet = await getSpreadsheetMetadata(accessToken, savedId);
        updateOwnerRibbonUI();
        return;
      } catch (err) {
        if (err instanceof WorkspaceAuthError) throw err;
        window.localStorage.removeItem(storageKey);
      }
    }

    const existing = await findExistingEnquirySheet(accessToken);
    if (existing) {
      window.localStorage.setItem(storageKey, existing.spreadsheetId);
      connectedSheet = existing;
      updateOwnerRibbonUI();
      return;
    }

    const created = await createEnquirySheet(accessToken);
    window.localStorage.setItem(storageKey, created.spreadsheetId);
    connectedSheet = created;
    updateOwnerRibbonUI();
  } catch (err) {
    if (err instanceof WorkspaceAuthError) {
      cachedAccessToken = null;
      needsReconnect = true;
      showOwnerSetupError(err.message, true);
    } else {
      showOwnerSetupError(
        err instanceof Error ? err.message : 'Could not connect your Google Sheet.',
        false
      );
    }
    updateOwnerRibbonUI();
  }
}

function showOwnerSetupError(message, showReconnect) {
  ownerSetupError.classList.remove('hidden');
  ownerSetupError.innerHTML = `
    <div class="alert-box alert-row" style="margin-bottom:0">
      <span>${escapeHtml(message)}</span>
      <button type="button" id="owner-error-action-btn" class="btn-danger-sm">
        ${showReconnect ? 'Reconnect Google' : 'Link Sheet Manually'}
      </button>
    </div>
  `;
  const actionBtn = document.getElementById('owner-error-action-btn');
  if (actionBtn) {
    actionBtn.addEventListener('click', () => {
      if (showReconnect) {
        void handleReconnect();
      } else {
        openSheetModal();
      }
    });
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderRecordsTable() {
  const query = (recordsSearchInput.value || '').trim().toLowerCase();
  const filtered = query
    ? savedRows.filter(
        (r) =>
          r.studentName.toLowerCase().includes(query) ||
          r.fatherName.toLowerCase().includes(query) ||
          r.motherName.toLowerCase().includes(query) ||
          r.enquiryForClass.toLowerCase().includes(query) ||
          r.fatherMobile.toLowerCase().includes(query) ||
          r.fatherWhatsApp.toLowerCase().includes(query)
      )
    : savedRows;

  recordsCountHeading.textContent = `Saved Enquiries (${savedRows.length})`;
  exportCsvBtn.disabled = savedRows.length === 0;

  if (filtered.length === 0) {
    recordsBody.innerHTML = `
      <div class="empty-records">
        <h3>${
          savedRows.length === 0
            ? 'No enquiries recorded yet'
            : 'No enquiries match your search'
        }</h3>
        <p>${
          savedRows.length === 0
            ? 'Submit your first enquiry form and it will appear here and in your Google Sheet.'
            : 'Try searching by a different student name, parent name, or class.'
        }</p>
      </div>
    `;
    return;
  }

  recordsBody.innerHTML = `
    <table class="records-table">
      <thead>
        <tr>
          <th>Date &amp; Time</th>
          <th>Student Name</th>
          <th>Class</th>
          <th>Gender</th>
          <th>Father's Name</th>
          <th>Mobile / WhatsApp</th>
          <th>Mother's Name</th>
          <th>Current School</th>
        </tr>
      </thead>
      <tbody>
        ${filtered
          .map(
            (r) => `
          <tr>
            <td class="tabular-nums">
              <div>${escapeHtml(r.submissionDate || '—')}</div>
              <div class="cell-sub">${escapeHtml(r.submissionTime)}</div>
            </td>
            <td>
              <strong>${escapeHtml(r.studentName)}</strong>
              ${
                r.dateOfBirth
                  ? `<div class="cell-sub tabular-nums">DOB: ${escapeHtml(r.dateOfBirth)}</div>`
                  : ''
              }
            </td>
            <td><strong>${escapeHtml(r.enquiryForClass)}</strong></td>
            <td>${escapeHtml(r.gender || '—')}</td>
            <td>
              <div>${escapeHtml(r.fatherName)}</div>
              ${
                r.fatherOccupation
                  ? `<div class="cell-sub">${escapeHtml(r.fatherOccupation)}</div>`
                  : ''
              }
            </td>
            <td class="tabular-nums">
              <div>${escapeHtml(r.fatherMobile || '—')}</div>
              ${
                r.fatherWhatsApp && r.fatherWhatsApp !== r.fatherMobile
                  ? `<div class="cell-sub" style="color:#14532d">WA: ${escapeHtml(
                      r.fatherWhatsApp
                    )}</div>`
                  : ''
              }
            </td>
            <td>${escapeHtml(r.motherName)}</td>
            <td>${escapeHtml(r.currentSchool || '—')}</td>
          </tr>
        `
          )
          .join('')}
      </tbody>
    </table>
  `;
}

async function loadSavedRows() {
  if (!connectedSheet) return;
  if (!cachedAccessToken) {
    needsReconnect = true;
    recordsErrorBox.textContent =
      'Session expired. Please reconnect your Google account.';
    recordsErrorBox.classList.remove('hidden');
    return;
  }

  refreshRecordsBtn.disabled = true;
  refreshRecordsBtn.textContent = 'Loading...';
  recordsErrorBox.classList.add('hidden');

  try {
    savedRows = await fetchEnquiryRows(cachedAccessToken, connectedSheet);
    renderRecordsTable();
  } catch (err) {
    if (err instanceof WorkspaceAuthError) {
      cachedAccessToken = null;
      needsReconnect = true;
    }
    recordsErrorBox.textContent =
      err instanceof Error ? err.message : 'Unable to load records from Google Sheets.';
    recordsErrorBox.classList.remove('hidden');
  } finally {
    refreshRecordsBtn.disabled = false;
    refreshRecordsBtn.textContent = 'Refresh';
  }
}

function escapeCsvCell(value) {
  const safe = value || '';
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function exportCsv() {
  const csvRows = [
    SHEET_HEADERS.map(escapeCsvCell).join(','),
    ...savedRows
      .slice()
      .reverse()
      .map((r) =>
        [
          r.academicYear,
          r.submissionDate,
          r.submissionTime,
          r.studentName,
          r.gender,
          r.enquiryForClass,
          r.dateOfBirth,
          r.fatherName,
          r.fatherOccupation,
          r.fatherMobile,
          r.fatherWhatsApp,
          r.motherName,
          r.address,
          r.currentSchool,
        ]
          .map(escapeCsvCell)
          .join(',')
      ),
  ];

  const blob = new Blob(['\uFEFF' + csvRows.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'RKBIS_Enquiries_2027-28.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

async function signInWithGooglePopup() {
  isSigningIn = true;
  try {
    const result = await firebaseAuthLib.signInWithPopup(auth, provider);
    const credential = firebaseAuthLib.GoogleAuthProvider.credentialFromResult(result);
    if (!credential || !credential.accessToken) {
      throw new Error('Failed to obtain Google access token.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

async function handleReconnect() {
  try {
    const res = await signInWithGooglePopup();
    currentUser = res.user;
    needsReconnect = false;
    formErrorBanner.classList.add('hidden');
    ownerSetupError.classList.add('hidden');
    if (!connectedSheet) {
      await initializeSheetForUser(res.accessToken, res.user.email);
    }
    if (isOwnerUnlocked) {
      void loadSavedRows();
    }
  } catch {
    formErrorText.textContent =
      'Could not refresh Google sign-in. Please allow pop-ups and retry.';
    formErrorBanner.classList.remove('hidden');
  }
}

function setFieldError(fieldId, message) {
  const errEl = document.getElementById(`err-${fieldId}`);
  if (!errEl) return;
  if (message) {
    errEl.textContent = message;
    errEl.classList.remove('hidden');
  } else {
    errEl.textContent = '';
    errEl.classList.add('hidden');
  }
}

function resetEnquiryForm() {
  enquiryForm.reset();
  document.getElementById('academicYear').value = '2027-28';
  setFieldError('studentName', '');
  setFieldError('enquiryForClass', '');
  setFieldError('fatherName', '');
  setFieldError('motherName', '');
  formErrorBanner.classList.add('hidden');
  copyMobileBtn.classList.add('hidden');
  welcomeCard.classList.add('hidden');
  enquiryForm.classList.remove('hidden');
  updateLiveDateTime();
}

function openOwnerPinModal() {
  const pinKey = getOwnerPinStorageKey(currentUser && currentUser.email);
  const hasPin = Boolean(window.localStorage.getItem(pinKey));

  pinError.classList.add('hidden');
  ownerPinInput.value = '';
  ownerPinConfirm.value = '';

  if (hasPin) {
    ownerPinTitle.textContent = 'Owner Access';
    ownerPinDesc.textContent =
      'Enter your Owner PIN to view saved enquiries and access the connected Google Sheet.';
    ownerPinLabel.textContent = 'Owner PIN';
    confirmPinGroup.classList.add('hidden');
    forgotPinBtn.classList.remove('hidden');
    submitPinBtn.textContent = 'Unlock';
  } else {
    ownerPinTitle.textContent = 'Set Owner PIN';
    ownerPinDesc.textContent = `Create a 4–6 digit Owner PIN for ${
      (currentUser && currentUser.email) || 'your account'
    } so parents filling out the form cannot view records or open your Google Sheet.`;
    ownerPinLabel.textContent = 'Create PIN (4–6 digits)';
    confirmPinGroup.classList.remove('hidden');
    forgotPinBtn.classList.add('hidden');
    submitPinBtn.textContent = 'Save & Unlock';
  }

  ownerPinModal.classList.remove('hidden');
  ownerPinInput.focus();
}

function closeOwnerPinModal() {
  ownerPinModal.classList.add('hidden');
}

function openSheetModal() {
  sheetModalError.classList.add('hidden');
  sheetConfirmBox.classList.add('hidden');
  sheetControlsBox.classList.remove('hidden');
  pendingSheetAction = null;
  updateOwnerRibbonUI();
  sheetModal.classList.remove('hidden');
}

function closeSheetModal() {
  sheetModal.classList.add('hidden');
}

function attachEventListeners() {
  // Uppercase auto-transform & clear validation errors
  document.querySelectorAll('[data-uppercase="true"]').forEach((el) => {
    el.addEventListener('input', () => {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      el.value = el.value.toUpperCase();
      if (typeof start === 'number' && typeof end === 'number') {
        el.setSelectionRange(start, end);
      }
      if (el.id) setFieldError(el.id, '');
    });
  });

  // Phone inputs sanitization + "Same" helper button
  [fatherMobileInput, fatherWhatsAppInput].forEach((inputEl) => {
    inputEl.addEventListener('input', () => {
      inputEl.value = inputEl.value.replace(/[^\d+\-\s]/g, '').slice(0, 16);
      const mobileVal = fatherMobileInput.value.trim();
      const waVal = fatherWhatsAppInput.value.trim();
      if (mobileVal && waVal !== mobileVal) {
        copyMobileBtn.classList.remove('hidden');
      } else {
        copyMobileBtn.classList.add('hidden');
      }
    });
  });

  copyMobileBtn.addEventListener('click', () => {
    fatherWhatsAppInput.value = fatherMobileInput.value;
    copyMobileBtn.classList.add('hidden');
  });

  // Google Sign-In
  googleSigninBtn.addEventListener('click', async () => {
    googleSigninBtn.disabled = true;
    googleSigninLabel.textContent = 'Connecting...';
    authNotice.classList.add('hidden');

    try {
      const res = await signInWithGooglePopup();
      currentUser = res.user;
      needsReconnect = false;
      isOwnerUnlocked = false;
      showView('parent');
      await initializeSheetForUser(res.accessToken, res.user.email);
    } catch (err) {
      const code = err && err.code ? String(err.code) : '';
      const rawMessage = err instanceof Error ? err.message : '';
      let message = 'Sign-in was cancelled or failed. Please try again.';
      if (code === 'auth/unauthorized-domain') {
        message = `This domain (${window.location.hostname}) is not authorized in Firebase Authentication yet. Add "${window.location.hostname}" under Firebase Console -> Authentication -> Settings -> Authorized domains.`;
      } else if (code.includes('popup') || rawMessage.includes('popup')) {
        message =
          'Sign-in popup was closed or blocked. Please allow pop-ups and try again.';
      }
      authNotice.textContent = message;
      authNotice.classList.remove('hidden');
    } finally {
      googleSigninBtn.disabled = false;
      googleSigninLabel.textContent = 'Sign in with Google';
    }
  });

  reconnectBtn.addEventListener('click', () => {
    void handleReconnect();
  });

  // Enquiry Form Submit
  enquiryForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    formErrorBanner.classList.add('hidden');

    const studentName = document.getElementById('studentName').value.trim().toUpperCase();
    const enquiryForClass = document
      .getElementById('enquiryForClass')
      .value.trim()
      .toUpperCase();
    const fatherName = document.getElementById('fatherName').value.trim().toUpperCase();
    const motherName = document.getElementById('motherName').value.trim().toUpperCase();

    let valid = true;
    if (!studentName) {
      setFieldError('studentName', 'Student Name is required');
      valid = false;
    }
    if (!enquiryForClass) {
      setFieldError('enquiryForClass', 'Enquiry for class is required');
      valid = false;
    }
    if (!fatherName) {
      setFieldError('fatherName', "Father's/Guardian's Name is required");
      valid = false;
    }
    if (!motherName) {
      setFieldError('motherName', "Mother's/Guardian's Name is required");
      valid = false;
    }
    if (!valid) return;

    if (!cachedAccessToken) {
      needsReconnect = true;
      formErrorText.textContent =
        'Session timed out. Please ask school desk staff to reconnect.';
      reconnectBtn.classList.remove('hidden');
      formErrorBanner.classList.remove('hidden');
      return;
    }

    if (!connectedSheet) {
      formErrorText.textContent =
        'Storage is not connected yet. Please ask school desk staff to check settings.';
      reconnectBtn.classList.add('hidden');
      formErrorBanner.classList.remove('hidden');
      return;
    }

    const genderInput = enquiryForm.querySelector('input[name="gender"]:checked');
    const { dateStr, timeStr } = formatDateAndTime(new Date());

    const payload = {
      academicYear: '2027-28',
      submissionDate: dateStr,
      submissionTime: timeStr,
      studentName,
      gender: genderInput ? genderInput.value : '',
      enquiryForClass,
      dateOfBirth: formatDobForSheet(document.getElementById('dateOfBirth').value),
      fatherName,
      fatherOccupation: document
        .getElementById('fatherOccupation')
        .value.trim()
        .toUpperCase(),
      fatherMobile: fatherMobileInput.value.trim(),
      fatherWhatsApp: fatherWhatsAppInput.value.trim(),
      motherName,
      address: document
        .getElementById('address')
        .value.replace(/\s*\n\s*/g, ', ')
        .trim()
        .toUpperCase(),
      currentSchool: document
        .getElementById('currentSchool')
        .value.trim()
        .toUpperCase(),
    };

    submitFormBtn.disabled = true;
    submitFormBtn.textContent = 'Saving...';

    try {
      await appendEnquiryRow(cachedAccessToken, connectedSheet, payload);
      enquiryForm.classList.add('hidden');
      welcomeCard.classList.remove('hidden');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err instanceof WorkspaceAuthError) {
        cachedAccessToken = null;
        needsReconnect = true;
        formErrorText.textContent =
          'Session timed out. Please ask school desk staff to reconnect.';
        reconnectBtn.classList.remove('hidden');
      } else {
        formErrorText.textContent =
          err instanceof Error
            ? err.message
            : 'Unable to submit enquiry right now. Please try again.';
        reconnectBtn.classList.add('hidden');
      }
      formErrorBanner.classList.remove('hidden');
    } finally {
      submitFormBtn.disabled = false;
      submitFormBtn.textContent = 'Submit Enquiry';
    }
  });

  resetFormBtn.addEventListener('click', resetEnquiryForm);
  fillAnotherBtn.addEventListener('click', resetEnquiryForm);

  // Owner Access Modal
  openOwnerBtn.addEventListener('click', openOwnerPinModal);
  closePinModalBtn.addEventListener('click', closeOwnerPinModal);
  cancelPinBtn.addEventListener('click', closeOwnerPinModal);

  [ownerPinInput, ownerPinConfirm].forEach((input) => {
    input.addEventListener('input', () => {
      input.value = input.value.replace(/\D/g, '');
    });
  });

  ownerPinForm.addEventListener('submit', (e) => {
    e.preventDefault();
    pinError.classList.add('hidden');

    const pinKey = getOwnerPinStorageKey(currentUser && currentUser.email);
    const hasPin = Boolean(window.localStorage.getItem(pinKey));
    const pin = ownerPinInput.value;

    if (!/^\d{4,6}$/.test(pin)) {
      pinError.textContent = 'Please enter a 4 to 6 digit numeric PIN.';
      pinError.classList.remove('hidden');
      return;
    }

    if (!hasPin) {
      if (pin !== ownerPinConfirm.value) {
        pinError.textContent = 'PINs do not match. Please re-enter.';
        pinError.classList.remove('hidden');
        return;
      }
      window.localStorage.setItem(pinKey, pin);
    } else if (window.localStorage.getItem(pinKey) !== pin) {
      pinError.textContent = 'Incorrect PIN. Please try again.';
      pinError.classList.remove('hidden');
      return;
    }

    closeOwnerPinModal();
    isOwnerUnlocked = true;
    updateOwnerRibbonUI();
    showView('owner');
    void loadSavedRows();
  });

  forgotPinBtn.addEventListener('click', async () => {
    forgotPinBtn.disabled = true;
    forgotPinBtn.textContent = 'Verifying...';
    pinError.classList.add('hidden');
    try {
      const res = await signInWithGooglePopup();
      if (
        currentUser &&
        currentUser.email &&
        res.user.email &&
        res.user.email.toLowerCase() !== currentUser.email.toLowerCase()
      ) {
        pinError.textContent =
          'Google verification failed. Please sign in with the owner Gmail account.';
        pinError.classList.remove('hidden');
        return;
      }
      window.localStorage.removeItem(
        getOwnerPinStorageKey(currentUser && currentUser.email)
      );
      openOwnerPinModal();
    } catch {
      pinError.textContent = 'Could not verify with Google. Please try again.';
      pinError.classList.remove('hidden');
    } finally {
      forgotPinBtn.disabled = false;
      forgotPinBtn.textContent = 'Forgot PIN?';
    }
  });

  // Owner Panel Actions
  lockBackBtn.addEventListener('click', () => {
    isOwnerUnlocked = false;
    showView('parent');
  });

  signoutBtn.addEventListener('click', async () => {
    if (auth) await auth.signOut();
    cachedAccessToken = null;
    currentUser = null;
    connectedSheet = null;
    savedRows = [];
    isOwnerUnlocked = false;
    showView('auth');
  });

  recordsSearchInput.addEventListener('input', renderRecordsTable);
  refreshRecordsBtn.addEventListener('click', () => void loadSavedRows());
  exportCsvBtn.addEventListener('click', exportCsv);

  printBlankBtn.addEventListener('click', () => {
    isOwnerUnlocked = false;
    showView('parent');
    window.setTimeout(() => window.print(), 150);
  });

  // Sheet Settings Modal
  openSheetSettingsBtn.addEventListener('click', openSheetModal);
  closeSheetModalBtn.addEventListener('click', closeSheetModal);

  linkSheetForm.addEventListener('submit', (e) => {
    e.preventDefault();
    sheetModalError.classList.add('hidden');
    const val = sheetUrlInput.value.trim();
    if (!val) {
      sheetModalError.textContent =
        'Please paste a Google Sheet link or spreadsheet ID.';
      sheetModalError.classList.remove('hidden');
      return;
    }
    pendingSheetAction = { type: 'link', value: val };
    sheetConfirmText.textContent =
      'This will switch the destination to your selected Google Sheet. If the first row of that sheet is empty, the enquiry column headers will be added automatically.';
    sheetControlsBox.classList.add('hidden');
    sheetConfirmBox.classList.remove('hidden');
  });

  createNewSheetBtn.addEventListener('click', () => {
    sheetModalError.classList.add('hidden');
    pendingSheetAction = { type: 'create' };
    sheetConfirmText.textContent =
      'This will create a new spreadsheet named "R.K. Bansal International School - Enquiries 2027-28" in your Google Drive and set it as the destination for future form submissions.';
    sheetControlsBox.classList.add('hidden');
    sheetConfirmBox.classList.remove('hidden');
  });

  sheetConfirmCancel.addEventListener('click', () => {
    pendingSheetAction = null;
    sheetConfirmBox.classList.add('hidden');
    sheetControlsBox.classList.remove('hidden');
  });

  sheetConfirmOk.addEventListener('click', async () => {
    if (!pendingSheetAction) return;
    if (!cachedAccessToken) {
      sheetModalError.textContent =
        'Google session expired. Please reconnect first.';
      sheetModalError.classList.remove('hidden');
      return;
    }

    sheetConfirmOk.disabled = true;
    sheetConfirmOk.textContent = 'Working...';
    sheetModalError.classList.add('hidden');

    try {
      if (pendingSheetAction.type === 'link') {
        const spreadsheetId = extractSpreadsheetId(pendingSheetAction.value);
        if (!spreadsheetId) {
          throw new Error('Invalid Google Sheet URL or spreadsheet ID.');
        }
        const info = await getSpreadsheetMetadata(cachedAccessToken, spreadsheetId);
        const isEmpty = await checkFirstRowIsEmpty(
          cachedAccessToken,
          info.spreadsheetId,
          info.sheetTitle
        );
        if (isEmpty) {
          await writeHeaderRow(cachedAccessToken, info.spreadsheetId, info.sheetTitle);
        }
        connectedSheet = info;
        sheetUrlInput.value = '';
      } else {
        connectedSheet = await createEnquirySheet(cachedAccessToken);
      }

      window.localStorage.setItem(
        getSheetStorageKey(currentUser && currentUser.email),
        connectedSheet.spreadsheetId
      );
      updateOwnerRibbonUI();
      closeSheetModal();
      void loadSavedRows();
    } catch (err) {
      sheetModalError.textContent =
        err instanceof Error
          ? err.message
          : 'Unable to update connected Google Sheet.';
      sheetModalError.classList.remove('hidden');
      sheetConfirmBox.classList.add('hidden');
      sheetControlsBox.classList.remove('hidden');
      pendingSheetAction = null;
    } finally {
      sheetConfirmOk.disabled = false;
      sheetConfirmOk.textContent = 'Confirm';
    }
  });
}

async function boot() {
  renderSchoolCrests();
  updateLiveDateTime();
  window.setInterval(updateLiveDateTime, 15000);
  attachEventListeners();

  try {
    const configRes = await fetch('./firebase-applet-config.json');
    if (!configRes.ok) {
      throw new Error('Missing firebase-applet-config.json');
    }
    const firebaseConfig = await configRes.json();

    const appModule = await import(
      /* @vite-ignore */ `${FIREBASE_SDK_BASE}/firebase-app.js`
    );
    firebaseAuthLib = await import(
      /* @vite-ignore */ `${FIREBASE_SDK_BASE}/firebase-auth.js`
    );

    const app =
      appModule.getApps().length > 0
        ? appModule.getApp()
        : appModule.initializeApp(firebaseConfig);
    auth = firebaseAuthLib.getAuth(app);

    provider = new firebaseAuthLib.GoogleAuthProvider();
    SCOPES.forEach((scope) => provider.addScope(scope));
    provider.setCustomParameters({ prompt: 'select_account' });

    firebaseAuthLib.onAuthStateChanged(auth, (user) => {
      if (user && cachedAccessToken) {
        currentUser = user;
        showView(isOwnerUnlocked ? 'owner' : 'parent');
        void initializeSheetForUser(cachedAccessToken, user.email);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        currentUser = null;
        connectedSheet = null;
        savedRows = [];
        isOwnerUnlocked = false;
        showView('auth');
      }
    });
  } catch (err) {
    showView('auth');
    authNotice.textContent =
      err instanceof Error
        ? err.message
        : 'Unable to initialize Google authentication.';
    authNotice.classList.remove('hidden');
  }
}

void boot();
