import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import BlockElement from '../../common/BlockElement';
import getCountryName from '@/lib/utils/getCountryName';
import countryCodeToEmoji from '@/lib/utils/countryCodeToEmoji';
import Tooltip from '@/components/common/Tooltip';
import { ThemedLink } from '@/components/common/ThemedLink';
import {
  scoreIcons,
  scoreLabels,
  WhereToFlyAirport,
} from '@/app/types/data/whereToFly';
import SkeletonElement from '@/components/common/SkeletonElement';

export const HomePageWhere2Fly = ({ data }: { data: WhereToFlyAirport[] }) => {
  return (
    <BlockElement>
      <div className="m-4">
        <div className="w-full flex flex-row justify-between items-center my-4">
          <h4 className="font-bold">Challenging weather</h4>
          <span className="block text-right">
            Powered by{' '}
            <ThemedLink
              isExternal
              href="https://where2fly.today/"
              className="font-bold"
            >
              Where2Fly
            </ThemedLink>
          </span>
        </div>
        <div className="mt-4 flex flex-col gap-2 overflow-scroll h-96">
          {data &&
            data.map((airport, idx) => (
              <div
                key={idx}
                className="not-last:pb-3 not-last:border-b border-b-sp-gray-200 dark:border-b-sp-gray-600"
              >
                <div>
                  <Tooltip
                    content={getCountryName(airport.country)}
                    position="bottom"
                  >
                    <span className="text-xl cursor-default">
                      {countryCodeToEmoji(airport.country)}
                    </span>
                  </Tooltip>
                  <span className="font-bold ml-2">
                    {airport.name}&nbsp;&nbsp;
                  </span>
                  <span className="text-sp-gray-500 dark:text-sp-gray-400 mr-2">
                    {airport.icao}
                  </span>
                </div>
                <div className="block mt-1">
                  <div className="inline-flex gap-1">
                    {airport.scores.map((score) => {
                      return (
                        <Tooltip
                          key={airport + '-' + score}
                          content={scoreLabels[score]}
                          position="bottom"
                        >
                          <FontAwesomeIcon aria-hidden="true" icon={scoreIcons[score]} />
                        </Tooltip>
                      );
                    })}
                  </div>
                  <span className="ml-3 font-mono">
                    {airport.longestRwyFt}ft
                  </span>
                </div>
              </div>
            ))}
        </div>
      </div>
    </BlockElement>
  );
};

export const HomePageWhere2FlySkeleton = () => {
  return (
    <BlockElement>
      <div className="m-4">
        <div className="w-full flex flex-row justify-between items-center my-4">
          <h4 className="font-bold">Challenging Weather</h4>
        </div>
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
  );
};
