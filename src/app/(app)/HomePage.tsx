"use client";

import ListPictures from "./components/picture/ListPictures";
import {
  createContext,
  Dispatch,
  SetStateAction,
  useEffect,
  useRef,
  useState,
} from "react";
import HomeTabs from "./HomeTabs";
import { Tab, Tabs } from "../components/Tabs";
import axios from "axios";
import HighlightedSlider from "./HighlightedSlider";
import VatsimSlider from "./VatsimSlider";
import IvaoSlider from "./IvaoSlider";
import { scoreIcons, WhereToFlyAirport } from "../types/data/whereToFly";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

export const HomeTabsContext = createContext<{
  listOption: "newest" | "highlighted";
  setListOption: Dispatch<SetStateAction<"newest" | "highlighted">>;
  listStyle: "list" | "masonry";
  setListStyle: Dispatch<SetStateAction<"list" | "masonry">>;
  triggerResetFetch: () => void;
}>({
  listStyle: "masonry",
  setListStyle: () => {},
  listOption: "newest",
  setListOption: () => {},
  triggerResetFetch: () => {},
});

const HomePage = () => {
  const [listOption, setListOption] = useState<"newest" | "highlighted">(
    "newest",
  );
  const [listStyle, setListStyle] = useState<"list" | "masonry">("masonry");
  const [activityTab, setActivityTab] = useState<
    "blog" | "vatsim" | "ivao" | "where2fly"
  >("blog");
  const [whereToFly, setWhereToFly] = useState<WhereToFlyAirport[]>([]);

  useEffect(() => {
    const fetchStuff = async () => {
      const newWhereToFly = await axios.get("/api/v1/integrations/where2fly");
      setWhereToFly(newWhereToFly.data.data);
    };

    fetchStuff();
  }, []);

  const resetFetchRef = useRef<() => void>(() => {});

  const handleResetFetch = (resetFetch: () => void) => {
    resetFetchRef.current = resetFetch;
  };

  const triggerResetFetch = () => {
    if (resetFetchRef.current) {
      resetFetchRef.current();
    }
  };

  return (
    <div>
      <Tabs gap={6} className="mb-4">
        <Tab active={true}>Highlighted</Tab>
      </Tabs>
      <HighlightedSlider />
      <div className="mt-4">
        <Tabs gap={6} className="mb-4 pt-2">
          <Tab
            active={activityTab === "blog"}
            onClick={() => setActivityTab("blog")}
          >
            Blog
          </Tab>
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
        {activityTab === "blog" && (
          <div className="block-element with-border with-rounded">
            <div className="m-4">
              <h4 className="font-bold">Blog</h4>
              <p className="text-color-secondary">
                There will be a list of blog posts here.
              </p>
            </div>
          </div>
        )}
        {activityTab === "vatsim" && <VatsimSlider />}
        {activityTab === "ivao" && <IvaoSlider />}
        {activityTab === "where2fly" && (
          <div className="block-element with-border with-rounded">
            <div className="m-4">
              <h4 className="font-bold">Challenging weather</h4>
              <p className="text-color-secondary">
                This is a list of the most challenging weather conditions in the
                world. You can use this to find your next flight. Powered by
                Where2Fly.
              </p>

              <div className="overflow-auto mt-4">
                <table className="min-w-full divide-y divide-bw5 dark:divide-bw2">
                  <thead className="">
                    <tr>
                      <th className="px-2 py-1 text-left text-xs text-color-secondary">
                        Airport
                      </th>
                      <th className="px-2 py-1 text-left text-xs text-color-secondary">
                        Continent
                      </th>
                      <th className="px-2 py-1 text-left text-xs text-color-secondary">
                        Country
                      </th>
                      <th className="px-2 py-1 text-left text-xs text-color-secondary">
                        Region
                      </th>
                      <th className="px-2 py-1 text-right text-xs text-color-secondary">
                        Longest RWY (ft)
                      </th>
                      <th className="px-2 py-1 text-left text-xs text-color-secondary">
                        Scores
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-bw5 dark:divide-bw2">
                    {whereToFly.map((airport, idx) => (
                      <tr key={idx}>
                        <td className="px-2 py-1 whitespace-nowrap">
                          {airport.name}
                          <span className="text-color-secondary block">
                            {airport.icao}
                          </span>
                        </td>
                        <td className="px-2 py-1 whitespace-nowrap">
                          {airport.contient}
                        </td>
                        <td className="px-2 py-1 whitespace-nowrap">
                          {airport.country}
                        </td>
                        <td className="px-2 py-1 whitespace-nowrap">
                          {airport.region}
                        </td>
                        <td className="px-2 py-1 whitespace-nowrap text-right">
                          {airport.longestRwyFt}
                        </td>
                        <td className="px-2 py-1 whitespace-nowrap">
                          <ul className="list-disc list-inside">
                            {airport.scores.map((score) => (
                              <FontAwesomeIcon
                                icon={scoreIcons[score]}
                                key={score}
                              />
                            ))}
                          </ul>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="mt-4">
        <HomeTabsContext.Provider
          value={{
            listOption,
            setListOption,
            listStyle,
            setListStyle,
            triggerResetFetch,
          }}
        >
          <HomeTabs />
          <ListPictures
            filter={JSON.stringify({ is_published: true })}
            listStyle={listStyle}
            setListStyle={setListStyle}
            highlighted={listOption === "highlighted"}
            onResetFetch={handleResetFetch}
          />
        </HomeTabsContext.Provider>
      </div>
    </div>
  );
};

export default HomePage;
