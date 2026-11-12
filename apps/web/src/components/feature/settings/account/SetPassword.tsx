'use client';

import { useState } from 'react';
import { faEnvelope } from '@fortawesome/free-solid-svg-icons';
import { Button } from '@/components/common/Button';
import FormGroup from '@/components/common/FormGroup';
import FormMessage from '@/components/common/FormMessage';

/* Accounts created with Google set their first password through a reset link. */
const SetPassword = ({ email }: { email: string }) => {
  const [isSending, setIsSending] = useState(false);
  const [result, setResult] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);

  const sendLink = async () => {
    setIsSending(true);
    const res = await fetch('/api/v1/auth/send-reset-link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    setResult(
      res.ok
        ? { type: 'success', text: `We sent a link to ${email}.` }
        : { type: 'error', text: (await res.json()).message },
    );
    setIsSending(false);
  };

  return (
    <FormGroup title="Password" className="p-4 flex flex-col gap-4">
      <p>
        Your account has no password, you log in with Google. To set one, we
        will send a link to your e-mail.
      </p>
      {result && <FormMessage type={result.type}>{result.text}</FormMessage>}
      <Button
        icon={faEnvelope}
        text={isSending ? 'Sending...' : 'Send link'}
        onClick={sendLink}
        disabled={isSending}
        variant="blue"
      />
    </FormGroup>
  );
};

export default SetPassword;
