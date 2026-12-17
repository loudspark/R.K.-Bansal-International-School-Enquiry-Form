// Paste your deployed Google Apps Script Web App URL here before pushing to GitHub
// so every parent opening the link can submit directly into your Google Sheet without signing in:
const SHEET_WEBAPP_URL =
  'https://script.google.com/macros/s/AKfycbzBTxYFEMjsuE5dmlJpfxJrPu5uCM-kmADo8tFO2S1vbu2WUK1IBn3H2WG4-2KqY4rU/exec';
const OWNER_GOOGLE_SHEET_URL = '';

const DEFAULT_HEADERS = [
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

const STORAGE_KEYS = {
  webhookUrl: 'rkbis_sheet_webapp_url',
  sheetUrl: 'rkbis_owner_sheet_url',
  ownerPin: 'rkbis_owner_pin_v1',
  localBackup: 'rkbis_local_enquiries_v1',
};

const APPS_SCRIPT_TEMPLATE = `function doPost(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheets()[0];
    var data = JSON.parse(e.postData.contents);

    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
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
        'Current School'
      ]);
      sheet.setFrozenRows(1);
    }

    sheet.appendRow([
      data.academicYear || '2027-28',
      data.submissionDate || '',
      data.submissionTime || '',
      data.studentName || '',
      data.gender || '',
      data.enquiryForClass || '',
      data.dateOfBirth || '',
      data.fatherName || '',
      data.fatherOccupation || '',
      data.fatherMobile || '',
      data.fatherWhatsApp || '',
      data.motherName || '',
      data.address || '',
      data.currentSchool || ''
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({ status: 'ok' }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheets()[0];
    var lastRow = sheet.getLastRow();
    if (lastRow < 2) {
      return ContentService
        .createTextOutput(JSON.stringify({ status: 'ok', rows: [] }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    var values = sheet.getRange(2, 1, lastRow - 1, 14).getDisplayValues();
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'ok', rows: values }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}`;

let isOwnerUnlocked = false;
let savedRows = [];

// DOM Elements
const parentView = document.getElementById('parent-view');
const ownerView = document.getElementById('owner-view');

const enquiryForm = document.getElementById('enquiry-form');
const welcomeCard = document.getElementById('welcome-card');
const liveDatetimeEl = document.getElementById('live-datetime');
const formErrorBanner = document.getElementById('form-error-banner');
const formErrorText = document.getElementById('form-error-text');
const submitFormBtn = document.getElementById('submit-form-btn');
const resetFormBtn = document.getElementById('reset-form-btn');
const fillAnotherBtn = document.getElementById('fill-another-btn');

const fatherMobileInput = document.getElementById('fatherMobile');
const fatherWhatsAppInput = document.getElementById('fatherWhatsApp');
const copyMobileBtn = document.getElementById('copy-mobile-btn');

const openOwnerBtn = document.getElementById('open-owner-btn');
const lockBackBtn = document.getElementById('lock-back-btn');
const ownerSheetStatus = document.getElementById('owner-sheet-status');
const openGoogleSheetLink = document.getElementById('open-google-sheet-link');
const openSheetSettingsBtn = document.getElementById('open-sheet-settings-btn');
const printBlankBtn = document.getElementById('print-blank-btn');
const ownerSetupWarning = document.getElementById('owner-setup-warning');

const recordsCountHeading = document.getElementById('records-count-heading');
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
const submitPinBtn = document.getElementById('submit-pin-btn');
const closePinModalBtn = document.getElementById('close-pin-modal');
const cancelPinBtn = document.getElementById('cancel-pin-btn');

const sheetModal = document.getElementById('sheet-modal');
const closeSheetModalBtn = document.getElementById('close-sheet-modal');
const copyAppsScriptBtn = document.getElementById('copy-apps-script-btn');
const copyScriptFeedback = document.getElementById('copy-script-feedback');
const sheetModalError = document.getElementById('sheet-modal-error');
const webhookForm = document.getElementById('webhook-form');
const webhookUrlInput = document.getElementById('webhook-url-input');
const sheetLinkSaveForm = document.getElementById('sheet-link-save-form');
const ownerSheetUrlInput = document.getElementById('owner-sheet-url-input');

function getActiveWebhookUrl() {
  return (
    SHEET_WEBAPP_URL.trim() ||
    (window.localStorage.getItem(STORAGE_KEYS.webhookUrl) || '').trim()
  );
}

function getActiveSheetUrl() {
  return (
    OWNER_GOOGLE_SHEET_URL.trim() ||
    (window.localStorage.getItem(STORAGE_KEYS.sheetUrl) || '').trim()
  );
}

function getLocalBackups() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.localBackup);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalBackup(payload) {
  try {
    const existing = getLocalBackups();
    existing.push(payload);
    window.localStorage.setItem(STORAGE_KEYS.localBackup, JSON.stringify(existing));
  } catch {
    // ignore storage quota errors
  }
}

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

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showView(view) {
  parentView.classList.add('hidden');
  ownerView.classList.add('hidden');
  if (view === 'parent') parentView.classList.remove('hidden');
  if (view === 'owner') ownerView.classList.remove('hidden');
}

