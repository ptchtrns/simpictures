'use client';

import { createContext, ReactNode, useCallback, useRef, useState } from 'react';
import { faCheck } from '@fortawesome/free-solid-svg-icons';
import Modal from '@/components/common/Modal';
import PasskeyCheck from '@/components/feature/auth/PasskeyCheck';

export const IdentityCheckContext = createContext<{
  /** Resolves to true once the session passed, false when dismissed. */
  requestIdentityCheck: () => Promise<boolean>;
}>({
  requestIdentityCheck: async () => false,
});

/* Passkey check before sensitive actions, see useIdentityCheckedFetch. */
const IdentityCheckWrapper = ({ children }: { children: ReactNode }) => {
  const [isOpen, setIsOpen] = useState(false);
  // Remounts the check, so each request starts without old errors
  const [checkKey, setCheckKey] = useState(0);
  const resolveRef = useRef<((passed: boolean) => void) | null>(null);

  const finish = (passed: boolean) => {
    resolveRef.current?.(passed);
    resolveRef.current = null;
    setIsOpen(false);
  };

  const requestIdentityCheck = useCallback(
    () =>
      new Promise<boolean>((resolve) => {
        // A newer request replaces one still waiting
        resolveRef.current?.(false);
        resolveRef.current = resolve;
        setCheckKey((key) => key + 1);
        setIsOpen(true);
      }),
    [],
  );

  return (
    <IdentityCheckContext.Provider value={{ requestIdentityCheck }}>
      {children}
      <Modal
        isOpen={isOpen}
        onClose={() => finish(false)}
        label="Confirm it is you"
        isNarrow
        withCloseButton
      >
        <div key={checkKey} className="flex flex-col gap-4">
          <PasskeyCheck
            heading={<h2>Confirm it is you</h2>}
            passkeyText="This action needs a recent check with one of your passkeys. It covers further actions for the next 10 minutes."
            optionsUrl="/api/v1/auth/identity-check/options"
            verifyUrl="/api/v1/auth/identity-check"
            submitIcon={faCheck}
            submitText="Confirm"
            onVerified={() => finish(true)}
          />
        </div>
      </Modal>
    </IdentityCheckContext.Provider>
  );
};

export default IdentityCheckWrapper;
