import { useContext } from "react";
import { Tab, TabFiller, Tabs } from "../components/Tabs";
import { HomeTabsContext } from "./HomePage";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGrip, faGripLines } from "@fortawesome/free-solid-svg-icons";
import { useAppState } from "@/store/headerState";

const HomeTabs = () => {
  const {
    listOption,
    setListOption,
    listStyle,
    setListStyle,
    triggerResetFetch,
  } = useContext(HomeTabsContext);
  const headerPosition = useAppState((state) => state.value);
  return (
    <div
      style={{
        position: "sticky",
        top: headerPosition + "px",
        left: "0",
        right: "0",
      }}
      className="backdrop-blur-3xl bg-bw6 dark:bg-bw0 z-[5]"
    >
      <Tabs className={`mb-4 pt-2`} gap={6}>
        <Tab
          active={listOption === "newest"}
          onClick={() => {
            setListOption("newest");
            triggerResetFetch();
          }}
        >
          Newest
        </Tab>
        <Tab
          active={listOption === "highlighted"}
          onClick={() => {
            setListOption("highlighted");
            triggerResetFetch();
          }}
        >
          Highlighted
        </Tab>
        <TabFiller />
        <Tab onClick={() => setListStyle("list")} active={listStyle === "list"}>
          <FontAwesomeIcon icon={faGripLines} />
        </Tab>
        <Tab
          onClick={() => setListStyle("masonry")}
          active={listStyle === "masonry"}
        >
          <FontAwesomeIcon icon={faGrip} />
        </Tab>
      </Tabs>
    </div>
  );
};

export default HomeTabs;
