import { UserCard } from '@/components/feature/search/UserCard';
import { FIND_LIMIT } from '@/lib/utils/findParams';
import { searchMembers } from '@/services/members.service';
import FindResults from './FindResults';

const FindMembers = ({ q }: { q: string }) => (
  <FindResults
    searchKey={q}
    noun="members"
    layout="members"
    load={() => searchMembers(q, FIND_LIMIT)}
    entryKey={(user) => user.username}
  >
    {(user) => (
      <UserCard
        username={user.username}
        pfp={user.pfp}
        previewHash={user.pfpPreviewHash}
        storageVersion={user.pfpStorageVersion as 1 | 2}
        shortBio={user.quickBio}
        joined={user.createdAt}
        roles={user.roles}
      />
    )}
  </FindResults>
);

export default FindMembers;
