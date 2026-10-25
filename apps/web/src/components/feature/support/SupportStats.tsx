import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
  faBuilding,
  faImage,
  faPuzzlePiece,
  faUsers,
} from '@fortawesome/free-solid-svg-icons';
import BlockElement from '@/components/common/BlockElement';
import SkeletonElement from '@/components/common/SkeletonElement';
import { getSiteStats } from '@/services/support.service';

const numberFormat = new Intl.NumberFormat('en-US');

const StatCard = ({
  icon,
  label,
  value,
}: {
  icon: IconDefinition;
  label: string;
  value: number;
}) => (
  <BlockElement className="flex flex-col items-center gap-1 p-6 text-center">
    <FontAwesomeIcon
      aria-hidden="true"
      icon={icon}
      className="text-sp-blue-400 text-xl mb-2"
    />
    <span className="text-3xl font-black">{numberFormat.format(value)}</span>
    <span className="text-sp-gray-500 dark:text-sp-gray-400">{label}</span>
  </BlockElement>
);

export const SupportStats = async () => {
  const stats = await getSiteStats();
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard icon={faImage} label="Pictures" value={stats.pictures} />
      <StatCard icon={faUsers} label="Members" value={stats.users} />
      <StatCard
        icon={faPuzzlePiece}
        label="Aircraft and addons"
        value={stats.addons}
      />
      <StatCard icon={faBuilding} label="Airlines" value={stats.airlines} />
    </div>
  );
};

export const SupportStatsSkeleton = () => (
  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
    {Array.from({ length: 4 }, (_, i) => (
      <SkeletonElement key={i} className="h-36" />
    ))}
  </div>
);
