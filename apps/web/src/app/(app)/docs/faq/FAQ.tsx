'use client';

import { ReactNode } from 'react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/common/Accordion';
import { ThemedLink } from '@/components/common/ThemedLink';
import { DISCORD_INVITE_URL } from '@/lib/constants/links';

type FaqEntry = {
  id: string;
  question: string;
  answer: ReactNode;
};

type FaqGroup = {
  title: string;
  entries: FaqEntry[];
};

const submissionsFaqEntries: FaqEntry[] = [
  {
    id: 'screening-time',
    question: 'How long does it take for my picture to get screened?',
    answer: (
      <>
        It usually takes around a few days to take a decision on a submission.
        Factors, such as volunteer screeners&apos; time availability, queue
        length, and need for further review, may affect your waiting time.
      </>
    ),
  },
  {
    id: 'rejected',
    question: 'Why was my picture rejected? Can I resubmit it?',
    answer: (
      <>
        Your rejection will include a rejection reason explaining what
        didn&apos;t meet our standards. You can check the full list of reasons
        and what they mean in the{' '}
        <ThemedLink href="/docs/guidelines#4-rejection-reasons">
          Guidelines
        </ThemedLink>
        . Once you&apos;ve fixed the issue, feel free to submit the picture
        again.
      </>
    ),
  },
  {
    id: 'categories',
    question: 'What are picture categories and how do I pick one?',
    answer: (
      <>
        Every submission must be assigned a category describing its main
        subject, such as Aircraft, Airport, or Formation & Events. See the full
        list with descriptions in the{' '}
        <ThemedLink href="/docs/guidelines#3-picture-categories">
          Guidelines
        </ThemedLink>
        .
      </>
    ),
  },
  {
    id: 'edit-metadata',
    question: 'Can I edit a picture after submitting it?',
    answer: (
      <>
        Metadata can only be edited while a picture is still a draft, before you
        submit it to the queue. Once it&apos;s submitted, it can no longer be
        changed directly, so double-check everything before you send it in. You
        can either remove a submission from the queue and upload a picture
        again, or contact{' '}
        <ThemedLink isExternal href="mailto:support@simpictures.com">
          support@simpictures.com
        </ThemedLink>{' '}
        if it&apos;s already public.
      </>
    ),
  },
  {
    id: 'delete-picture',
    question: 'Can I delete a picture I already submitted?',
    answer: (
      <>
        You can remove a submission yourself while it&apos;s still a draft or
        waiting in the queue. Once a picture has been accepted and published,
        contact{' '}
        <ThemedLink isExternal href="mailto:support@simpictures.com">
          support@simpictures.com
        </ThemedLink>{' '}
        to have it removed.
      </>
    ),
  },
  {
    id: 'upload-limit',
    question: 'Why is there an upload limit and how do I raise it?',
    answer: (
      <>
        The limit counts how many of your pictures are waiting in the queue or
        saved as drafts, not how many you can upload in total. It keeps the
        queue manageable for our volunteer screeners and stops a single member
        from flooding it. A verified account starts with 5 slots, while staff
        and the higher Patreon tiers get 10. Slots free up as your submissions
        are accepted or rejected, so submitting your drafts and waiting for
        screening is usually enough.
      </>
    ),
  },
  {
    id: 'editing-allowed',
    question: 'Is post-processing or editing my screenshots allowed?',
    answer: (
      <>
        Light editing, such as color correction or cropping, is fine as long as
        the picture still accurately represents the flight simulation
        experience. Heavy manipulation that misrepresents the scene may lead to
        a rejection.
      </>
    ),
  },
  {
    id: 'become-screener',
    question: 'How do I become a screener?',
    answer: (
      <>
        Screeners are members who volunteer to handle the submission queue.
        We&apos;re currently not looking for more screeners, but you can follow
        our{' '}
        <ThemedLink href="/docs/about#stay-connected">social media</ThemedLink>{' '}
        to get updates if this changes.
      </>
    ),
  },
];

const accountFaqEntries: FaqEntry[] = [
  {
    id: 'account-settings',
    question: 'How do I change my username, email, password, or profile info?',
    answer: (
      <>
        You can manage your account and profile details, including your
        password, home airport, profile picture, and banner, from your{' '}
        <ThemedLink href="/settings">account settings</ThemedLink>. To change
        your email or username, please contact{' '}
        <ThemedLink isExternal href="mailto:support@simpictures.com">
          support@simpictures.com
        </ThemedLink>
        .
      </>
    ),
  },
  {
    id: 'delete-account',
    question: 'Can I delete my account?',
    answer: (
      <>
        Yes. To delete your account along with all of your data, please contact{' '}
        <ThemedLink isExternal href="mailto:support@simpictures.com">
          support@simpictures.com
        </ThemedLink>
        .
      </>
    ),
  },
  {
    id: 'free',
    question: 'Is SimPictures free to use?',
    answer: <>Yes, SimPictures is completely free to use.</>,
  },
];

const platformFaqEntries: FaqEntry[] = [
  {
    id: 'missing-aircraft',
    question:
      "What if an aircraft, airline, or addon I'm looking for isn't listed?",
    answer: (
      <>
        Type the aircraft&apos;s, airline&apos;s, or addon&apos;s name in the
        select input field and click the &quot;Create ...&quot; option.
        Screeners will notice your new entry suggestion and update the database
        accordingly.
      </>
    ),
  },
];

const legalAndSupportFaqEntries: FaqEntry[] = [
  {
    id: 'data-export',
    question: 'Can I get a copy of my personal data?',
    answer: (
      <>
        Yes. Contact{' '}
        <ThemedLink isExternal href="mailto:support@simpictures.com">
          support@simpictures.com
        </ThemedLink>{' '}
        to request an export of your data. See our{' '}
        <ThemedLink href="/docs/privacy">Privacy Policy</ThemedLink> for details
        on what we collect.
      </>
    ),
  },
  {
    id: 'contact-support',
    question: 'How can I contact support?',
    answer: (
      <>
        You can reach out to{' '}
        <ThemedLink isExternal href="mailto:support@simpictures.com">
          support@simpictures.com
        </ThemedLink>{' '}
        or create a ticket on{' '}
        <ThemedLink isExternal href={DISCORD_INVITE_URL}>
          Discord server
        </ThemedLink>
        .
      </>
    ),
  },
];

const faqGroups: FaqGroup[] = [
  { title: 'Submissions & Screening', entries: submissionsFaqEntries },
  { title: 'Account', entries: accountFaqEntries },
  { title: 'Platform', entries: platformFaqEntries },
  { title: 'Legal & Support', entries: legalAndSupportFaqEntries },
];

const FAQ = () => {
  return (
    <div>
      <h1 className="mb-6 mt-6 block">Frequently Asked Questions</h1>
      <p className="mb-4 mt-3 block leading-relaxed text-gray-800 dark:text-gray-200">
        Here are some common questions and answers to help you out. This page
        will be updated over time.
      </p>

      {faqGroups.map((group) => (
        <div key={group.title} className="mb-8">
          <h2 className="mb-2 mt-6 block">{group.title}</h2>
          <Accordion type="single" collapsible>
            {group.entries.map((entry) => (
              <AccordionItem key={entry.id} value={entry.id}>
                <AccordionTrigger value={entry.id}>
                  {entry.question}
                </AccordionTrigger>
                <AccordionContent value={entry.id}>
                  {entry.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      ))}
    </div>
  );
};

export default FAQ;
