'use client';

import { ReactNode, useState } from 'react';
import { useForm } from 'react-hook-form';
import { startAuthentication } from '@simplewebauthn/browser';
import {
  faFingerprint,
  faKey,
  type IconDefinition,
} from '@fortawesome/free-solid-svg-icons';
import Input from '@/components/common/Input';
import FormMessage from '@/components/common/FormMessage';
import { Button } from '@/components/common/Button';

type RecoveryCodeInputs = { recoveryCode: string };

/*
 * Passkey or recovery code check, shared by the two-factor step of signing
 * in and the identity check before sensitive actions. The options route
 * returns WebAuthn options, the verify route takes a passkey response or a
 * recovery code.
 */
const PasskeyCheck = ({
  heading,
  passkeyText,
  optionsUrl,
  verifyUrl,
  submitIcon,
  submitText,
  onVerified,
}: {
  heading: ReactNode;
  passkeyText: string;
  optionsUrl: string;
  verifyUrl: string;
  submitIcon: IconDefinition;
  submitText: string;
  onVerified: () => void;
}) => {
  const [useRecoveryCode, setUseRecoveryCode] = useState(false);
  const [passkeyPending, setPasskeyPending] = useState(false);
  const [passkeyError, setPasskeyError] = useState('');

  const {
    register,
    handleSubmit,
    setError,
    formState: { isSubmitting, errors },
  } = useForm<RecoveryCodeInputs>();

  // Resolves to the error response, or null once verified.
  const submit = async (body: object) => {
    const res = await fetch(verifyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      onVerified();
      return null;
    }
    return res.json();
  };

  const onPasskey = async () => {
    setPasskeyPending(true);
    setPasskeyError('');
    try {
      const optionsRes = await fetch(optionsUrl, { method: 'POST' });
      const options = await optionsRes.json();
      if (!optionsRes.ok) {
        setPasskeyError(options.message);
        return;
      }

      const response = await startAuthentication({ optionsJSON: options.data });
      const result = await submit({ response });
      if (result) setPasskeyError(result.message);
    } catch {
      // Cancelled or timed out in the browser dialog
      setPasskeyError('The passkey was not used. Please try again.');
    } finally {
      setPasskeyPending(false);
    }
  };

  const onRecoveryCode = async (data: RecoveryCodeInputs) => {
    const result = await submit({ recoveryCode: data.recoveryCode });
    if (!result) return;
    if (result.fieldErrors?.recoveryCode) {
      setError('recoveryCode', {
        type: 'server',
        message: result.fieldErrors.recoveryCode,
      });
      return;
    }
    setError('root', { type: 'server', message: result.message });
  };

  return (
    <>
      <div className="flex flex-col gap-2">
        {heading}
        <span className="text-base font-normal block">
          {useRecoveryCode
            ? 'Enter one of the recovery codes you saved when you set up two-factor authentication. Each code works once.'
            : passkeyText}
        </span>
      </div>
      {useRecoveryCode ? (
        <form
          onSubmit={handleSubmit(onRecoveryCode)}
          className="flex flex-col gap-4"
        >
          <Input
            icon={faKey}
            type="text"
            placeholder="xxxxx-xxxxx"
            id="recoveryCode"
            autoComplete="one-time-code"
            {...register('recoveryCode', {
              required: 'Recovery code is required',
            })}
            maxLength={50}
            message={errors.recoveryCode?.message}
            label="Recovery code"
          />
          <Button
            icon={submitIcon}
            text={isSubmitting ? 'Loading...' : submitText}
            submit
            variant="blue"
            className="w-full"
            disabled={isSubmitting}
          />
          {errors.root && <FormMessage>{errors.root.message}</FormMessage>}
        </form>
      ) : (
        <div className="flex flex-col gap-4">
          <Button
            icon={faFingerprint}
            text={passkeyPending ? 'Waiting for passkey...' : 'Use passkey'}
            onClick={onPasskey}
            variant="blue"
            className="w-full"
            disabled={passkeyPending}
          />
          {passkeyError && <FormMessage>{passkeyError}</FormMessage>}
        </div>
      )}
      <button
        type="button"
        className="font-bold text-left text-sp-blue-600 hover:text-sp-blue-500"
        onClick={() => setUseRecoveryCode((value) => !value)}
      >
        {useRecoveryCode ? 'Use a passkey instead' : 'Use a recovery code'}
      </button>
    </>
  );
};

export default PasskeyCheck;
