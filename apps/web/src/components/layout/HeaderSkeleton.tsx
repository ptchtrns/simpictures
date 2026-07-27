'use client';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faHome,
  faMagnifyingGlass,
  faPlus,
  faUser,
} from '@fortawesome/free-solid-svg-icons';
import BlockElement from '@/components/common/BlockElement';

export default function HeaderSkeleton() {
  return (
    <>
      {/* Desktop header skeleton */}
      <header className="hidden md:flex fixed top-0 left-0 right-0 z-20 items-center py-3 px-12 xl:px-48 2xl:px-56 backdrop-blur-3xl bg-sp-gray-100/92 dark:bg-sp-gray-900/92">
        <div className="flex items-center w-full max-w-[1300px] mx-auto">
          <div className="flex items-center gap-2 grow">
            <div className="w-10 h-10 bg-sp-gray-300 dark:bg-sp-gray-700 rounded-md animate-pulse" />
          </div>

          <div className="max-w-xs mx-10">
            <div className="w-full h-8 bg-sp-gray-300 dark:bg-sp-gray-700 rounded-md animate-pulse" />
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-sp-gray-300 dark:bg-sp-gray-700 rounded-full animate-pulse" />
            <div className="w-10 h-10 bg-sp-gray-300 dark:bg-sp-gray-700 rounded-full animate-pulse" />
            <div className="w-10 h-10 bg-sp-gray-300 dark:bg-sp-gray-700 rounded-full animate-pulse" />
          </div>
        </div>
      </header>

      {/* Mobile bottom navigation skeleton */}
      <BlockElement
        bgVariant="glass"
        className="fixed md:hidden bottom-3 left-3 sm:left-14 right-3 sm:right-14 h-14 z-20 flex items-center"
      >
        <div className="flex-1 flex flex-col items-center text-sp-gray-500 dark:text-sp-gray-400">
          <FontAwesomeIcon
            aria-hidden="true"
            icon={faHome}
            className="text-lg opacity-50"
          />
        </div>
        <div className="flex-1 flex flex-col items-center text-sp-gray-500 dark:text-sp-gray-400">
          <FontAwesomeIcon
            aria-hidden="true"
            icon={faMagnifyingGlass}
            className="text-lg opacity-50"
          />
        </div>
        <div className="flex-1 flex flex-col items-center text-sp-gray-500 dark:text-sp-gray-400">
          <FontAwesomeIcon
            aria-hidden="true"
            icon={faPlus}
            className="text-xl opacity-50"
          />
        </div>
        <div className="flex-1 flex flex-col items-center text-sp-gray-500 dark:text-sp-gray-400">
          <FontAwesomeIcon
            aria-hidden="true"
            icon={faUser}
            className="text-lg opacity-50"
          />
        </div>
      </BlockElement>
    </>
  );
}
