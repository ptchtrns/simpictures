"use client";

import ListPictures from "@/components/feature/picture/ListPictures";
import {
  createContext,
  Dispatch,
  SetStateAction,
  useEffect,
  useRef,
  useState,
} from "react";
import HomeTabs from "./HomeTabs";
import { Tab, Tabs } from "../../../components/common/Tabs";
import axios from "axios";
import HighlightedSlider from "../../../components/feature/highlightedSlider/HighlightedSlider";
import VatsimSlider from "../../../components/feature/eventSliders/VatsimSlider";
import IvaoSlider from "../../../components/feature/eventSliders/IvaoSlider";
import {
  WhereToFlyAirport,
} from "../../types/data/whereToFly";
import HomePageBlog from "../../../components/feature/homePageBlog/HomePageBlog";
import { IvaoEvent } from "../../types/data/ivaoEvent";
import { VatsimEvent } from "../../types/data/vatsimEvent";
import { PartialPost } from "../../types/data/blog";
import Where2FlySlider from "../../../components/feature/eventSliders/Where2FlySlider";
import PictureList from "@/components/feature/pictureRefactored/PictureList";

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
        const response = await axios.get("/api/v1/blog");
        setPosts(response.data.slice(0, 4));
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
          <Where2FlySlider
            airports={whereToFly}
          />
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
{/*           <ListPictures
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
          /> */}
          <PictureList />
        </HomeTabsContext.Provider>
      </div>
    </div>
  );
};

export default HomePage;