function updateOwnerStatusUI() {
  const webhookUrl = getActiveWebhookUrl();
  const sheetUrl = getActiveSheetUrl();

  if (webhookUrl) {
    ownerSheetStatus.innerHTML =
      'Google Sheet Sync: <strong style="color:#14532d">Connected (Zero-Login Parent Mode)</strong>';
    ownerSetupWarning.classList.add('hidden');
  } else {
    ownerSheetStatus.innerHTML =
      'Google Sheet Sync: <strong style="color:#991b1b">Not Connected Yet</strong>';
    ownerSetupWarning.classList.remove('hidden');
    ownerSetupWarning.innerHTML = `
      <div class="warning-box">
        <span>Connect your Google Sheet Web App URL so all parent enquiries save directly to your sheet on any phone.</span>
        <button type="button" id="warning-connect-btn" class="btn-primary-sm">Connect Google Sheet</button>
      </div>
    `;
    const btn = document.getElementById('warning-connect-btn');
    if (btn) btn.addEventListener('click', openSheetModal);
  }

  if (sheetUrl) {
    openGoogleSheetLink.href = sheetUrl;
    openGoogleSheetLink.classList.remove('hidden');
  } else {
    openGoogleSheetLink.classList.add('hidden');
  }
}

function mapColumnsToRow(cols, idx) {
  return {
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
  };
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
            ? 'Submit an enquiry form and it will appear here and in your Google Sheet.'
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
  const webhookUrl = getActiveWebhookUrl();
  recordsErrorBox.classList.add('hidden');

  if (!webhookUrl) {
    savedRows = getLocalBackups().slice().reverse();
    renderRecordsTable();
    return;
  }

  refreshRecordsBtn.disabled = true;
  refreshRecordsBtn.textContent = 'Loading...';

  try {
    const res = await fetch(webhookUrl, { method: 'GET' });
    if (!res.ok) throw new Error(`Unable to fetch records (${res.status})`);
    const data = await res.json();
    if (data.status === 'error') {
      throw new Error(data.message || 'Apps Script error');
    }
    const rows = Array.isArray(data.rows) ? data.rows : [];
    savedRows = rows
      .map(mapColumnsToRow)
      .filter((r) => r.studentName || r.fatherName || r.motherName)
      .reverse();
    renderRecordsTable();
  } catch (err) {
    recordsErrorBox.textContent =
      err instanceof Error ? err.message : 'Unable to load records from Google Sheets.';
    recordsErrorBox.classList.remove('hidden');
    savedRows = getLocalBackups().slice().reverse();
    renderRecordsTable();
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
    DEFAULT_HEADERS.map(escapeCsvCell).join(','),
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
  const hasPin = Boolean(window.localStorage.getItem(STORAGE_KEYS.ownerPin));
  pinError.classList.add('hidden');
  ownerPinInput.value = '';
  ownerPinConfirm.value = '';

  if (hasPin) {
    ownerPinTitle.textContent = 'Owner Access';
    ownerPinDesc.textContent =
      'Enter your Owner PIN to view saved enquiries and configure Google Sheet sync.';
    ownerPinLabel.textContent = 'Owner PIN';
    confirmPinGroup.classList.add('hidden');
    submitPinBtn.textContent = 'Unlock';
  } else {
    ownerPinTitle.textContent = 'Set Owner PIN';
    ownerPinDesc.textContent =
      'Create a 4–6 digit Owner PIN so parents filling out the form cannot view records or access your Google Sheet settings.';
    ownerPinLabel.textContent = 'Create PIN (4–6 digits)';
    confirmPinGroup.classList.remove('hidden');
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
  copyScriptFeedback.classList.add('hidden');
  webhookUrlInput.value = getActiveWebhookUrl();
  ownerSheetUrlInput.value = getActiveSheetUrl();
  sheetModal.classList.remove('hidden');
}

function closeSheetModal() {
  sheetModal.classList.add('hidden');
}

async function submitToGoogleSheet(payload) {
  const webhookUrl = getActiveWebhookUrl();
  saveLocalBackup(payload);

  if (!webhookUrl) {
    throw new Error(
      'Google Sheet is not connected yet. Owner: click "Owner Access" at the bottom to connect your Google Sheet URL.'
    );
  }

  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(`Could not save enquiry (${res.status}). Please try again.`);
  }

  const data = await res.json();
  if (data && data.status === 'error') {
    throw new Error(data.message || 'Failed to save enquiry to Google Sheet.');
  }
}

function attachEventListeners() {
  document.querySelectorAll('[data-uppercase="true"]').forEach((el) => {
    el.addEventListener('input', () => {
      if (el.id) setFieldError(el.id, '');
    });
    el.addEventListener('blur', () => {
      const upper = el.value.toUpperCase();
      if (el.value !== upper) {
        el.value = upper;
      }
    });
  });

  [fatherMobileInput, fatherWhatsAppInput].forEach((inputEl) => {
    inputEl.addEventListener('input', (e) => {
      if (!e.isComposing) {
        const cleaned = inputEl.value.replace(/[^\d+\-\s]/g, '').slice(0, 16);
        if (cleaned !== inputEl.value) {
          inputEl.value = cleaned;
        }
      }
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
      await submitToGoogleSheet(payload);
      enquiryForm.classList.add('hidden');
      welcomeCard.classList.remove('hidden');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      formErrorText.textContent =
        err instanceof Error
          ? err.message
          : 'Unable to submit enquiry right now. Please try again.';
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

    const hasPin = Boolean(window.localStorage.getItem(STORAGE_KEYS.ownerPin));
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
      window.localStorage.setItem(STORAGE_KEYS.ownerPin, pin);
    } else if (window.localStorage.getItem(STORAGE_KEYS.ownerPin) !== pin) {
      pinError.textContent = 'Incorrect PIN. Please try again.';
      pinError.classList.remove('hidden');
      return;
    }

    closeOwnerPinModal();
    isOwnerUnlocked = true;
    updateOwnerStatusUI();
    showView('owner');
    void loadSavedRows();
  });

  // Owner Panel Actions
  lockBackBtn.addEventListener('click', () => {
    isOwnerUnlocked = false;
    showView('parent');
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

  copyAppsScriptBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_TEMPLATE);
      copyScriptFeedback.classList.remove('hidden');
      window.setTimeout(() => copyScriptFeedback.classList.add('hidden'), 2500);
    } catch {
      sheetModalError.textContent = 'Clipboard permission blocked. Please copy manually.';
      sheetModalError.classList.remove('hidden');
    }
  });

  webhookForm.addEventListener('submit', (e) => {
    e.preventDefault();
    sheetModalError.classList.add('hidden');
    const url = webhookUrlInput.value.trim();
    if (!url || !url.startsWith('https://script.google.com/')) {
      sheetModalError.textContent =
        'Please enter a valid Google Apps Script Web App URL starting with https://script.google.com/';
      sheetModalError.classList.remove('hidden');
      return;
    }
    window.localStorage.setItem(STORAGE_KEYS.webhookUrl, url);
    updateOwnerStatusUI();
    closeSheetModal();
    void loadSavedRows();
  });

  sheetLinkSaveForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const sheetUrl = ownerSheetUrlInput.value.trim();
    if (sheetUrl) {
      window.localStorage.setItem(STORAGE_KEYS.sheetUrl, sheetUrl);
    } else {
      window.localStorage.removeItem(STORAGE_KEYS.sheetUrl);
    }
    updateOwnerStatusUI();
    closeSheetModal();
  });
}

function boot() {
  renderSchoolCrests();
  updateLiveDateTime();
  window.setInterval(updateLiveDateTime, 15000);
  attachEventListeners();
  showView('parent');
}

boot();
