'use client';
import { faAngleDown } from '@fortawesome/free-solid-svg-icons';
import { Button } from '@/components/common/Button';
import CommentSkeleton from './CommentSkeleton';
import CommentDisplay from './Comment';
import { pgComment } from '@/app/types/data/pgComment';
import { useInfiniteQuery } from '@tanstack/react-query';
import { cn } from '@/lib/utils/cn';

const fetchComments = async ({
  pageParam,
  pictureId,
  commentId,
}: {
  pageParam?: number;
  pictureId?: number;
  commentId?: number;
}) => {
  const params = new URLSearchParams();
  if (pictureId !== undefined) params.set('picture_id', String(pictureId));
  if (commentId !== undefined) params.set('comment_id', String(commentId));
  if (pageParam !== undefined) params.set('cursor', String(pageParam));
  return fetch(`/api/v1/comments?${params}`).then((r) => r.json());
};

export default function CommentList({
  pictureId,
  commentId,
  commentsNumber,
  isVisible,
  className,
}: {
  pictureId: number;
  commentId?: number;
  commentsNumber: number;
  isVisible: boolean;
  className?: string;
}) {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useInfiniteQuery({
      queryKey: ['comments', pictureId, commentId],
      queryFn: ({ pageParam }) =>
        fetchComments({ pageParam, pictureId, commentId }),
      getNextPageParam: (lastPage) =>
        lastPage.more ? lastPage.cursor : undefined,
      initialPageParam: undefined,
      enabled: isVisible,
    });

  const allComments = data?.pages.flatMap((page) => page.data) || [];

  return (
    <ul className={cn('flex flex-col gap-4 list-none', className)}>
      {allComments.map((dataPiece: pgComment, index) => (
        <li key={dataPiece.id + '-' + index} className="list-none">
          <CommentDisplay comment={dataPiece} />
          {!dataPiece.is_reply && (
            <div className="flex gap-2">
              <div className="w-0.5 bg-sp-gray-200 dark:bg-sp-gray-500 rounded-full ml-2 shrink-0"></div>
              <CommentList
                pictureId={pictureId}
                commentId={dataPiece.id}
                isVisible={isVisible}
                commentsNumber={dataPiece.reply_count}
                className="grow"
              />
            </div>
          )}
        </li>
      ))}

      {isLoading && commentsNumber != 0 && (
        <>
          <CommentSkeleton />
          {commentsNumber !== 1 && <CommentSkeleton />}
        </>
      )}

      {hasNextPage && (
        <Button
          icon={faAngleDown}
          text={isFetchingNextPage ? 'Loading...' : 'More'}
          variant="blue"
          size="small"
          className="w-fit"
          onClick={() => fetchNextPage()}
          disabled={isFetchingNextPage}
        />
      )}
    </ul>
  );
}
