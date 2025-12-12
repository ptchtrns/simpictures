import { displayDate } from "@/lib/displayDate";
import Link from "next/link";
import { PartialPost } from "../types/data/blog";
import BlockElement from "../components/BlockElement";
import SkeletonElement from "../components/SkeletonElement";

const HomePageBlog = ({
  posts,
  loading,
}: {
  posts: PartialPost[];
  loading: boolean;
}) => {
  return (
    <BlockElement>
      <div className="m-4">
        <div className="flex flex-col gap-4">
          {loading
            ? Array.from({ length: 4 }).map((_, index) => (
                <div
                  className="flex flex-col items-start gap-4 text-left [&:not(:last-child)]:pb-3 [&:not(:last-child)]:border-b border-b-sp-gray-200 dark:border-b-sp-gray-600"
                  key={index}
                >
                  <SkeletonElement className="h-6 w-3/4" />
                  <SkeletonElement className="h-4 w-1/2" />
                </div>
              ))
            : posts.map((post, index) => (
                <Link
                  href={"/blog/" + post.slug}
                  key={"vatsim-event-" + index}
                  className="flex flex-col items-start gap-1 text-left [&:not(:last-child)]:pb-3 [&:not(:last-child)]:border-b border-b-sp-gray-200 dark:border-b-sp-gray-600"
                >
                  <h4 className="font-bold">{post.title}</h4>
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

export default HomePageBlog;
