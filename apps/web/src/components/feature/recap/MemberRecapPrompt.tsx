import type { ReactNode } from 'react';
import {
  faRightToBracket,
  faUpload,
  faUser,
} from '@fortawesome/free-solid-svg-icons';

import BlockElement from '@/components/common/BlockElement';
import { Button } from '@/components/common/Button';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { getMemberRecap } from '@/services/recap.service';
import { mutedText } from './RecapBlocks';

/* Invitations for visitors without numbers of their own in the recap. */

const PROMPT_ID = 'your-recap';

const hasOwnRecap = async (year: number) => {
  const user = await getSessionUser();
  return Boolean(user && (await getMemberRecap(year, user.id)));
};

export const OwnYearButton = () => (
  <Button
    icon={faUser}
    href={`#${PROMPT_ID}`}
    variant="white"
    text="See your own year"
    className="shrink-0"
  />
);

/* The button above, left out when the member's own year is already shown. */
export const OwnYearAction = async ({ year }: { year: number }) =>
  (await hasOwnRecap(year)) ? null : <OwnYearButton />;

const Prompt = ({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children: ReactNode;
}) => (
  <section id={PROMPT_ID} className="mt-12">
    <BlockElement className="flex flex-col items-center gap-4 p-8 sm:p-10 text-center">
      <h2>{title}</h2>
      <p className={mutedText}>{text}</p>
      {children}
    </BlockElement>
  </section>
);

const MemberRecapPrompt = async ({ year }: { year: number }) => {
  if (await hasOwnRecap(year)) return null;

  return (await getSessionUser()) ? (
    <Prompt
      title={`No pictures in ${year}`}
      text="Your own recap appears here once a picture of yours is published in the year."
    >
      <Button
        icon={faUpload}
        href="/upload"
        variant="blue"
        text="Upload a picture"
      />
    </Prompt>
  ) : (
    <Prompt
      title={`How was your ${year}?`}
      text="Log in to see the registrations you contributed, where you dominated and who your biggest fan is."
    >
      <Button
        icon={faRightToBracket}
        href="/auth"
        variant="blue"
        text="Log in"
      />
    </Prompt>
  );
};

export default MemberRecapPrompt;
