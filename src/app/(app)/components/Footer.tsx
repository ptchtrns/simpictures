import SocialMedia from "@/app/components/SocialMedia";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

async function getCurrentYear() {
  'use cache'
  return new Date().getFullYear()
}

export default function Footer() {
  return (
    <footer className="w-full bg-sp-gray-200 dark:bg-sp-gray-700 mt-16 px-4 sm:px-16 md:px-12 xl:px-16 2xl:px-0 pt-8 pb-32">
      <div className="flex items-end lg:items-start flex-col lg:flex-row 2xl:w-[1300px] 2xl:mx-auto">
        <div className="mr-auto flex flex-1 space-x-8 md:space-x-12 text-sm md:text-md">
          <div className="flex flex-col flex-1">
            <h5 className="font-bold text-sm mb-1">Docs</h5>
            <Link href="/docs/about" className="whitespace-nowrap">
              About
            </Link>
            <Link href="/docs/faq" className="whitespace-nowrap">
              FAQ
            </Link>
            <Link href="/docs/guidelines" className="whitespace-nowrap">
              Guidelines
            </Link>
            <Link href="/docs/privacy" className="whitespace-nowrap">
              Privacy Policy
            </Link>
            <Link href="/docs/terms" className="whitespace-nowrap">
              Terms of Service
            </Link>
            <Link href="/docs/cookies" className="whitespace-nowrap">
              Cookies
            </Link>
          </div>
          <div className="flex flex-col flex-1">
            <h5 className="font-bold text-sm mb-1">App</h5>
            <Link href="/blog" className="whitespace-nowrap">
              Blog
            </Link>
            <Link href="/" className="whitespace-nowrap">
              Home page
            </Link>
          </div>
        </div>
        <div className="flex flex-col flex-1 text-right items-end text-md md:text-lg">
          <div className="flex items-center h-10 w-10 relative mb-4">
            <Image src="/logo-square-black.svg" alt="simpictures logo" fill />
          </div>
          <SocialMedia />
          <Suspense>
            <p className="mt-2 text-sm text-sp-gray-500 dark:text-sp-gray-400">
              &copy; Copyright SimPictures.com {getCurrentYear()}
            </p>
          </Suspense>
          <p className="text-sm text-sp-gray-500 dark:text-sp-gray-400">
            by{" "}
            <Link
              href={"https://www.ptchtrns.com/"}
              target="_blank"
              rel="noopener noreferrer"
            >
              ptchtrns
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
