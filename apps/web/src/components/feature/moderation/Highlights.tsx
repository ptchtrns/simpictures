import BlockElement from '@/components/common/BlockElement';
import PictureList from '../picture/PictureList';

const Highlights = ({ totalModerators }: { totalModerators: number }) => {
  return (
    <div className="flex flex-col gap-4">
      <BlockElement className="flex flex-col gap-4 p-4">
        <h1 className="text-xl font-bold">Highlights</h1>
        <p>
          You can vote on suggested highlights here. A highlight can be
          suggested from picture&apos;s dropdown menu.
        </p>
        <p>
          For a highlight to be accepted,{' '}
          <b>more than 50% of the current team should vote in favour </b>of a
          highlight. If that percentage doesn&apos;t get satisfied with in a
          week, the highlight gets rejected automatically. Administrator of the
          website takes a final decision on highlights and can decline
          highlights ignoring the poll results.
        </p>
        <p>
          You can discuss the highlight on Discord server, each suggested
          highlight has a link to a thread on Discord.
        </p>
      </BlockElement>
      <PictureList
        originUrl="/moderation/highlights"
        filter={{ status: 'submitted_highlight' }}
        overrrideListStyle="highlightVote"
        totalModerators={totalModerators}
        disableNavigationInModal
      />
    </div>
  );
};

export default Highlights;
