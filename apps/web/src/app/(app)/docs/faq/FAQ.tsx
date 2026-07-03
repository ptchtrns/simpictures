'use client';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/common/Accordion';
import { ThemedLink } from '@/components/common/ThemedLink';

export default function FAQ() {
  return (
    <div>
      <h1 className="mb-6 mt-6 block">Frequently Asked Questions</h1>
      <p className="mb-4 mt-3 block leading-relaxed text-gray-800 dark:text-gray-200">
        Here are some common questions and answers to help you out. This page
        will be updated over time.
      </p>

      <Accordion type="single" collapsible>
        <AccordionItem value="item-2">
          <AccordionTrigger value="item-2">
            How long does it take for my picture to get screened?
          </AccordionTrigger>
          <AccordionContent value="item-2">
            It usually takes less than 24 hours to take a decision on your
            submission, however sometimes it may take longer.
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="item-3">
          <AccordionTrigger value="item-3">
            How can I contact support?
          </AccordionTrigger>
          <AccordionContent value="item-3">
            You can reach out to{' '}
            <ThemedLink isExternal href="mailto:support@simpictures.com">
              support@simpictures.com
            </ThemedLink>{' '}
            or create a ticket on{' '}
            <ThemedLink
              isExternal
              href={process.env.NEXT_PUBLIC_DISCORD_INVITE_URL ?? ''}
            >
              Discord server
            </ThemedLink>
            .
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
