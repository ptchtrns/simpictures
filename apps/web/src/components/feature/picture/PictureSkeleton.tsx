import SkeletonElement from '@/components/common/SkeletonElement';
const PictureSkeleton = () => {
  return (
    <>
      <SkeletonElement className="w-full aspect-video rounded-[11px]" />
      <div>
        <div className="px-6 py-4 grid lg:grid-cols-2 2xl:grid-cols-3 gap-4">
          <SkeletonElement className="h-24 w-full" />
          <SkeletonElement className="h-24 w-full" />
          <SkeletonElement className="h-24 w-full" />
        </div>
      </div>
    </>
  );
};

export default PictureSkeleton;
