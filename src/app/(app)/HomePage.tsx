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
import {
  scoreIcons,
  scoreLabels,
  WhereToFlyAirport,
} from "../types/data/whereToFly";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import HomePageBlog from "./HomePageBlog";
import { IvaoEvent } from "../types/data/ivaoEvent";
import { VatsimEvent } from "../types/data/vatsimEvent";
import { PartialPost } from "../types/data/blog";
import { ThemedLink } from "../components/ThemedLink";
import { SmallLoadingAnimationCircle } from "../components/LoadingAnimation";
import countryCodeToEmoji from "@/lib/countryCodeToEmoji";
import Tooltip from "../components/Tooltip";
import getCountryName from "@/lib/getCountryName";
import BlockElement from "../components/BlockElement";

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
  const firstRender = useRef(true);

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

    const defaultPictureListOptions = () => {
      const pictureListStyle = localStorage.getItem("pictureListStyle");
      if (!pictureListStyle) {
        localStorage.setItem("pictureListStyle", "masonry");
      } else if (pictureListStyle === "masonry") setListStyle("masonry");
      else if (pictureListStyle === "list") {
        setListStyle("list");
      }
    };

    fetchStuff();
    defaultPictureListOptions();
  }, []);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false; // skip the first run
      return;
    }

    if (listStyle === "masonry")
      localStorage.setItem("pictureListStyle", "masonry");
    else if (listStyle === "list")
      localStorage.setItem("pictureListStyle", "list");
  }, [listStyle]);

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
                {!whereToFly && (
                  <div className="my-2">
                    <SmallLoadingAnimationCircle />
                  </div>
                )}
                {whereToFly &&
                  whereToFly.map((airport, idx) => (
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
            initialPage="/"
            filter={JSON.stringify({ is_published: true })}
            listStyle={listStyle}
            setListStyle={setListStyle}
            highlighted={listOption === "highlighted"}
            onResetFetch={handleResetFetch}
            initialMetadata={{
              title: "Home - SimPictures",
              description:
                "The perfect place for your screenshots. Find all the beauties of virtual aviation. Share flight simulator screenshots with your friends.",
            }}
            initialViewport={{
              themeColor: "#1DA4DE",
            }}
          />
        </HomeTabsContext.Provider>
      </div>
    </div>
  );
};

export default HomePage;
