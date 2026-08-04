import SkeletonElement from '@/components/common/SkeletonElement';

const CommentSkeleton = () => {
  return (
    <div className="px-2 sm:px-2 py-2">
      <div className="flex flex-row">
        <div className="flex flex-row grow">
          <div className="flex flex-row items-start">
            <SkeletonElement className="w-8 h-8 rounded-full mr-2" />
            <div className="flex flex-col text-sm">
              <SkeletonElement className="h-2.5 w-16 mt-0.5 mb-1.5" />
              <SkeletonElement className="h-2.5 w-24" />
            </div>
          </div>
        </div>
      </div>
      <div className="mt-3">
        <SkeletonElement className="h-8 w-full 2xl:w-3/4" />
      </div>
    </div>
  );
};

export default CommentSkeleton;
