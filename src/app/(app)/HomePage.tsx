"use client";

import ListPictures from "./components/picture/ListPictures";
import {
  createContext,
  Dispatch,
  SetStateAction,
  useEffect,
  useRef,
  useState,
  Fragment,
} from "react";
import HomeTabs from "./HomeTabs";
import { Tab, Tabs } from "../components/Tabs";
import axios from "axios";
import { VatsimEvent } from "../types/data/vatsimEvent";
import { IvaoEvent } from "../types/data/ivaoEvent";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faAngleLeft, faAngleRight } from "@fortawesome/free-solid-svg-icons";
import Image from "next/image";
import Link from "next/link";
import { displayDate } from "@/lib/displayDate";
import Modal from "../components/Modal";
import HighlightedSlider from "./HighlightedSlider";
import VatsimSlider from "./VatsimSlider";
import IvaoSlider from "./IvaoSlider";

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
  const [whereToFly, setWhereToFly] = useState<any[]>([]);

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
                world. You can use this to find your next flight.
              </p>
              {whereToFly.length > 0 &&
                whereToFly.map((airport, index) => (
                  <div
                    key={"where-to-fly-" + index}
                    className="flex flex-row items-center gap-4 my-2"
                  >
                    <div className="flex flex-col gap-1">
                      <h4 className="font-bold">{airport.name}</h4>
                      <p className="text-color-secondary">{airport.weather}</p>
                    </div>
                  </div>
                ))}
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
