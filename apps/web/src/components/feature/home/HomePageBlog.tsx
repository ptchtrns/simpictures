import { displayDate } from '@/lib/utils/displayDate';
import Link from 'next/link';
import { PartialPost } from '../../../app/types/data/blog';
import BlockElement from '../../common/BlockElement';
import SkeletonElement from '../../common/SkeletonElement';
import { ThemedLink } from '@/components/common/ThemedLink';

export const HomePageBlog = ({ data }: { data: PartialPost[] }) => {
  return (
    <BlockElement>
      <div className="m-4 flex flex-col gap-4">
        <h2 className="font-bold text-lg">Blog posts</h2>
        <div className="flex flex-col gap-4 md:overflow-y-scroll md:h-116 [&>*:nth-child(n+5)]:hidden md:[&>*:nth-child(n+5)]:flex">
          {data.map((post, index) => (
            <Link
              href={'/blog/' + post.slug}
              key={'vatsim-event-' + index}
              className="flex flex-col items-start gap-1 text-left not-last:pb-3 not-last:border-b border-b-sp-gray-200 dark:border-b-sp-gray-600"
            >
              <h3 className="font-bold text-base">{post.title}</h3>
              <p className="text-sp-gray-500 dark:text-sp-gray-400">
                {displayDate(new Date(post.created_at), false)}
              </p>
            </Link>
          ))}
        </div>
        <ThemedLink
          href="/blog"
          className="font-bold"
          ariaLabel="Read more blog posts"
        >
          Read more
        </ThemedLink>
      </div>
    </BlockElement>
  );
};

export const HomePageBlogSkeleton = () => {
  return (
    <BlockElement>
      <div className="m-4">
        <h2 className="font-bold text-lg my-4">Blog posts</h2>
        <div className="flex flex-col gap-4 overflow-y-scroll h-116">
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
  );
};
