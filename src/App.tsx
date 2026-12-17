import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Loader2,
  FileSpreadsheet,
  ExternalLink,
  Settings2,
  Printer,
  LogOut,
  AlertCircle,
  Lock,
  ArrowLeft,
} from 'lucide-react';
import {
  initAuth,
  googleSignIn,
  getAccessToken,
  clearAccessToken,
  logout,
} from './lib/googleAuth';
import {
  appendEnquiryRow,
  checkFirstRowIsEmpty,
  createEnquirySheet,
  extractSpreadsheetId,
  fetchEnquiryRows,
  findExistingEnquirySheet,
  getSpreadsheetMetadata,
  WorkspaceAuthError,
  writeHeaderRow,
} from './lib/googleSheets';
import { SchoolCrest } from './components/SchoolCrest';
import { GoogleSignInButton } from './components/GoogleSignInButton';
import { EnquiryFormPaper } from './components/EnquiryFormPaper';
import { EnquiriesTable } from './components/EnquiriesTable';
import { SheetSetupModal } from './components/SheetSetupModal';
import { OwnerAccessModal } from './components/OwnerAccessModal';
import type {
  ConnectedSheetInfo,
  EnquirySubmissionPayload,
  SavedEnquiryRow,
} from './types';

function getSheetStorageKey(email: string | null | undefined): string {
  return `rkbis_sheet_id_${(email || 'default').toLowerCase()}`;
}

function getOwnerPinStorageKey(email: string | null | undefined): string {
  return `rkbis_owner_pin_${(email || 'default').toLowerCase()}`;
}

