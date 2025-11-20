import { useContext, useEffect } from "react";
import { Tab, Tabs } from "../components/Tabs";
import { HomeTabsContext } from "./HomePage";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGrip, faGripLines } from "@fortawesome/free-solid-svg-icons";
import useSticky from "@/lib/useSticky";
import { ThemeContext } from "../components/ThemeWrapper";

const HomeTabs = () => {
  const {
    listOption,
    setListOption,
    listStyle,
    setListStyle,
    triggerResetFetch,
  } = useContext(HomeTabsContext);
  const { setExpandHeaderHeight } = useContext(ThemeContext);
  const { ref, isSticky } = useSticky(62);
  useEffect(() => {
    setExpandHeaderHeight(isSticky);
  }, [setExpandHeaderHeight, isSticky]);

  useEffect(() => {
    return () => {
      setExpandHeaderHeight(false);
    }
  }, [setExpandHeaderHeight]);
  return (
    <>
      <div ref={ref} />
      <div
        className={`sticky left-0 right-0 backdrop-blur-3xl bg-sp-gray-100/[.92] dark:bg-sp-gray-900/[.92] md:backdrop-blur-0 md:bg-transparent dark:md:bg-transparent top-0 md:top-[66px] ${isSticky ? "z-[15]" : ""}`}
      >
        <Tabs className={`${!isSticky ? "mb-2" : ""}`} gap={6}>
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
    </>
  );
};

export default HomeTabs;
