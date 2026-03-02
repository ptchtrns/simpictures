"use client";

import {
  createContext,
  Dispatch,
  SetStateAction,
  useEffect,
  useState,
} from "react";
import HomeTabs from "./HomeTabs";
import { Tab, Tabs } from "@/components/common/Tabs";
import axios from "axios";
import { HighlightedSlider, HighlightedSliderSkeleton } from "../highlightedSlider/HighlightedSlider";
import { WhereToFlyAirport } from "@/app/types/data/whereToFly";
import HomePageBlog from "./HomePageBlog";
import { IvaoEvent } from "@/app/types/data/ivaoEvent";
import { VatsimEvent } from "@/app/types/data/vatsimEvent";
import { PartialPost } from "@/app/types/data/blog";
import PictureList from "@/components/feature/picture/PictureList";
import HomePageVatsim from "./HomePageVatsim";
import HomePageIvao from "./HomePageIvao";
import HomePageWhere2Fly from "./HomePageWhere2Fly";
import { pgFullPicture } from "@/app/types/data/pgPicture";

export const HomeTabsContext = createContext<{
  listOption: "newest" | "highlighted";
  setListOption: Dispatch<SetStateAction<"newest" | "highlighted">>;
  triggerResetFetch: () => void;
}>({
  listOption: "newest",
  setListOption: () => {},
  triggerResetFetch: () => {},
});

const HomePage = () => {
  const [activityTab, setActivityTab] = useState<
    "blog" | "vatsim" | "ivao" | "where2fly"
  >("blog");
  const [whereToFly, setWhereToFly] = useState<WhereToFlyAirport[]>([]);

  const [ivaoEvents, setIvaoEvents] = useState<IvaoEvent[]>([]);
  const [ivaoPage, setIvaoPage] = useState(0);
  const [loading, setLoading] = useState(true);

  const [vatsimEvents, setVatsimEvents] = useState<VatsimEvent[]>([]);
  const [vatsimPage, setVatsimPage] = useState(0);

  const [posts, setPosts] = useState<PartialPost[]>([]);

  const [highlighted, setHighlighted] = useState<pgFullPicture[] | null>(null);

  useEffect(() => {
    const fetchStuff = async () => {
      try {
        const { data } = await axios.get("/api/v1/home");
        setIvaoEvents(data.ivao);
        setVatsimEvents(data.vatsim);
        setWhereToFly(data.where_to_fly);
        setPosts(data.posts);
        setHighlighted(data.highlighted);
      } catch (error) {
        console.error("Failed to fetch home page data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStuff();
  }, []);

  return (
    <div>
      <div className="w-full flex flex-col lg:flex-row lg:items-stretch lg:gap-2">
        <div className="lg:w-2/3">
          <Tabs gap={6} className="mb-2">
            <Tab active={true}>Highlighted</Tab>
          </Tabs>
          {highlighted ? <HighlightedSlider data={highlighted} /> : <HighlightedSliderSkeleton />}
        </div>
        <div className="lg:w-1/3 flex flex-col">
          <Tabs gap={6} className="mb-2">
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
            <HomePageBlog posts={posts} loading={loading} />
          )}
          {activityTab === "vatsim" && (
            <HomePageVatsim
              events={vatsimEvents}
              page={vatsimPage}
              setPage={setVatsimPage}
              loading={loading}
            />
          )}
          {activityTab === "ivao" && (
            <HomePageIvao
              events={ivaoEvents}
              page={ivaoPage}
              setPage={setIvaoPage}
              loading={loading}
            />
          )}
          {activityTab === "where2fly" && (
            <HomePageWhere2Fly
              airports={whereToFly}
            />
          )}
        </div>
      </div>
      <div className="mt-4">
      </div>
      <div className="mt-4">
        <HomeTabs />
        <PictureList filter={{ status: "published" }} originUrl="/" />
      </div>
    </div>
  );
};

export default HomePage;
