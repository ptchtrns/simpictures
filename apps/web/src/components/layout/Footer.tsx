import SimPicturesLogo from '@/components/layout/Logo';
import SocialMedia from '@/components/layout/SocialMedia';
import Link from 'next/link';
import { Suspense } from 'react';
import {
  GITHUB_NEW_ISSUE_URL,
  GITHUB_REPO_URL,
  TRELLO_ROADMAP_URL,
} from '@/lib/constants/links';
import { LATEST_RECAP_YEAR, recapPath } from '@/lib/constants/recap';

async function getCurrentYear() {
  'use cache';
  return new Date().getFullYear();
}

const Footer = () => {
  return (
    <footer className="w-full bg-sp-gray-200 dark:bg-sp-gray-700 mt-16 px-4 sm:px-16 md:px-12 xl:px-16 2xl:px-0 pt-8 pb-32">
      <div className="flex items-end lg:items-start flex-col lg:flex-row 2xl:w-325 2xl:mx-auto">
        <div className="mr-auto flex flex-1 space-x-8 md:space-x-12 text-sm md:text-md">
          <div className="flex flex-col flex-1">
            <h2 className="font-bold text-base mb-1">Docs</h2>
            <Link href="/docs/about" className="py-0.75 hover:text-sp-blue-400">
              About
            </Link>
            <Link href="/docs/faq" className="py-0.75 hover:text-sp-blue-400">
              FAQ
            </Link>
            <Link
              href="/docs/guidelines"
              className="py-0.75 hover:text-sp-blue-400"
            >
              Guidelines
            </Link>
            <Link
              href="/docs/privacy"
              className="py-0.75 hover:text-sp-blue-400"
            >
              Privacy Policy
            </Link>
            <Link href="/docs/terms" className="py-0.75 hover:text-sp-blue-400">
              Terms of Service
            </Link>
            <Link
              href="/docs/cookies"
              className="py-0.75 hover:text-sp-blue-400"
            >
              Cookies
            </Link>
            <Link href="/docs/api" className="py-0.75 hover:text-sp-blue-400">
              Public API
            </Link>
          </div>
          <div className="flex flex-col flex-1">
            <h2 className="font-bold text-base mb-1">App</h2>
            <Link href="/" className="py-0.75 hover:text-sp-blue-400">
              Home page
            </Link>
            <Link
              href="/data/addons"
              className="py-0.75 hover:text-sp-blue-400"
            >
              Addons
            </Link>
            <Link
              href="/data/airlines"
              className="py-0.75 hover:text-sp-blue-400"
            >
              Airlines
            </Link>
            <Link href="/blog" className="py-0.75 hover:text-sp-blue-400">
              Blog
            </Link>
            <Link
              href={recapPath(LATEST_RECAP_YEAR)}
              className="py-0.75 hover:text-sp-blue-400"
            >
              {LATEST_RECAP_YEAR} Recap
            </Link>
            <Link href="/support" className="py-0.75 hover:text-sp-blue-400">
              Support the project
            </Link>
            <Link
              href={TRELLO_ROADMAP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="py-0.75 hover:text-sp-blue-400"
            >
              Roadmap
            </Link>
            <Link
              href={GITHUB_NEW_ISSUE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="py-0.75 hover:text-sp-blue-400"
            >
              Feedback
            </Link>
            <Link
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="py-0.75 hover:text-sp-blue-400"
            >
              GitHub
            </Link>
          </div>
        </div>
        <div className="flex flex-col flex-1 text-right items-end text-md md:text-lg">
          <div className="flex items-center size-10 relative mb-4 shadow">
            <SimPicturesLogo />
          </div>
          <SocialMedia />
          <Suspense fallback={null}>
            <p className="mt-2 text-sm text-sp-gray-500 dark:text-sp-gray-400">
              &copy; Copyright SimPictures.com {getCurrentYear()}
            </p>
          </Suspense>
          <p className="text-sm text-sp-gray-500 dark:text-sp-gray-400">
            by{' '}
            <Link
              href={'https://www.ptchtrns.com/'}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-sp-blue-400"
            >
              ptchtrns
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
