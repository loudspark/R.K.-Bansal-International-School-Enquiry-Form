import React, { useState } from 'react';
import { X, FileSpreadsheet, ExternalLink, Loader2, AlertTriangle } from 'lucide-react';
import type { ConnectedSheetInfo } from '../types';

interface SheetSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  connectedSheet: ConnectedSheetInfo | null;
  userEmail: string | null;
  onLinkExistingSheet: (urlOrId: string) => Promise<void>;
  onCreateNewSheet: () => Promise<void>;
}

export function SheetSetupModal({
  isOpen,
  onClose,
  connectedSheet,
  userEmail,
  onLinkExistingSheet,
  onCreateNewSheet,
}: SheetSetupModalProps) {
  const [urlInput, setUrlInput] = useState('');
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<
    { type: 'link'; value: string } | { type: 'create' } | null
  >(null);

  if (!isOpen) return null;

  const handleRequestLink = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!urlInput.trim()) {
      setError('Please paste a Google Sheet link or spreadsheet ID.');
      return;
    }
    setPendingAction({ type: 'link', value: urlInput.trim() });
  };

  const handleConfirmAction = async () => {
    if (!pendingAction) return;
    setIsWorking(true);
    setError(null);
    try {
      if (pendingAction.type === 'link') {
        await onLinkExistingSheet(pendingAction.value);
        setUrlInput('');
      } else {
        await onCreateNewSheet();
      }
      setPendingAction(null);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update connected Google Sheet.'
      );
      setPendingAction(null);
    } finally {
      setIsWorking(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sheet-setup-title"
    >
      <div className="w-full max-w-lg bg-[#F5F3EE] border border-[#D4CFC4] rounded-lg shadow-xl overflow-hidden text-[#1C1A17]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#D4CFC4]">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-[#14532D]" />
            <h2 id="sheet-setup-title" className="text-lg font-bold">
              Google Sheet Connection
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-[#E5E0D5] text-[#4A463F] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="text-sm text-[#4A463F]">
            Signed in as{' '}
            <span className="font-semibold text-[#1C1A17]">
              {userEmail || 'Google User'}
            </span>
            . Every submitted enquiry is saved directly to the spreadsheet below.
          </div>

          {connectedSheet && (
            <div className="p-4 bg-[#EAE6DC] border border-[#D4CFC4] rounded-md flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#5C574F]">
                  Active Spreadsheet
                </p>
                <p className="text-sm font-bold text-[#1C1A17] truncate mt-0.5">
                  {connectedSheet.title}
                </p>
                <p className="text-xs text-[#5C574F] mt-0.5">
                  Tab: {connectedSheet.sheetTitle}
                </p>
              </div>
              <a
                href={connectedSheet.spreadsheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1C1A17] text-[#F5F3EE] text-xs font-semibold rounded hover:bg-[#33302B] whitespace-nowrap shrink-0"
              >
                <span>Open</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-md bg-[#FEF2F2] border border-[#991B1B]/30 text-xs font-medium text-[#7F1D1D]">
              {error}
            </div>
          )}

          {pendingAction ? (
            <div className="p-4 rounded-md bg-[#FEFCE8] border border-[#CA8A04]/40 space-y-3">
              <div className="flex items-start gap-2.5 text-sm text-[#713F12]">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Confirm Spreadsheet Change</p>
                  <p className="mt-1 text-xs leading-relaxed">
                    {pendingAction.type === 'create'
                      ? 'This will create a new spreadsheet named "R.K. Bansal International School - Enquiries 2027-28" in your Google Drive and set it as the destination for future form submissions.'
                      : 'This will switch the destination to your selected Google Sheet. If the first row of that sheet is empty, the enquiry column headers will be added automatically.'}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPendingAction(null)}
                  disabled={isWorking}
                  className="px-3.5 py-1.5 text-xs font-semibold border border-[#8E877B] rounded hover:bg-[#EAE6DC] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAction}
                  disabled={isWorking}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold bg-[#1C1A17] text-[#F5F3EE] rounded hover:bg-[#33302B] cursor-pointer"
                >
                  {isWorking && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Confirm</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              <form onSubmit={handleRequestLink} className="space-y-2.5">
                <label
                  htmlFor="sheet-url-input"
                  className="block text-sm font-semibold text-[#1C1A17]"
                >
                  Connect an Existing Google Sheet
                </label>
                <p className="text-xs text-[#5C574F]">
                  Paste the full Google Sheets link or ID from your Google Drive.
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="sheet-url-input"
                    type="text"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    className="flex-1 px-3 py-2 text-sm bg-white border border-[#C5BFB3] rounded-md focus:outline-none focus:border-[#1C1A17]"
                  />
                  <button
                    type="submit"
                    disabled={isWorking}
                    className="px-4 py-2 bg-[#1C1A17] text-[#F5F3EE] text-sm font-semibold rounded-md hover:bg-[#33302B] whitespace-nowrap cursor-pointer"
                  >
                    Connect Sheet
                  </button>
                </div>
              </form>

              <div className="pt-4 border-t border-[#D4CFC4] flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#1C1A17]">
                    Start a fresh 2027-28 sheet
                  </p>
                  <p className="text-xs text-[#5C574F]">
                    Creates a formatted Google Sheet in your Drive automatically.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingAction({ type: 'create' })}
                  disabled={isWorking}
                  className="px-4 py-2 border border-[#1C1A17] text-[#1C1A17] text-xs font-semibold rounded-md hover:bg-[#EAE6DC] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Create New Sheet
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
