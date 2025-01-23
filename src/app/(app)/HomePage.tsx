"use client";

import ListPictures from "./components/picture/ListPictures";
import { createContext, Dispatch, SetStateAction, useState } from "react";
import HomeTabs from "./HomeTabs";
import ImageDisplay from "./components/picture/ImageDisplay";

export const HomeTabsContext = createContext<{
  listStyle: "list" | "masonry";
  setListStyle: Dispatch<SetStateAction<"list" | "masonry">>;
}>({
  listStyle: "masonry",
  setListStyle: () => {},
});

const HomePage = () => {
  const [listStyle, setListStyle] = useState<"list" | "masonry">("masonry");

  return (
    <div>
      <div>
        <ImageDisplay
          image={"4e424b37-4094-4383-acde-f6b0c06a3dd4"}
          alt={`test`}
          aspectRatio={"16/9"}
          previewHash={"UAJHmy_20KE100~pt7IU0001-;M{4.9F%L^+"}
          noRounded
        />
      </div>
      <HomeTabsContext.Provider value={{ listStyle, setListStyle }}>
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
