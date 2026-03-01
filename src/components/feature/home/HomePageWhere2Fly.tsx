import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import BlockElement from "../../common/BlockElement";
import getCountryName from "@/lib/utils/getCountryName";
import countryCodeToEmoji from "@/lib/utils/countryCodeToEmoji";
import Tooltip from "@/components/common/Tooltip";
import { ThemedLink } from "@/components/common/ThemedLink";
import { LoadingAnimationCircle } from "@/components/common/LoadingAnimation";
import { scoreIcons, scoreLabels, WhereToFlyAirport } from "../../../app/types/data/whereToFly";

const HomePageWhere2Fly = ({
  airports,
}: {
  airports: WhereToFlyAirport[];
}) => {
  return (
    <BlockElement>
      <div className="m-4">
        <div className="w-full flex flex-row justify-between items-center my-4">
          <h4 className="font-bold">Challenging weather</h4>
          <span className="block text-right">
            Powered by{" "}
            <ThemedLink
              isExternal
              href="https://where2fly.today/"
              className="font-bold"
            >
              Where2Fly
            </ThemedLink>
          </span>
        </div>
        <div className="overflow-auto mt-4 flex flex-col gap-2">
          {!airports && <LoadingAnimationCircle size="sm" className="my-2" />}
          {airports &&
            airports.map((airport, idx) => (
              <BlockElement
                key={idx}
                className="py-2 px-3"
                bgVariant="alternative"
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
                          key={airport + "-" + score}
                          content={scoreLabels[score]}
                          position="bottom"
                        >
                          <FontAwesomeIcon icon={scoreIcons[score]} />
                        </Tooltip>
                      );
                    })}
                  </div>
                  <span className="ml-3 font-mono">
                    {airport.longestRwyFt}ft
                  </span>
                </div>
              </BlockElement>
            ))}
        </div>
      </div>
    </BlockElement>
  );
};

export default HomePageWhere2Fly;
