import SkeletonElement from '@/components/common/SkeletonElement';

const PictureListSkeleton = ({ count = 18 }: { count?: number }) => {
  return (
    <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 list-none">
      {Array.from({ length: count }).map((_, index) => (
        <li key={index} className="list-none">
          <div className="w-full bg-white dark:bg-sp-gray-700 rounded-xl overflow-hidden border border-sp-gray-200 dark:border-sp-gray-600">
            <SkeletonElement className="w-full aspect-16/9 rounded-none" />
            <div className="flex items-center gap-2 px-3 p-1">
              <SkeletonElement className="h-4 w-20 rounded-full" />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
};

export default PictureListSkeleton;
