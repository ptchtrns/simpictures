import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faMagnifyingGlass,
  faPlus,
  faUser,
} from '@fortawesome/free-solid-svg-icons';
import SimPicturesLogo from './Logo';

const items = [
  { icon: null, label: 'Home' },
  { icon: faMagnifyingGlass, label: 'Find' },
  { icon: faPlus, label: 'Upload' },
  { icon: faUser, label: 'Menu' },
];

const MobileNavigationSkeleton = () => {
  return (
    <div className="fixed md:hidden inset-x-0 bottom-0 z-20 rounded-t-xl pb-[env(safe-area-inset-bottom)] backdrop-blur-3xl bg-sp-gray-100/92 dark:bg-sp-gray-900/92 border-t border-sp-gray-200 dark:border-sp-gray-600">
      <div className="flex h-16 max-w-lg mx-auto px-2">
        {items.map(({ icon, label }) => (
          <div
            key={label}
            className="flex-1 flex flex-col items-center justify-center gap-1.5 text-xs leading-none text-sp-gray-500 dark:text-sp-gray-400 opacity-50"
          >
            <span className="h-7 flex items-center">
              {icon ? (
                <FontAwesomeIcon
                  aria-hidden="true"
                  icon={icon}
                  className="text-xl"
                />
              ) : (
                <SimPicturesLogo height="26" width="26" />
              )}
            </span>
            <span>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MobileNavigationSkeleton;
