import BlockElement from '@/components/common/BlockElement';
import SkeletonElement from '@/components/common/SkeletonElement';

export const MemberSkeleton = () => {
  return (
    <BlockElement>
      <div className="relative">
        <div
          className={`w-full aspect-[2.5/1] bg-cover bg-center relative rounded-[11px] overflow-hidden bg-sp-gray-300 dark:bg-sp-gray-500`}
        >
          <div
            className={`absolute inset-0 bg-linear-to-t z-2 from-black/20 via-transparent`}
          ></div>
        </div>
        <div className="absolute -bottom-12.5 flex items-center text-white w-full px-8 z-5">
          <div className="size-31.25 lg:size-50 relative inline-block align-top mx-auto lg:ml-0 lg:mr-6">
            <SkeletonElement className="border-8 border-sp-gray-100 dark:border-sp-gray-700 rounded-full w-full h-full" />
          </div>
          <div className="lg:flex hidden flex-col gap-1">
            <div className="h-7 w-48 bg-sp-gray-100 dark:bg-sp-gray-500 rounded-full"></div>
            <div className="h-4 w-96 bg-sp-gray-100 dark:bg-sp-gray-500 rounded-full"></div>
          </div>
        </div>
      </div>
      <div className="md:mt-0 px-6 sm:px-12 pb-4 xl:pr-[15%]">
        <div className="flex flex-col gap-2 items-center lg:hidden pb-3 mt-20">
          <SkeletonElement className="h-7 w-40" />
          <SkeletonElement className="h-4 w-80" />
        </div>
        <div className="md:mt-20">
          <div className="flex flex-col gap-2">
            <SkeletonElement className="h-4 w-12" />
            <SkeletonElement className="h-4 w-72" />
            <SkeletonElement className="h-4 w-64" />
          </div>
          <div className="flex flex-col gap-2 mt-6">
            <SkeletonElement className="h-4 w-12" />
            <SkeletonElement className="h-4 w-72" />
          </div>
        </div>
      </div>
    </BlockElement>
  );
};
