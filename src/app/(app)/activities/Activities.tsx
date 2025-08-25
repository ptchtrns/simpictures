"use client";

import { Tab, Tabs } from "@/app/components/Tabs";
import axios from "axios";
import { useEffect, useState } from "react";
import VatsimSlider from "./VatsimSlider";
import IvaoSlider from "./IvaoSlider";
import { StyledLink } from "@/app/components/styledComponents/StyledLink";
import { SmallLoadingAnimationCircle } from "@/app/components/LoadingAnimation";
import Tooltip from "@/app/components/Tooltip";
import getCountryName from "@/lib/getCountryName";
import countryCodeToEmoji from "@/lib/countryCodeToEmoji";
import {
  scoreIcons,
  scoreLabels,
  WhereToFlyAirport,
} from "@/app/types/data/whereToFly";
import { IvaoEvent } from "@/app/types/data/ivaoEvent";
import { VatsimEvent } from "@/app/types/data/vatsimEvent";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

const Activities = () => {
  const [activityTab, setActivityTab] = useState<
    "vatsim" | "ivao" | "where2fly"
  >("vatsim");
  const [whereToFly, setWhereToFly] = useState<WhereToFlyAirport[]>([]);

  const [ivaoEvents, setIvaoEvents] = useState<IvaoEvent[]>([]);
  const [ivaoPage, setIvaoPage] = useState(0);
  const [ivaoLoading, setIvaoLoading] = useState(true);

  const [vatsimEvents, setVatsimEvents] = useState<VatsimEvent[]>([]);
  const [vatsimPage, setVatsimPage] = useState(0);
  const [vatsimLoading, setVatsimLoading] = useState(true);

  useEffect(() => {
    const fetchStuff = async () => {
      try {
        const response = await axios.get("/api/v1/integrations/events/ivao");
        setIvaoEvents(response.data);
      } catch (error) {
        console.error("Failed to fetch IVAO events:", error);
      } finally {
        setIvaoLoading(false);
      }
      try {
        const response = await axios.get("/api/v1/integrations/events/vatsim");
        setVatsimEvents(response.data);
      } catch (error) {
        console.error("Failed to fetch VATSIM events:", error);
      } finally {
        setVatsimLoading(false);
      }
      try {
        const newWhereToFly = await axios.get("/api/v1/integrations/where2fly");
        setWhereToFly(newWhereToFly.data.data);
      } catch (error) {
        console.error("Failed to fetch Where2fly:", error);
      }
    };

    fetchStuff();
  }, []);

  return (
    <div>
      <Tabs gap={6} className="mb-2">
        <Tab
          active={activityTab === "vatsim"}
          onClick={() => setActivityTab("vatsim")}
        >
          VATSIM
        </Tab>
        <Tab
          active={activityTab === "ivao"}
          onClick={() => setActivityTab("ivao")}
        >
          IVAO
        </Tab>
        <Tab
          active={activityTab === "where2fly"}
          onClick={() => setActivityTab("where2fly")}
        >
          Where2Fly
        </Tab>
      </Tabs>
      {activityTab === "vatsim" && (
        <VatsimSlider
          events={vatsimEvents}
          page={vatsimPage}
          setPage={setVatsimPage}
          loading={vatsimLoading}
          setLoading={setVatsimLoading}
        />
      )}
      {activityTab === "ivao" && (
        <IvaoSlider
          events={ivaoEvents}
          page={ivaoPage}
          setPage={setIvaoPage}
          loading={ivaoLoading}
          setLoading={setIvaoLoading}
        />
      )}
      {activityTab === "where2fly" && (
        <div className="block-element with-border with-rounded">
          <div className="m-4">
            <div className="w-full flex flex-row justify-between items-center my-4">
              <h4 className="font-bold">Challenging weather</h4>
              <span className="block text-right">
                Powered by{" "}
                <StyledLink
                  isExternal
                  href="https://where2fly.today/"
                  className="font-bold"
                >
                  Where2Fly
                </StyledLink>
              </span>
            </div>
            <div className="overflow-auto mt-4 flex flex-col gap-2">
              {!whereToFly && (
                <div className="my-2">
                  <SmallLoadingAnimationCircle />
                </div>
              )}
              {whereToFly &&
                whereToFly.map((airport, idx) => (
                  <div
                    key={idx}
                    className="with-border with-rounded py-2 px-3 bg-bw6 dark:bg-bw0half"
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
                      <span className="text-color-secondary mr-2">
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
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Activities;
