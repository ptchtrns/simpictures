import { displayDate } from "@/lib/utils/displayDate";
import Link from "next/link";
import { PartialPost } from "../../../app/types/data/blog";
import BlockElement from "../../common/BlockElement";
import SkeletonElement from "../../common/SkeletonElement";

export const HomePageBlog = ({
  data,
}: {
  data: PartialPost[];
}) => {
  return (
    <BlockElement>
      <div className="m-4">
        <h4 className="font-bold my-4">Blog posts</h4>
        <div className="flex flex-col gap-4 overflow-scroll h-116">
          {data.map((post, index) => (
            <Link
              href={"/blog/" + post.slug}
              key={"vatsim-event-" + index}
              className="flex flex-col items-start gap-1 text-left not-last:pb-3 not-last:border-b border-b-sp-gray-200 dark:border-b-sp-gray-600"
            >
              <h5 className="font-bold">{post.title}</h5>
              <p className="text-sp-gray-500 dark:text-sp-gray-400">
                {displayDate(new Date(post.created_at), false)}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </BlockElement>
  );
};

export const HomePageBlogSkeleton = () => {
  return (
    <BlockElement>
      <div className="m-4">
        <h4 className="font-bold my-4">Blog posts</h4>
        <div className="flex flex-col gap-4 overflow-scroll h-116">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              className="flex flex-col items-start gap-4 text-left not-last:pb-3 not-last:border-b border-b-sp-gray-200 dark:border-b-sp-gray-600"
              key={index}
            >
              <SkeletonElement className="h-5 w-3/4" />
              <SkeletonElement className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    </BlockElement>
  )
};
