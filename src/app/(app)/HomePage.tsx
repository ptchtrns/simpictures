"use client";

import ListPictures from "./components/picture/ListPictures";
import { createContext, Dispatch, SetStateAction, useEffect, useState } from "react";
import HomeTabs from "./HomeTabs";
import ImageDisplay from "./components/picture/ImageDisplay";
import { Tab, Tabs } from "../components/Tabs";
import axios from "axios";

export const HomeTabsContext = createContext<{
  listOption: "newest" | "highlighted";
  setListOption: Dispatch<SetStateAction<"newest" | "highlighted">>;
  listStyle: "list" | "masonry";
  setListStyle: Dispatch<SetStateAction<"list" | "masonry">>;
}>({
  listStyle: "masonry",
  setListStyle: () => {},
  listOption: "newest",
  setListOption: () => {},
});

const HomePage = () => {
  const [listOption, setListOption] = useState<"newest" | "highlighted">("newest")
  const [listStyle, setListStyle] = useState<"list" | "masonry">("masonry");
  const [networkChosen, setNetworkChonsen] = useState<"vatsim" | "ivao">("vatsim")
  const [vatsimEvents, setVatsimEvents] = useState([])
  const [ivaoEvents, setIvaoEvents] = useState([])

  useEffect(() => {
    const fetchEvents = async () => {
      const newVatsimEvents = await axios.get("/api/v1/events/vatsim")
      setVatsimEvents(newVatsimEvents.data)
      const newIvaoEvents = await axios.get("/api/v1/events/ivao")
      setIvaoEvents(newIvaoEvents.data)
    }

    fetchEvents()
  }, [])

  return (
    <div>
      <div className="block-element with-border with-rounded">
        <ImageDisplay
          image={"4e424b37-4094-4383-acde-f6b0c06a3dd4"}
          alt={`test`}
          aspectRatio={"16/9"}
          previewHash={"UAJHmy_20KE100~pt7IU0001-;M{4.9F%L^+"}
        />
        <div className="p-4">
          <p>Some description</p>
        </div>
      </div>
      <h2>Airports</h2>
      <Tabs gap={6}>
        <Tab>Worst weather</Tab>
        <Tab>VATSIM</Tab>
        <Tab>IVAO</Tab>
        <Tab>Infinite Flight</Tab>
      </Tabs>
      <div className="block-element with-border with-rounded p-4">
        
      </div>
      <Tabs gap={6}>
        <Tab active={networkChosen === "vatsim"} onClick={() => setNetworkChonsen("vatsim")}>VATSIM</Tab>
        <Tab active={networkChosen === "ivao"} onClick={() => setNetworkChonsen("ivao")}>IVAO</Tab>
      </Tabs>
      <div className="block-element with-border with-rounded p-4">
        {networkChosen === "vatsim" && vatsimEvents.map((networkEvent: any, index: number) => (
          <div key={"vatsim-event-"+index}>
            {networkEvent.link}
          </div>
        ))}
        {networkChosen === "ivao" && ivaoEvents.map((networkEvent: any, index: number) => (
          <div key={"ivao-event-"+index}>
            {networkEvent.infoUrl}
          </div>
        ))}
      </div>
      <HomeTabsContext.Provider value={{ listOption, setListOption, listStyle, setListStyle }}>
        <HomeTabs />
        <ListPictures
          filter={JSON.stringify({ is_published: true })}
          listStyle={listStyle}
          setListStyle={setListStyle}
        />
      </HomeTabsContext.Provider>
    </div>
  );
};

export default HomePage;
