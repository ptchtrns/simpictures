"use client";

import ListPictures from "./components/picture/ListPictures";
import { createContext, Dispatch, SetStateAction, useState } from "react";
import HomeTabs from "./HomeTabs";
import ImageDisplay from "./components/picture/ImageDisplay";
import { Tab, Tabs } from "../components/Tabs";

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

  return (
    <div>
      <h2>Highlighted</h2>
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
      <h2>Events</h2>
      <Tabs gap={6}>
        <Tab>All</Tab>
        <Tab>VATSIM</Tab>
        <Tab>IVAO</Tab>
        <Tab>Infinite Flight</Tab>
      </Tabs>
      <div className="block-element with-border with-rounded p-4">
        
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
