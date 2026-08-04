import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faHome,
  faMagnifyingGlass,
  faPlus,
  faUser,
} from '@fortawesome/free-solid-svg-icons';
import BlockElement from '@/components/common/BlockElement';

const MobileNavigationSkeleton = () => {
  return (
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
  );
};

export default MobileNavigationSkeleton;
