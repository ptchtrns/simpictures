'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { startRegistration } from '@simplewebauthn/browser';
import {
  faCheck,
  faCopy,
  faFingerprint,
  faKey,
  faRotate,
} from '@fortawesome/free-solid-svg-icons';
import { Button } from '@/components/common/Button';
import FormGroup from '@/components/common/FormGroup';
import FormMessage from '@/components/common/FormMessage';
import Input from '@/components/common/Input';
import Modal from '@/components/common/Modal';
import type { PasskeyRow } from '@/db/queries/twoFactor';
import { displayDate } from '@/lib/utils/displayDate';
import { useIdentityCheckedFetch } from '@/lib/hooks/useIdentityCheckedFetch';

interface TwoFactorProps {
  passkeys: PasskeyRow[];
  recoveryCodeCount: number;
  hasPassword: boolean;
}

// Resolves to the password error to show in the modal, or null when done.
type PasswordAction = (password?: string) => Promise<string | null>;

const TwoFactor = ({
  passkeys,
  recoveryCodeCount,
  hasPassword,
}: TwoFactorProps) => {
  const router = useRouter();
  const checkedFetch = useIdentityCheckedFetch();
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [pendingAction, setPendingAction] = useState<PasswordAction | null>(
    null,
  );
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [copied, setCopied] = useState(false);

  const enabled = passkeys.length > 0;

  // Two-factor changes need the password again, or a passkey check once
  // passkeys are set up, see confirmTwoFactorChange.
  const withPassword = async (action: PasswordAction) => {
    setMessage('');
    if (!hasPassword || enabled) {
      setIsBusy(true);
      await action();
      setIsBusy(false);
      return;
    }
    setPassword('');
    setPasswordError('');
    setPendingAction(() => action);
  };

  const confirmPassword = async () => {
    if (!pendingAction) return;
    setIsBusy(true);
    const error = await pendingAction(password);
    setIsBusy(false);
    if (error) setPasswordError(error);
    else setPendingAction(null);
  };

  // Shared handling of the password and rate limit errors of these routes.
  const passwordFailure = async (res: Response) => {
    const response = await res.json();
    if (response.fieldErrors?.password) return response.fieldErrors.password;
    setMessage(response.message);
    return null;
  };

  const addPasskey: PasswordAction = async (password) => {
    const optionsRes = await checkedFetch(
      '/api/v1/settings/account/passkeys/options',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      },
    );
    if (!optionsRes.ok) return passwordFailure(optionsRes);
    const options = await optionsRes.json();

    setPendingAction(null);
    let response;
    try {
      response = await startRegistration({ optionsJSON: options.data });
    } catch {
      // Cancelled or timed out in the browser dialog
      setMessage('The passkey was not added. Please try again.');
      return null;
    }

    const res = await fetch('/api/v1/settings/account/passkeys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, response }),
    });
    const result = await res.json();
    if (!res.ok) {
      setMessage(result.fieldErrors?.name ?? result.message);
      return null;
    }

    setName('');
    if (result.data.recoveryCodes) setRecoveryCodes(result.data.recoveryCodes);
    router.refresh();
    return null;
  };

  const removePasskey =
    (id: number): PasswordAction =>
    async (password) => {
      const res = await checkedFetch(
        `/api/v1/settings/account/passkeys/${id}`,
        {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password }),
        },
      );
      if (!res.ok) return passwordFailure(res);
      router.refresh();
      return null;
    };

  const regenerateCodes: PasswordAction = async (password) => {
    const res = await checkedFetch('/api/v1/settings/account/recovery-codes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) return passwordFailure(res);
    setRecoveryCodes((await res.json()).data.recoveryCodes);
    router.refresh();
    return null;
  };

  const onAddPasskey = () => {
    if (!name.trim()) {
      setMessage('Give the passkey a name first.');
      return;
    }
    withPassword(addPasskey);
  };

  const copyCodes = () => {
    if (!recoveryCodes) return;
    navigator.clipboard.writeText(recoveryCodes.join('\n'));
    setCopied(true);
  };

  const closeCodes = () => {
    setRecoveryCodes(null);
    setCopied(false);
  };

  return (
    <FormGroup
      title="Two-factor authentication"
      className="p-4 flex flex-col gap-4"
    >
      <p>
        {enabled
          ? 'On. After you log in with your password or Google, we ask for one of your passkeys.'
          : 'Add a passkey to be asked for it after you log in with your password or Google.'}
      </p>
      {enabled && (
        <div className="flex flex-col gap-2">
          {passkeys.map((passkey) => (
            <div
              key={passkey.id}
              className="flex w-full justify-between items-center not-last:pb-2 not-last:border-b border-b-sp-gray-200 dark:border-b-sp-gray-600"
            >
              <div className="flex flex-col">
                <span className="font-bold">{passkey.name}</span>
                <span className="text-sp-gray-500 dark:text-sp-gray-400">
                  Added {displayDate(new Date(passkey.createdAt))}
                  {passkey.lastUsedAt &&
                    `, last used ${displayDate(new Date(passkey.lastUsedAt))}`}
                </span>
              </div>
              <button
                className="text-sp-red-400 font-bold"
                onClick={() => withPassword(removePasskey(passkey.id))}
                disabled={isBusy}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-col gap-2">
        <Input
          icon={faFingerprint}
          type="text"
          placeholder="E.g. Phone or security key"
          id="passkeyName"
          label="Passkey name"
          maxLength={50}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Button
          icon={faFingerprint}
          text={isBusy ? 'Loading...' : 'Add passkey'}
          onClick={onAddPasskey}
          disabled={isBusy}
          variant="blue"
        />
      </div>
      {enabled && (
        <div className="flex flex-col gap-2">
          <p>
            {recoveryCodeCount === 1
              ? '1 recovery code left.'
              : `${recoveryCodeCount} recovery codes left.`}{' '}
            Use one to log in when none of your passkeys is at hand.
          </p>
          <Button
            icon={faRotate}
            text="Generate new recovery codes"
            onClick={() => withPassword(regenerateCodes)}
            disabled={isBusy}
          />
        </div>
      )}
      {message && <FormMessage>{message}</FormMessage>}

      <Modal
        isOpen={pendingAction !== null}
        onClose={() => setPendingAction(null)}
        isNarrow
        label="Confirm with your password"
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            confirmPassword();
          }}
        >
          <h2 className="text-xl font-bold">Confirm with your password</h2>
          <Input
            icon={faKey}
            type="password"
            placeholder="Password"
            id="twoFactorPassword"
            label="Password"
            autoComplete="current-password"
            maxLength={100}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            message={passwordError || undefined}
          />
          <Button
            icon={faCheck}
            text={isBusy ? 'Loading...' : 'Confirm'}
            submit
            disabled={isBusy}
            variant="blue"
          />
        </form>
      </Modal>

      <Modal
        isOpen={recoveryCodes !== null}
        isNarrow
        closeOnBackgroundClick={false}
        label="Recovery codes"
      >
        <div className="flex flex-col gap-4">
          <h2 className="text-xl font-bold">Save your recovery codes</h2>
          <p>
            Each code logs you in once when you cannot use your passkeys. Keep
            them somewhere safe, they are shown only now.
          </p>
          <ul className="grid grid-cols-2 gap-2 font-mono">
            {recoveryCodes?.map((code) => (
              <li key={code}>{code}</li>
            ))}
          </ul>
          <Button
            icon={faCopy}
            text={copied ? 'Copied' : 'Copy codes'}
            onClick={copyCodes}
          />
          <Button
            icon={faCheck}
            text="I have saved the codes"
            onClick={closeCodes}
            variant="green"
          />
        </div>
      </Modal>
    </FormGroup>
  );
};

export default TwoFactor;
