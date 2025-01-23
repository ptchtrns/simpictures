import { useContext } from "react";
import { Tab, TabFiller, Tabs } from "../components/Tabs";
import { HomeTabsContext } from "./HomePage";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGrip, faGripLines } from "@fortawesome/free-solid-svg-icons";
import { useAppState } from "@/store/headerState";

const HomeTabs = () => {
  const { listStyle, setListStyle } = useContext(HomeTabsContext);
  const headerPosition = useAppState((state) => state.value);
  return (
    <div
      style={{
        position: "sticky",
        top: headerPosition + "px",
        left: "0",
        right: "0",
        paddingTop: "66px",
        marginTop: "-66px",
      }}
      className="backdrop-blur-3xl bg-bw6 dark:bg-bw0 z-[5]"
    >
      <Tabs className={`mb-4`} gap={3}>
        <Tab active={true}>Newest</Tab>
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
