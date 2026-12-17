import React, { useState } from 'react';
import { Lock, X, ShieldCheck, KeyRound, AlertCircle } from 'lucide-react';

interface OwnerAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  hasPin: boolean;
  ownerEmail: string | null;
  onSetPin: (pin: string) => void;
  onVerifyPin: (pin: string) => boolean;
  onResetPinWithGoogle: () => Promise<boolean>;
  onSuccess: () => void;
}

export function OwnerAccessModal({
  isOpen,
  onClose,
  hasPin,
  ownerEmail,
  onSetPin,
  onVerifyPin,
  onResetPinWithGoogle,
  onSuccess,
}: OwnerAccessModalProps) {
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  if (!isOpen) return null;

  const resetInputs = () => {
    setPin('');
    setConfirmPin('');
    setError(null);
  };

  const handleClose = () => {
    resetInputs();
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!/^\d{4,6}$/.test(pin)) {
      setError('Please enter a 4 to 6 digit numeric PIN.');
      return;
    }

    if (!hasPin) {
      if (pin !== confirmPin) {
        setError('PINs do not match. Please re-enter.');
        return;
      }
      onSetPin(pin);
      resetInputs();
      onSuccess();
      return;
    }

    if (onVerifyPin(pin)) {
      resetInputs();
      onSuccess();
    } else {
      setError('Incorrect PIN. Please try again.');
    }
  };

  const handleForgotPin = async () => {
    setIsResetting(true);
    setError(null);
    try {
      const ok = await onResetPinWithGoogle();
      if (ok) {
        resetInputs();
      } else {
        setError('Google verification failed. Please sign in with the owner Gmail account.');
      }
    } catch {
      setError('Could not verify with Google. Please try again.');
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="owner-access-title"
    >
      <div className="w-full max-w-sm bg-[#F5F3EE] border border-[#D4CFC4] rounded-lg shadow-xl overflow-hidden text-[#1C1A17]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#D4CFC4]">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#1C1A17]" />
            <h2 id="owner-access-title" className="text-base font-bold">
              {hasPin ? 'Owner Access' : 'Set Owner PIN'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1 rounded hover:bg-[#E5E0D5] text-[#4A463F] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs text-[#4A463F] leading-relaxed">
            {hasPin
              ? 'Enter your Owner PIN to view saved enquiries and access the connected Google Sheet.'
              : `Create a 4–6 digit Owner PIN for ${
                  ownerEmail || 'your account'
                } so parents filling out the form cannot view records or open your Google Sheet.`}
          </p>

          {error && (
            <div className="p-2.5 rounded bg-[#FEF2F2] border border-[#991B1B]/30 text-xs font-medium text-[#7F1D1D] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="owner-pin-input"
              className="block text-xs font-semibold text-[#1C1A17] mb-1.5"
            >
              {hasPin ? 'Owner PIN' : 'Create PIN (4–6 digits)'}
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-[#6B655C] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="owner-pin-input"
                type="password"
                inputMode="numeric"
                maxLength={6}
                autoFocus
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                placeholder="••••"
                className="w-full pl-9 pr-3 py-2 text-sm tracking-[0.3em] font-bold bg-white border border-[#C5BFB3] rounded-md focus:outline-none focus:border-[#1C1A17]"
              />
            </div>
          </div>

          {!hasPin && (
            <div>
              <label
                htmlFor="owner-pin-confirm"
                className="block text-xs font-semibold text-[#1C1A17] mb-1.5"
              >
                Confirm PIN
              </label>
              <div className="relative">
                <ShieldCheck className="w-4 h-4 text-[#6B655C] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="owner-pin-confirm"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="••••"
                  className="w-full pl-9 pr-3 py-2 text-sm tracking-[0.3em] font-bold bg-white border border-[#C5BFB3] rounded-md focus:outline-none focus:border-[#1C1A17]"
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-1">
            {hasPin ? (
              <button
                type="button"
                onClick={handleForgotPin}
                disabled={isResetting}
                className="text-xs font-medium text-[#5C574F] hover:text-[#1C1A17] underline cursor-pointer disabled:opacity-50"
              >
                {isResetting ? 'Verifying...' : 'Forgot PIN?'}
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClose}
                className="px-3.5 py-2 text-xs font-semibold border border-[#8E877B] rounded-md hover:bg-[#EAE6DC] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-[#1C1A17] text-[#F5F3EE] rounded-md hover:bg-[#33302B] cursor-pointer"
              >
                {hasPin ? 'Unlock' : 'Save & Unlock'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
