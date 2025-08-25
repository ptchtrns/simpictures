import { useContext } from "react";
import { Tab, Tabs } from "../components/Tabs";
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
      className="backdrop-blur-3xl bg-sp-gray-100 dark:bg-sp-gray-900 z-[5]"
    >
      <Tabs className={`mb-2`} gap={6}>
        <Tab
          active={listOption === "newest"}
          onClick={() => {
            if (listOption === "newest") return;
            setListOption("newest");
            triggerResetFetch();
          }}
        >
          Newest
        </Tab>
        <Tab
          active={listOption === "highlighted"}
          onClick={() => {
            if (listOption === "highlighted") return;
            setListOption("highlighted");
            triggerResetFetch();
          }}
        >
          Highlighted
        </Tab>
        <div className="flex-grow"></div>
        <Tab
          onClick={() => setListStyle("masonry")}
          active={listStyle === "masonry"}
          activeStyle="color"
        >
          <FontAwesomeIcon className="text-lg pt-1" icon={faGrip} />
        </Tab>
        <Tab
          onClick={() => setListStyle("list")}
          active={listStyle === "list"}
          activeStyle="color"
        >
          <FontAwesomeIcon className="text-lg pt-1" icon={faGripLines} />
        </Tab>
      </Tabs>
    </div>
  );
};

export default HomeTabs;
