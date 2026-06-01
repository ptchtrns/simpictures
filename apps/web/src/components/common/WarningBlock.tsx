import {
  faExclamation,
  faInfo,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { ReactNode } from 'react';

const WarningBlock = ({
  children,
  className,
  variation = 'info',
}: {
  children: ReactNode;
  className?: string;
  variation?: 'info' | 'warning' | 'error';
}) => {
  return (
    <div
      role={variation === 'info' ? 'status' : 'alert'}
      className={`${variation === 'error' ? 'bg-sp-red-400/20 border border-sp-red-400/60' : variation === 'warning' ? 'bg-sp-gold-600/20 border border-sp-gold-600/60' : 'border-sp-gray-200 dark:border-sp-gray-500'} border px-4 py-2.5 rounded-xl flex gap-4 items-center ${className}`}
    >
      <div>
        <FontAwesomeIcon
          aria-hidden="true"
          icon={
            variation === 'error'
              ? faXmark
              : variation === 'warning'
                ? faExclamation
                : faInfo
          }
        />
      </div>
      <div>{children}</div>
    </div>
  );
};

export default WarningBlock;
