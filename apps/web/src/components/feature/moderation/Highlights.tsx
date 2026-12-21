import BlockElement from '@/components/common/BlockElement';
import PictureList from '../picture/PictureList';

const Highlights = () => {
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
          <b>more than 50% of the current team should vote</b>, either for or
          against. If that percentage doesn&apos;t get satisfied within a week,
          the highlight gets rejected automatically. Once enough votes are in,
          administrator of the website takes a final decision based on the poll,
          and can decline highlights at any time.
        </p>
        <p>
          You can discuss the highlight on Discord server, each suggested
          highlight has a link to a thread on Discord.
        </p>
      </BlockElement>
      <PictureList
        filter={{ status: 'submitted_highlight' }}
        overrideListStyle="highlightVote"
        disableNavigationInModal
      />
    </div>
  );
};

export default Highlights;
