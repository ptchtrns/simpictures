import SkeletonElement from '@/components/common/SkeletonElement';

const PictureListSkeleton = () => {
  return (
    <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 list-none">
      {Array.from({ length: 18 }).map((_, index) => (
        <li key={index} className="list-none">
          <SkeletonElement className="w-full aspect-16/9 rounded-[11px]" />
        </li>
      ))}
    </ul>
  );
};

export default PictureListSkeleton;
