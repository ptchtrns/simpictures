"use client"

import ListPictures from "./components/picture/ListPictures";
import { Tab, TabFiller, Tabs } from "../components/Tabs";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGrip, faGripLines } from "@fortawesome/free-solid-svg-icons";
import { useState } from "react";

const HomePage = () => {
  const [listStyle, setListStyle] = useState<"list" | "masonry">("masonry")

  return(
    <div>
      <Tabs className="mb-4 sticky top-0 dark:bg-bw0 bg-bw6 z-10" gap={3}>
        <Tab active={true}>Newest</Tab>
        <TabFiller />
        <Tab onClick={() => setListStyle("list")} active={listStyle === "list"}><FontAwesomeIcon icon={faGripLines} /></Tab>
        <Tab onClick={() => setListStyle("masonry")} active={listStyle === "masonry"}><FontAwesomeIcon icon={faGrip} /></Tab>
      </Tabs>
      <ListPictures filter={JSON.stringify({ is_published: true })} listStyle={listStyle} setListStyle={setListStyle} />
    </div>
  )
}

export default HomePage