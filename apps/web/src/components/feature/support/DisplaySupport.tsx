import { ReactNode, Suspense } from 'react';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
  faAws,
  faDiscord,
  faGithub,
  faPatreon,
  faTrello,
} from '@fortawesome/free-brands-svg-icons';
import {
  faArrowDown,
  faCameraRetro,
  faCheck,
  faCommentDots,
  faCrown,
  faDatabase,
  faEnvelope,
  faLayerGroup,
  faPuzzlePiece,
  faServer,
  faShieldHalved,
  faUpload,
} from '@fortawesome/free-solid-svg-icons';
import { Button } from '@/components/common/Button';
import BlockElement from '@/components/common/BlockElement';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import SimPicturesLogo from '@/components/layout/Logo';
import { SupportStats, SupportStatsSkeleton } from './SupportStats';
import SupportSupporters from './SupportSupporters';

const assurances = [
  'Run by volunteers, funded by supporters',
  'Every upload screened by volunteers',
  'Perks sync from Patreon automatically',
];

/*
 * Perks must match the code: upload limits come from derivedUploadLimit in
 * db/queries/users.ts, badges from lib/badges.ts, the Discord role from
 * patreonRoleSync.service.ts and wall order from selectPatreonSupporters.
 */
const tiers: {
  name: string;
  description: string;
  highlight?: string;
  perks: string[];
}[] = [
  {
    name: 'Supporter',
    description:
      'Help cover the monthly running costs and get recognized for it.',
    perks: [
      'Crown badge next to your name on pictures, comments and your profile',
      'A spot on the supporters wall on this page',
      'Supporter role on our Discord server',
    ],
  },
  {
    name: 'Super Supporter',
    description:
      'For active uploaders who want more room in the screening queue.',
    highlight: 'Double upload slots',
    perks: ['Everything in Supporter', '10 upload slots instead of 5'],
  },
  {
    name: 'Sponsor',
    description:
      'The biggest contribution to hosting and new features on SimPictures.',
    perks: [
      'Everything in Super Supporter',
      'Listed first on the supporters wall',
    ],
  },
];

const reasons: { icon: IconDefinition; title: string; text: string }[] = [
  {
    icon: faCameraRetro,
    title: 'A lasting home for great shots',
    text: 'Screenshots shared on Discord or social media are buried within hours. SimPictures keeps them permanent, searchable and credited to the person who took them.',
  },
  {
    icon: faPuzzlePiece,
    title: 'Know what is in the picture',
    text: 'Every picture lists the simulator, aircraft, addon, airline and route behind it, so you can discover new addons and recreate the scene yourself.',
  },
  {
    icon: faShieldHalved,
    title: 'Quality you can rely on',
    text: 'Each submission is reviewed by at least two screeners against public guidelines, and every new aircraft, addon and airline is researched before it is added.',
  },
  {
    icon: faLayerGroup,
    title: 'Every simulator in one place',
    text: 'MSFS, X-Plane, DCS and others share one database instead of being split across separate communities.',
  },
];

const costs: { icon: IconDefinition; title: string; text: string }[] = [
  {
    icon: faAws,
    title: 'Amazon Web Services',
    text: 'Picture storage in several sizes, worldwide delivery through a CDN, image processing, backups and the Discord bot.',
  },
  {
    icon: faServer,
    title: 'Vercel',
    text: 'Hosting for the website itself and the server functions behind every page.',
  },
  {
    icon: faDatabase,
    title: 'Database',
    text: 'The PostgreSQL database holding every picture, member, aircraft, addon and airline.',
  },
  {
    icon: faEnvelope,
    title: 'E-mail and domain',
    text: 'Account and notification e-mails, the support mailbox and the simpictures.com domain.',
  },
];

const IconCard = ({
  icon,
  title,
  text,
}: {
  icon: IconDefinition;
  title: string;
  text: string;
}) => (
  <BlockElement className="flex gap-4 p-6">
    <div className="flex items-center justify-center shrink-0 size-10 rounded-xl bg-sp-blue-400/10 text-sp-blue-400">
      <FontAwesomeIcon aria-hidden="true" icon={icon} />
    </div>
    <div>
      <h3 className="text-lg mb-1">{title}</h3>
      <p className="text-sp-gray-500 dark:text-sp-gray-400">{text}</p>
    </div>
  </BlockElement>
);

