'use client';

import { Button } from '../../common/Button';
import { faCheck } from '@fortawesome/free-solid-svg-icons';
import { ThemedLink } from '../../common/ThemedLink';
import { useEffect, useState } from 'react';

export default function CookieMessage({
  bottomMenu,
}: {
  bottomMenu?: boolean;
}) {
  const [consent, setConsent] = useState(true);
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setConsent(localStorage?.getItem('cookie_message') === 'accept'); // eslint-disable-line react-hooks/set-state-in-effect
    }
  }, []);
  if (!consent) {
    return (
      <div
        className={`fixed z-10 ${bottomMenu ? 'bottom-16 md:bottom-0' : 'bottom-0'} left-0 right-0 w-full`}
      >
        <div className="py-3 px-4 my-3 mx-3 sm:mx-14 md:mx-32 xl:mx-52 2xl:mx-auto w-auto 2xl:w-[1300px] flex items-center backdrop-blur-3xl bg-sp-gray-100/92 dark:bg-sp-gray-900/92 x-10 z-20 rounded-xl border border-sp-gray-200 dark:border-sp-gray-600">
          <span className="grow pr-4 text-pretty">
            This website uses cookies for best experience.{' '}
            <ThemedLink
              href="/docs/cookies/"
              withIcon
              isExternal
              ariaLabel="Learn more about SimPictures cookie policy"
            >
              Learn more
            </ThemedLink>
          </span>
          <Button
            submit
            icon={faCheck}
            text="Accept"
            onClick={() => {
              setConsent(true);
              localStorage.setItem('cookie_message', 'accept');
            }}
            variant="green"
            className="text-white inline-block"
          />
        </div>
      </div>
    );
  }
}
