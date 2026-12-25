'use client';

import { Button } from '../../common/Button';
import { faCheck } from '@fortawesome/free-solid-svg-icons';
import { ThemedLink } from '../../common/ThemedLink';
import { useEffect, useState } from 'react';
import BlockElement from '../../common/BlockElement';

const CookieMessage = ({ bottomMenu }: { bottomMenu?: boolean }) => {
  const [dismissed, setDismissed] = useState(true);
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setDismissed(localStorage?.getItem('cookie_message') === 'accept'); // eslint-disable-line react-hooks/set-state-in-effect
    }
  }, []);
  if (!dismissed) {
    return (
      <div
        className={`fixed z-10 ${bottomMenu ? 'bottom-[calc(4rem+env(safe-area-inset-bottom))] md:bottom-0' : 'bottom-0'} left-0 right-0 w-full`}
      >
        <BlockElement
          bgVariant="glass"
          className="py-3 px-4 my-3 mx-3 sm:mx-14 md:mx-32 xl:mx-52 2xl:mx-auto w-auto 2xl:w-[1300px] flex items-center x-10 z-20"
        >
          <span className="grow pr-4 text-pretty">
            This website only uses cookies that are necessary for it to work.{' '}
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
            text="Got it"
            onClick={() => {
              setDismissed(true);
              localStorage.setItem('cookie_message', 'accept');
            }}
            variant="green"
            className="text-white inline-block"
          />
        </BlockElement>
      </div>
    );
  }
};

export default CookieMessage;
