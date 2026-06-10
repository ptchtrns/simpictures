'use client';

import FormMessage from '@/components/common/FormMessage';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import { Button } from '@/components/common/Button';
import { faEnvelope } from '@fortawesome/free-solid-svg-icons';
import { useEffect, useState } from 'react';
import FormGroup from '@/components/common/FormGroup';

const NewsletterForm = () => {
  const [newsletter, setNewsletter] = useState<boolean | null>(null);
  const [blacklisted, setBlacklisted] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const loadNewsletter = async () => {
      const res = await fetch('/api/v1/settings/newsletter')
        .then((r) => r.json())
        .then((res) => res.data)
        .catch(() => null);

      if (res && !res.blacklisted) setNewsletter(true);
      else setNewsletter(false);

      if (res && res.blacklisted) setBlacklisted(true);
    };

    loadNewsletter();
  }, []);

  const handleSubscribe = async () => {
    setLoading(true);
    setError('');

    try {
      await fetch('/api/v1/settings/newsletter', { method: 'POST' });
      setNewsletter(true);
    } catch (e: unknown) {
      setError('Subscription failed. Please try again later.');
      console.log(e);
    } finally {
      setLoading(false);
    }
  };

  const handleUnsubscribe = async () => {
    setLoading(true);
    setError('');

    try {
      await fetch('/api/v1/settings/newsletter', { method: 'DELETE' });
      setNewsletter(false);
    } catch (e: unknown) {
      setError('Unsubscription failed. Please try again later.');
      console.log(e);
    } finally {
      setLoading(false);
    }
  };

  if (newsletter === null)
    return <LoadingAnimationCircle size="sm" className="my-4" />;

  return (
    <FormGroup title="Newsletter" className="p-4">
      <p>
        Get notified about new SimPictures improvements, news and more stuff
        related to virtual aviation!
      </p>
      {newsletter ? (
        <Button
          icon={faEnvelope}
          text={loading ? 'Unsubscribing...' : 'Unsubscribe'}
          variant="red"
          className="mt-4"
          onClick={handleUnsubscribe}
          disabled={loading}
        />
      ) : (
        <>
          <Button
            icon={faEnvelope}
            text={loading ? 'Subscribing...' : 'Subscribe'}
            variant="blue"
            className="mt-4"
            onClick={handleSubscribe}
            disabled={loading || blacklisted}
          />
          {blacklisted && (
            <FormMessage>
              Please contact support to subscribe to the newsletter
            </FormMessage>
          )}
        </>
      )}
      {error && <FormMessage className="mt-2">{error}</FormMessage>}
    </FormGroup>
  );
};

export default NewsletterForm;
