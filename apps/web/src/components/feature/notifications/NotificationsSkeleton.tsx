import BlockElement from '@/components/common/BlockElement';
import SkeletonElement from '@/components/common/SkeletonElement';

export const NotificationsSkeleton = () => {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 mt-4 mb-16">
        <SkeletonElement className="h-7 w-40 mb-4" />
        <SkeletonElement className="h-4 w-60" />
      </div>
      <div className="flex flex-col gap-4">
        {Array.from({ length: 10 }).map((_, count) => (
          <BlockElement
            key={'notification-page-skelethon-' + count}
            className="flex gap-4 items-center"
          >
            <SkeletonElement className="w-35 h-21.25" />
            <div className="grow flex flex-col gap-4">
              <SkeletonElement className="h-4 w-60" />
              <SkeletonElement className="h-4 w-60" />
            </div>
          </BlockElement>
        ))}
      </div>
    </div>
  );
};
