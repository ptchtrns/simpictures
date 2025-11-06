import { useContext } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGrip, faGripLines } from "@fortawesome/free-solid-svg-icons";
import { Tab, Tabs } from "@/app/components/Tabs";
import { MemberTabsContext } from "./Member";
import useSticky from "@/lib/useSticky";

const MemberTabs = () => {
  const {
    listOption,
    setListOption,
    listStyle,
    setListStyle,
    triggerResetFetch,
    showUnpublished,
  } = useContext(MemberTabsContext);
  const {ref, isSticky} = useSticky()
  return (
    <>
      <div ref={ref} />
      <div
        style={{
          position: "sticky",
          top: "72px",
          left: "0",
          right: "0",
        }}
        className={`z-[5] backdrop-blur-3xl bg-sp-gray-100/[.92] dark:bg-sp-gray-900/[.92] ${isSticky ? "mx-2 px-3 with-rounded" : ""}`}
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
          {showUnpublished && (
            <Tab
              active={listOption === "unpublished"}
              onClick={() => {
                if (listOption === "unpublished") return;
                setListOption("unpublished");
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
    </>
  );
};

export default MemberTabs;
