import { useContext } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGrip, faGripLines } from "@fortawesome/free-solid-svg-icons";
import { useAppState } from "@/store/headerState";
import { Tab, Tabs } from "@/app/components/Tabs";
import { MemberTabsContext } from "./Member";

const MemberTabs = () => {
  const {
    listOption,
    setListOption,
    listStyle,
    setListStyle,
    triggerResetFetch,
    showUnpublished,
  } = useContext(MemberTabsContext);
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
      <Tabs className={`mb-2`} gap={6}>
        <Tab
          active={listOption === "newest"}
          onClick={() => {
            if(listOption === "newest") return;
            setListOption("newest");
            triggerResetFetch();
          }}
        >
          Newest
        </Tab>
        <Tab
          active={listOption === "highlighted"}
          onClick={() => {
            if(listOption === "highlighted") return;
            setListOption("highlighted");
            triggerResetFetch();
          }}
        >
          Highlighted
        </Tab>
        {showUnpublished && (
          <Tab
            active={listOption === "unpublished"}
            onClick={() => {
              if(listOption === "unpublished") return;
              setListOption("unpublished");
              setListStyle("list");
              triggerResetFetch();
            }}
          >
            Unpublished
          </Tab>
        )}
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

export default MemberTabs;
