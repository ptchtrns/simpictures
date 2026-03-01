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
import HighlightedSlider from "../highlightedSlider/HighlightedSlider";
import { WhereToFlyAirport } from "@/app/types/data/whereToFly";
import HomePageBlog from "./HomePageBlog";
import { IvaoEvent } from "@/app/types/data/ivaoEvent";
import { VatsimEvent } from "@/app/types/data/vatsimEvent";
import { PartialPost } from "@/app/types/data/blog";
import PictureList from "@/components/feature/picture/PictureList";
import HomePageVatsim from "./HomePageVatsim";
import HomePageIvao from "./HomePageIvao";
import HomePageWhere2Fly from "./HomePageWhere2Fly";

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

    fetchStuff();
  }, []);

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
            <HomePageBlog posts={posts} loading={blogLoading} />
          )}
          {activityTab === "vatsim" && (
            <HomePageVatsim
              events={vatsimEvents}
              page={vatsimPage}
              setPage={setVatsimPage}
              loading={vatsimLoading}
              setLoading={setVatsimLoading}
            />
          )}
          {activityTab === "ivao" && (
            <HomePageIvao
              events={ivaoEvents}
              page={ivaoPage}
              setPage={setIvaoPage}
              loading={ivaoLoading}
              setLoading={setIvaoLoading}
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