const SectionHeading = ({ title, text }: { title: string; text?: string }) => (
  <div className="text-center mb-8">
    <h2 className="mb-2">{title}</h2>
    {text && (
      <p className="text-sp-gray-500 dark:text-sp-gray-400 max-w-150 mx-auto">
        {text}
      </p>
    )}
  </div>
);

const ContributeCard = ({
  icon,
  title,
  text,
  children,
}: {
  icon: IconDefinition;
  title: string;
  text: string;
  children: ReactNode;
}) => (
  <BlockElement className="flex flex-col justify-between gap-6 p-6">
    <div className="flex gap-4">
      <div className="flex items-center justify-center shrink-0 size-10 rounded-xl bg-sp-blue-400/10 text-sp-blue-400">
        <FontAwesomeIcon aria-hidden="true" icon={icon} />
      </div>
      <div>
        <h3 className="text-lg mb-1">{title}</h3>
        <p className="text-sp-gray-500 dark:text-sp-gray-400">{text}</p>
      </div>
    </div>
    <div className="flex flex-wrap gap-2">{children}</div>
  </BlockElement>
);

const DisplaySupport = () => {
  const patreonUrl = process.env.NEXT_PUBLIC_PATREON_URL ?? '';
  const discordUrl = process.env.NEXT_PUBLIC_DISCORD_INVITE_URL;
  const githubUrl = process.env.NEXT_PUBLIC_GITHUB_URL;
  const feedbackUrl = process.env.NEXT_PUBLIC_FEEDBACK_FORM_URL;
  const roadmapUrl = process.env.NEXT_PUBLIC_TRELLO_ROADMAP_URL;

  return (
    <div className="max-w-250 mx-auto flex flex-col gap-20">
      {/* Hero and numbers read as one block, so the gap between them is smaller */}
      <div className="flex flex-col gap-12">
        <section className="text-center mt-6">
          <SimPicturesLogo className="inline-block mb-8 size-12" />
          <h1 className="mb-4">Support SimPictures</h1>
          <p className="text-lg text-sp-gray-500 dark:text-sp-gray-400 max-w-160 mx-auto mb-8">
            SimPictures is an independent home for flight simulation
            photography. It is built by one developer, screened by volunteers
            and paid for by its community. Your support on Patreon keeps every
            picture online, fast to load and free of ads.
          </p>
          <div className="flex flex-wrap justify-center gap-3 mb-8">
            <Button
              icon={faPatreon}
              href={patreonUrl}
              isExternal
              variant="patreon"
              text="Become a supporter"
            />
            <Button icon={faArrowDown} href="#tiers" text="Compare tiers" />
          </div>
          <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sp-gray-500 dark:text-sp-gray-400">
            {assurances.map((assurance) => (
              <li key={assurance} className="flex items-center gap-2">
                <FontAwesomeIcon
                  aria-hidden="true"
                  icon={faCheck}
                  className="text-sp-green-400"
                />
                {assurance}
              </li>
            ))}
          </ul>
        </section>

        <section aria-label="SimPictures in numbers">
          <Suspense fallback={<SupportStatsSkeleton />}>
            <SupportStats />
          </Suspense>
        </section>
      </div>

      <section>
        <SectionHeading
          title="What you are supporting"
          text="Flight simulators produce stunning visuals every day, but there was no dedicated place to collect, credit and learn from them."
        />
        <div className="grid md:grid-cols-2 gap-4">
          {reasons.map((reason) => (
            <IconCard key={reason.title} {...reason} />
          ))}
        </div>
      </section>

      <section id="tiers" className="scroll-mt-24">
        <SectionHeading
          title="Membership tiers"
          text="Pick a tier on Patreon, then connect Patreon in your account settings. Your badge and perks appear on SimPictures automatically and stay in sync with your membership."
        />
        <div className="grid md:grid-cols-3 gap-4 items-stretch">
          {tiers.map((tier) => (
            <BlockElement
              key={tier.name}
              className={`relative flex flex-col p-6 ${
                tier.highlight
                  ? 'border-sp-blue-400 dark:border-sp-blue-400'
                  : ''
              }`}
            >
              {tier.highlight && (
                <span className="absolute -top-3 left-6 rounded-full bg-sp-blue-400 px-3 text-white font-bold">
                  {tier.highlight}
                </span>
              )}
              <div className="flex items-center gap-2 mb-2">
                <FontAwesomeIcon
                  aria-hidden="true"
                  icon={faCrown}
                  className="text-sp-gold-400"
                />
                <h3>{tier.name}</h3>
              </div>
              <p className="text-sp-gray-500 dark:text-sp-gray-400 mb-6">
                {tier.description}
              </p>
              <ul className="flex flex-col gap-3 mb-8 flex-1">
                {tier.perks.map((perk) => (
                  <li key={perk} className="flex items-start gap-3">
                    <FontAwesomeIcon
                      aria-hidden="true"
                      icon={faCheck}
                      className="text-sp-green-400 mt-1 shrink-0"
                    />
                    {perk}
                  </li>
                ))}
              </ul>
              <Button
                icon={faPatreon}
                href={`${patreonUrl}/membership`}
                isExternal
                variant={tier.highlight ? 'patreon' : 'neutral'}
                text={`Join as ${tier.name}`}
                className="w-full [&>a]:text-center"
              />
            </BlockElement>
          ))}
        </div>
        <p className="text-center text-sp-gray-500 dark:text-sp-gray-400 max-w-150 mx-auto mt-6">
          Upload slots are how many of your pictures can wait in the queue or
          sit in drafts at once. The Discord role needs Discord connected too.
          Manage both in{' '}
          <Link
            href="/settings/account"
            className="text-sp-blue-400 hover:link-underline"
          >
            account settings
          </Link>
          .
        </p>
      </section>

      <section>
        <SectionHeading
          title="Where the money goes"
          text="SimPictures runs on paid services, and the bill grows with every accepted picture, as each one is stored in several sizes and delivered worldwide."
        />
        <div className="grid md:grid-cols-2 gap-4">
          {costs.map((cost) => (
            <IconCard key={cost.title} {...cost} />
          ))}
        </div>
      </section>

      <Suspense fallback={<LoadingAnimationCircle className="my-16" />}>
        <SupportSupporters />
      </Suspense>

      <section>
        <BlockElement className="flex flex-col items-center gap-4 p-8 sm:p-10 text-center">
          <h2>Keep SimPictures in the air</h2>
          <p className="text-sp-gray-500 dark:text-sp-gray-400 max-w-140">
            Every membership, whatever the tier, goes straight into running the
            site and keeping it independent.
          </p>
          <Button
            icon={faPatreon}
            href={patreonUrl}
            isExternal
            variant="patreon"
            text="Support SimPictures on Patreon"
            className="mt-2"
          />
        </BlockElement>
      </section>

      <section>
        <SectionHeading
          title="Other ways to help"
          text="Not able to support financially? Taking part helps just as much."
        />
        <div className="grid md:grid-cols-2 gap-4">
          <ContributeCard
            icon={faUpload}
            title="Share your pictures"
            text="Every accepted picture grows the database and helps others discover aircraft, addons and scenery."
          >
            <Button icon={faUpload} href="/upload" text="Upload a picture" />
          </ContributeCard>
          {discordUrl && (
            <ContributeCard
              icon={faDiscord}
              title="Join the community"
              text="Meet other virtual aviators and photographers, share your shots and get feedback on them."
            >
              <Button
                icon={faDiscord}
                href={discordUrl}
                isExternal
                variant="discord"
                text="Join our Discord"
              />
            </ContributeCard>
          )}
          <ContributeCard
            icon={faCommentDots}
            title="Share feedback"
            text="Suggest features, report bugs or follow what is being worked on next."
          >
            {feedbackUrl && (
              <Button
                icon={faCommentDots}
                href={feedbackUrl}
                isExternal
                text="Send feedback"
              />
            )}
            {roadmapUrl && (
              <Button
                icon={faTrello}
                href={roadmapUrl}
                isExternal
                text="View roadmap"
              />
            )}
          </ContributeCard>
          <ContributeCard
            icon={faGithub}
            title="Contribute code"
            text={
              githubUrl
                ? 'SimPictures is open source. Pull requests and issues are welcome.'
                : 'SimPictures is going open source. The repository will be published on GitHub soon.'
            }
          >
            <Button
              icon={faGithub}
              href={githubUrl || undefined}
              isExternal
              disabled={!githubUrl}
              text={githubUrl ? 'View on GitHub' : 'Coming soon'}
              className="has-[:disabled]:opacity-50 has-[:disabled]:hover:bg-sp-gray-600 [&_button:disabled]:cursor-not-allowed"
            />
          </ContributeCard>
        </div>
      </section>
    </div>
  );
};

export default DisplaySupport;
