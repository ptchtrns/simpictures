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
import HomePageBlog from "./HomePageBlog";
import { IvaoEvent } from "../types/data/ivaoEvent";
import { VatsimEvent } from "../types/data/vatsimEvent";
import { PartialPost } from "../types/data/blog";
import { StyledLink } from "../components/styledComponents/StyledLink";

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
    "vatsim" | "ivao" | "where2fly"
  >("vatsim");
  const [whereToFly, setWhereToFly] = useState<WhereToFlyAirport[]>([]);

  const [ivaoEvents, setIvaoEvents] = useState<IvaoEvent[]>([]);
  const [ivaoPage, setIvaoPage] = useState(0);
  const [ivaoLoading, setIvaoLoading] = useState(true);

  const [vatsimEvents, setVatsimEvents] = useState<VatsimEvent[]>([]);
  const [vatsimPage, setVatsimPage] = useState(0);
  const [vatsimLoading, setVatsimLoading] = useState(true);

  const [posts, setPosts] = useState<PartialPost[]>([]);
  const [blogLoading, setBlogLoading] = useState(true);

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
        const response = await fetch("/api/v1/blog");
        const data = await response.json();
        setPosts(data.slice(0, 4));
      } catch (error) {
        console.error("Failed to fetch Blog:", error);
      } finally {
        setBlogLoading(false);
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
      <div className="w-full flex flex-col lg:flex-row lg:gap-2">
        <div className="lg:w-2/3">
          <Tabs gap={6} className="mb-2">
            <Tab active={true}>Highlighted</Tab>
          </Tabs>
          <HighlightedSlider />
        </div>
        <div className="lg:w-1/3">
          <Tabs gap={6} className="mb-2">
            <Tab active={true}>Blog</Tab>
          </Tabs>
          <HomePageBlog posts={posts} loading={blogLoading} />
        </div>
      </div>
      <div className="mt-4">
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
        {activityTab === "vatsim" && <VatsimSlider events={vatsimEvents} page={vatsimPage} setPage={setVatsimPage} loading={vatsimLoading} setLoading={setVatsimLoading} />}
        {activityTab === "ivao" && <IvaoSlider events={ivaoEvents} page={ivaoPage} setPage={setIvaoPage} loading={ivaoLoading} setLoading={setIvaoLoading} />}
        {activityTab === "where2fly" && (
          <div className="block-element with-border with-rounded">
            <div className="m-4">
              <div className="w-full flex flex-row justify-between items-center my-4">
                  <h4 className="font-bold">Challenging weather</h4>
                  <span className="block text-right">Powered by <StyledLink isExternal href="https://where2fly.today/" className="font-bold">Where2Fly</StyledLink></span>
              </div>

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
