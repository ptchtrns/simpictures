import Modal from '@/components/common/Modal';
import { generatePfpWithPreview } from '@/lib/utils/generatePfpWithPreview';
import Image from 'next/image';
import Link from 'next/link';
import { Dispatch, SetStateAction } from 'react';
import { LikedUser } from './useCommentLikes';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';

const CommentLikesModal = ({
  isOpen,
  setIsOpen,
  isLoading,
  likedUsers,
  error,
}: {
  isOpen: boolean;
  setIsOpen: Dispatch<SetStateAction<boolean>>;
  isLoading: boolean;
  likedUsers: LikedUser[] | null;
  error: Error | null;
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      isNarrow
      withCloseButton
      label="Likes"
    >
      <h3>Likes</h3>
      <div className="flex flex-col gap-4 mt-6">
        {!isLoading && !error && likedUsers ? (
          likedUsers.length > 0 ? (
            likedUsers.map((user) => (
              <Link
                href={`/member/${user.username}`}
                className="flex gap-4 items-center"
                key={'comment-like-' + user.id}
              >
                <div className="relative size-10 rounded-full">
                  <Image
                    {...generatePfpWithPreview(
                      user.pfp,
                      user.pfp_preview_hash,
                      user.pfp_storage_version,
                      'small',
                    )}
                    fill
                    alt={user.username + ' profile picture'}
                    quality={100}
                    className="rounded-full"
                  />
                </div>
                <span>{user.username}</span>
              </Link>
            ))
          ) : (
            <p>No likes yet</p>
          )
        ) : (
          <LoadingAnimationCircle />
        )}
      </div>
    </Modal>
  );
};

export default CommentLikesModal;
