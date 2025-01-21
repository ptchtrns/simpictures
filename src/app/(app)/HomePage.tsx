"use client"

import ListPictures from "./components/picture/ListPictures";
import { createContext, Dispatch, SetStateAction, useState } from "react";
import HomeTabs from "./HomeTabs";

export const HomeTabsContext = createContext<{
  listStyle: "list" | "masonry";
  setListStyle: Dispatch<SetStateAction<"list" | "masonry">>;
}>({
  listStyle: "masonry",
  setListStyle: () => {},
});

const HomePage = () => {
  const [listStyle, setListStyle] = useState<"list" | "masonry">("masonry")

  return(
    <div>
      <HomeTabsContext.Provider value={{listStyle,setListStyle}}>
        <HomeTabs />
        <ListPictures filter={JSON.stringify({ is_published: true })} listStyle={listStyle} setListStyle={setListStyle} />
      </HomeTabsContext.Provider>
    </div>
  )
}

export default HomePage