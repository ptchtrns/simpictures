import { useCallback, useContext, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGrip, faGripLines } from "@fortawesome/free-solid-svg-icons";
import { Tab, Tabs } from "@/components/common/Tabs";
import { MemberTabsContext } from "./Member";
import useSticky from "@/hooks/useSticky";
import { ThemeContext } from "@/components/layout/ThemeWrapper";

const MemberTabs = () => {
  const {
    listOption,
    setListOption,
    listStyle,
    setListStyle,
    triggerResetFetch,
    showUnpublished,
  } = useContext(MemberTabsContext);
  const { setExpandHeaderHeight } = useContext(ThemeContext);
  const { ref, isSticky } = useSticky(58);
  useEffect(() => {
    setExpandHeaderHeight(isSticky);
  }, [setExpandHeaderHeight, isSticky]);

  const resetHeaderHeight = useCallback(() => setExpandHeaderHeight(false), [setExpandHeaderHeight]);
  useEffect(() => {
    return () => resetHeaderHeight();
  }, [resetHeaderHeight]);
  return (
    <>
      <div ref={ref} />
      <div
        className={`sticky left-0 right-0 top-0 md:top-14.5 ${isSticky ? "z-15" : ""}`}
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
          <div className="grow"></div>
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