export default function App() {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [connectedSheet, setConnectedSheet] = useState<ConnectedSheetInfo | null>(
    null
  );
  const [isSettingUpSheet, setIsSettingUpSheet] = useState(false);
  const [sheetSetupError, setSheetSetupError] = useState<string | null>(null);
  const [isSheetModalOpen, setIsSheetModalOpen] = useState(false);

  const [isOwnerUnlocked, setIsOwnerUnlocked] = useState(false);
  const [isOwnerModalOpen, setIsOwnerModalOpen] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [needsReconnect, setNeedsReconnect] = useState(false);

  const [rows, setRows] = useState<SavedEnquiryRow[]>([]);
  const [isLoadingRows, setIsLoadingRows] = useState(false);
  const [rowsError, setRowsError] = useState<string | null>(null);

  const initializeSheetForUser = useCallback(
    async (accessToken: string, email: string | null | undefined) => {
      setIsSettingUpSheet(true);
      setSheetSetupError(null);
      try {
        const storageKey = getSheetStorageKey(email);
        const savedId = window.localStorage.getItem(storageKey);

        if (savedId) {
          try {
            const info = await getSpreadsheetMetadata(accessToken, savedId);
            setConnectedSheet(info);
            return;
          } catch (err) {
            if (err instanceof WorkspaceAuthError) throw err;
            window.localStorage.removeItem(storageKey);
          }
        }

        const existing = await findExistingEnquirySheet(accessToken);
        if (existing) {
          window.localStorage.setItem(storageKey, existing.spreadsheetId);
          setConnectedSheet(existing);
          return;
        }

        const created = await createEnquirySheet(accessToken);
        window.localStorage.setItem(storageKey, created.spreadsheetId);
        setConnectedSheet(created);
      } catch (err) {
        if (err instanceof WorkspaceAuthError) {
          clearAccessToken();
          setNeedsReconnect(true);
          setSheetSetupError(err.message);
        } else {
          setSheetSetupError(
            err instanceof Error
              ? err.message
              : 'Could not connect your Google Sheet automatically.'
          );
        }
      } finally {
        setIsSettingUpSheet(false);
      }
    },
    []
  );

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setNeedsAuth(false);
        setNeedsReconnect(false);
        setIsCheckingAuth(false);
        void initializeSheetForUser(accessToken, signedInUser.email);
      },
      () => {
        setUser(null);
        setConnectedSheet(null);
        setRows([]);
        setIsOwnerUnlocked(false);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, [initializeSheetForUser]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setNeedsAuth(false);
        setNeedsReconnect(false);
        setSubmitError(null);
        await initializeSheetForUser(result.accessToken, result.user.email);
      }
    } catch (err) {
      const message =
        err instanceof Error && err.message.includes('popup')
          ? 'Sign-in popup was closed or blocked. Please allow pop-ups and try again.'
          : 'Sign-in was cancelled or failed. Please try again.';
      setAuthNotice(message);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleReconnect = async () => {
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setNeedsReconnect(false);
        setSubmitError(null);
        setSheetSetupError(null);
        if (!connectedSheet) {
          await initializeSheetForUser(result.accessToken, result.user.email);
        }
      }
    } catch {
      setSubmitError('Could not refresh Google sign-in. Please allow pop-ups and retry.');
    }
  };

  const handleSignOut = async () => {
    await logout();
    setUser(null);
    setConnectedSheet(null);
    setRows([]);
    setIsOwnerUnlocked(false);
    setNeedsAuth(true);
  };

  const loadRows = useCallback(async () => {
    if (!connectedSheet) return;
    const token = await getAccessToken();
    if (!token) {
      setNeedsReconnect(true);
      setRowsError('Session expired. Please reconnect your Google account.');
      return;
    }

    setIsLoadingRows(true);
    setRowsError(null);
    try {
      const fetched = await fetchEnquiryRows(token, connectedSheet);
      setRows(fetched);
    } catch (err) {
      if (err instanceof WorkspaceAuthError) {
        clearAccessToken();
        setNeedsReconnect(true);
        setRowsError(err.message);
      } else {
        setRowsError(
          err instanceof Error ? err.message : 'Unable to load records from Google Sheets.'
        );
      }
    } finally {
      setIsLoadingRows(false);
    }
  }, [connectedSheet]);

  useEffect(() => {
    if (isOwnerUnlocked && connectedSheet && !needsAuth) {
      void loadRows();
    }
  }, [isOwnerUnlocked, connectedSheet, needsAuth, loadRows]);

  const handleFormSubmit = async (
    payload: EnquirySubmissionPayload
  ): Promise<boolean> => {
    setSubmitError(null);
    const token = await getAccessToken();
    if (!token) {
      setNeedsReconnect(true);
      setSubmitError(
        'Session timed out. Please ask school desk staff to reconnect.'
      );
      return false;
    }

    if (!connectedSheet) {
      setSubmitError(
        'Storage is not connected yet. Please ask school desk staff to check settings.'
      );
      return false;
    }

    setIsSubmitting(true);
    try {
      await appendEnquiryRow(token, connectedSheet, payload);
      return true;
    } catch (err) {
      if (err instanceof WorkspaceAuthError) {
        clearAccessToken();
        setNeedsReconnect(true);
        setSubmitError(
          'Session timed out. Please ask school desk staff to reconnect.'
        );
      } else {
        setSubmitError(
          err instanceof Error
            ? err.message
            : 'Unable to submit enquiry right now. Please try again.'
        );
      }
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLinkExistingSheet = async (urlOrId: string) => {
    const token = await getAccessToken();
    if (!token) {
      setNeedsReconnect(true);
      throw new Error('Google session expired. Please reconnect first.');
    }

    const spreadsheetId = extractSpreadsheetId(urlOrId);
    if (!spreadsheetId) {
      throw new Error('Invalid Google Sheet URL or spreadsheet ID.');
    }

    const info = await getSpreadsheetMetadata(token, spreadsheetId);
    const isEmptyRow1 = await checkFirstRowIsEmpty(
      token,
      info.spreadsheetId,
      info.sheetTitle
    );
    if (isEmptyRow1) {
      await writeHeaderRow(token, info.spreadsheetId, info.sheetTitle);
    }

    window.localStorage.setItem(getSheetStorageKey(user?.email), info.spreadsheetId);
    setConnectedSheet(info);
    setSheetSetupError(null);
    setSubmitError(null);
  };

  const handleCreateNewSheet = async () => {
    const token = await getAccessToken();
    if (!token) {
      setNeedsReconnect(true);
      throw new Error('Google session expired. Please reconnect first.');
    }

    const created = await createEnquirySheet(token);
    window.localStorage.setItem(
      getSheetStorageKey(user?.email),
      created.spreadsheetId
    );
    setConnectedSheet(created);
    setSheetSetupError(null);
    setSubmitError(null);
  };

  const pinStorageKey = getOwnerPinStorageKey(user?.email);
  const storedPin = window.localStorage.getItem(pinStorageKey);
  const hasOwnerPin = Boolean(storedPin);

  const handleSetOwnerPin = (pin: string) => {
    window.localStorage.setItem(pinStorageKey, pin);
  };

  const handleVerifyOwnerPin = (pin: string) => {
    return window.localStorage.getItem(pinStorageKey) === pin;
  };

  const handleResetPinWithGoogle = async (): Promise<boolean> => {
    const result = await googleSignIn();
    if (!result) return false;
    if (
      user?.email &&
      result.user.email &&
      result.user.email.toLowerCase() !== user.email.toLowerCase()
    ) {
      return false;
    }
    window.localStorage.removeItem(pinStorageKey);
    return true;
  };

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#EAE6DF] text-[#1C1A17] p-6">
        <Loader2 className="w-8 h-8 animate-spin text-[#1C1A17]" />
        <p className="mt-3 text-sm font-medium text-[#5C574F]">
          Loading R.K. Bansal International School Enquiry Form...
        </p>
      </div>
    );
  }

  if (needsAuth) {
    return (
      <div className="min-h-screen bg-[#EAE6DF] flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-2xl bg-[#F5F3EE] border border-[#D4CFC4] shadow-[0_14px_40px_-16px_rgba(28,26,23,0.18)] p-7 sm:p-10 text-[#1C1A17]">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-6 border-b border-[#D4CFC4]">
            <SchoolCrest className="w-16 h-[72px] shrink-0" />
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                R.K. BANSAL INTERNATIONAL SCHOOL
              </h1>
              <p className="font-serif italic font-semibold text-xl text-[#2A2825] mt-0.5">
                An Ocean of Knowledge
              </p>
              <p className="text-xs text-[#5C574F] mt-1">
                Campus: Near Mangalnath Temple, Kamed, Nagda-Unhel Bypass, Ujjain · Ph: 9575529777
              </p>
            </div>
          </div>

          <div className="py-7 space-y-4">
            <h2 className="text-xl font-bold tracking-tight">
              Owner Setup: Connect School Gmail &amp; Google Sheets
            </h2>
            <p className="text-sm text-[#4A463F] leading-relaxed">
              Sign in with your owner Google account to connect this{' '}
              <span className="font-semibold text-[#1C1A17]">
                Enquiry Form (Academic Year 2027-28)
              </span>{' '}
              to your private Google Sheet. Once connected, parents see only the
              admission form and welcome screen—your Google Sheet and saved
              enquiries remain accessible only to you.
            </p>

            {authNotice && (
              <div className="p-3.5 rounded-md bg-[#FEF2F2] border border-[#991B1B]/30 text-xs font-medium text-[#7F1D1D] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authNotice}</span>
              </div>
            )}

            <div className="pt-2">
              <GoogleSignInButton
                onClick={handleLogin}
                disabled={isLoggingIn}
                label={isLoggingIn ? 'Connecting...' : 'Sign in with Google'}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#D4CFC4] text-xs text-[#6B655C] flex flex-wrap items-center justify-between gap-2">
            <span>Academic Year 2027-28</span>
            <span>www.rkbansalinternationalschool.com</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#EAE6DF] text-[#1C1A17] flex flex-col">
      {/* Owner-Only Dashboard (Never shown to parents unless unlocked with Owner PIN) */}
      {isOwnerUnlocked ? (
        <>
          <header className="no-print bg-[#F5F3EE] border-b border-[#D4CFC4]">
            <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
              <span className="text-base sm:text-lg font-extrabold tracking-tight text-[#1C1A17] whitespace-nowrap shrink-0">
                OWNER PANEL — R.K. BANSAL SCHOOL
              </span>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsOwnerUnlocked(false)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1C1A17] text-[#F5F3EE] text-xs font-semibold rounded-md hover:bg-[#33302B] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Lock &amp; Back to Form</span>
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#8E877B] text-[#1C1A17] text-xs font-semibold rounded-md hover:bg-[#EAE6DC] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </header>

          <div className="no-print bg-[#E3DFD6] border-b border-[#D4CFC4]">
            <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#4A463F]">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>
                  Owner Gmail: <strong className="text-[#1C1A17]">{user?.email}</strong>
                </span>
                <span aria-hidden="true">·</span>
                {isSettingUpSheet ? (
                  <span className="inline-flex items-center gap-1.5 text-[#1C1A17] font-medium">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Connecting Google Sheet...
                  </span>
                ) : connectedSheet ? (
                  <span className="inline-flex items-center gap-1.5">
                    <FileSpreadsheet className="w-3.5 h-3.5 text-[#14532D]" />
                    <span>
                      Sheet: <strong className="text-[#1C1A17]">{connectedSheet.title}</strong>
                    </span>
                  </span>
                ) : (
                  <span className="text-[#991B1B] font-medium">
                    No spreadsheet connected
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => setIsSheetModalOpen(true)}
                  className="inline-flex items-center gap-1 font-semibold text-[#1C1A17] hover:underline cursor-pointer"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                  <span>Sheet Settings</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsOwnerUnlocked(false);
                    window.setTimeout(() => window.print(), 150);
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-[#1C1A17] hover:underline cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Blank Form</span>
                </button>
                {connectedSheet?.spreadsheetUrl && (
                  <a
                    href={connectedSheet.spreadsheetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#14532D] hover:underline whitespace-nowrap"
                  >
                    <span>Open in Google Sheets</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {sheetSetupError && (
            <div className="no-print max-w-[1160px] w-full mx-auto px-4 mt-5">
              <div className="p-3.5 rounded-md bg-[#FEF2F2] border border-[#991B1B]/30 text-sm text-[#7F1D1D] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{sheetSetupError}</span>
                </div>
                {needsReconnect ? (
                  <button
                    type="button"
                    onClick={handleReconnect}
                    className="px-3 py-1.5 bg-[#7F1D1D] text-white text-xs font-semibold rounded hover:bg-[#991B1B] cursor-pointer"
                  >
                    Reconnect Google
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsSheetModalOpen(true)}
                    className="px-3 py-1.5 bg-[#7F1D1D] text-white text-xs font-semibold rounded hover:bg-[#991B1B] cursor-pointer"
                  >
                    Link Sheet Manually
                  </button>
                )}
              </div>
            </div>
          )}

          <main className="flex-1 px-3 sm:px-6 py-6 sm:py-9">
            <EnquiriesTable
              rows={rows}
              isLoading={isLoadingRows}
              error={rowsError}
              connectedSheet={connectedSheet}
              onRefresh={loadRows}
            />
          </main>
        </>
      ) : (
        /* Parent-Facing View: Clean Enquiry Form Only — Zero Google Sheet Links or Admin Clutter */
        <>
          <main className="flex-1 px-3 sm:px-6 py-6 sm:py-9">
            <EnquiryFormPaper
              hasConnectedSheet={Boolean(connectedSheet) || isSettingUpSheet}
              isSubmitting={isSubmitting}
              submitError={submitError}
              needsReconnect={needsReconnect}
              onReconnect={handleReconnect}
              onSubmit={handleFormSubmit}
            />
          </main>

          <footer className="no-print pb-6 px-4">
            <div className="max-w-[920px] mx-auto flex items-center justify-between gap-4 text-xs text-[#6B655C]">
              <span>R.K. Bansal International School · Ujjain</span>
              <button
                type="button"
                onClick={() => setIsOwnerModalOpen(true)}
                className="inline-flex items-center gap-1.5 text-[#5C574F] hover:text-[#1C1A17] font-medium transition-colors cursor-pointer"
              >
                <Lock className="w-3 h-3" />
                <span>Owner Access</span>
              </button>
            </div>
          </footer>
        </>
      )}

      <OwnerAccessModal
        isOpen={isOwnerModalOpen}
        onClose={() => setIsOwnerModalOpen(false)}
        hasPin={hasOwnerPin}
        ownerEmail={user?.email ?? null}
        onSetPin={handleSetOwnerPin}
        onVerifyPin={handleVerifyOwnerPin}
        onResetPinWithGoogle={handleResetPinWithGoogle}
        onSuccess={() => {
          setIsOwnerModalOpen(false);
          setIsOwnerUnlocked(true);
        }}
      />

      <SheetSetupModal
        isOpen={isSheetModalOpen}
        onClose={() => setIsSheetModalOpen(false)}
        connectedSheet={connectedSheet}
        userEmail={user?.email ?? null}
        onLinkExistingSheet={handleLinkExistingSheet}
        onCreateNewSheet={handleCreateNewSheet}
      />
    </div>
  );
}
