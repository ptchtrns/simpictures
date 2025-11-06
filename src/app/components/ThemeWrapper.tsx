"use client";

import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useEffect,
  useRef,
  useState,
} from "react";

export const ThemeContext = createContext<{
  themeState: null | "light" | "dark";
  setThemeState: Dispatch<SetStateAction<null | "light" | "dark">>;
  expandHeaderHeight: boolean;
  setExpandHeaderHeight: Dispatch<SetStateAction<boolean>>;
}>({
  themeState: null,
  setThemeState: () => {},
  expandHeaderHeight: false,
  setExpandHeaderHeight: () => {},
});

const ThemeWrapper = ({ children }: { children: ReactNode }) => {
  const [themeState, setThemeState] = useState<null | "light" | "dark">(null);
  const [expandHeaderHeight, setExpandHeaderHeight] = useState(false);
  const firstRender = useRef(true);

  // Initialize theme from localStorage
  useEffect(() => {
    try {
      const theme = localStorage.getItem("theme");
      if (theme === "light" || theme === "dark") {
        setThemeState(theme);
      }
    } catch (_) {} /* eslint-disable-line @typescript-eslint/no-unused-vars */
  }, []);

  // Event listener to get theme changes (only work on multiple tabs)
  useEffect(() => {
    const handleStorageChange = () => {
      try {
        const theme = localStorage.getItem("theme");
        if (theme === "light" || theme === "dark") {
          setThemeState(theme);
        } else {
          setThemeState(null);
        }
      } catch (_) {} /* eslint-disable-line @typescript-eslint/no-unused-vars */
    };
    window.addEventListener("storage", handleStorageChange);
    return () => {
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;

    if (firstRender.current) {
      firstRender.current = false;
      return;
    }

    // Determine which theme to apply
    const appliedTheme: "light" | "dark" =
      themeState === "light" || themeState === "dark"
        ? themeState
        : window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light";

    // Only change classes if necessary
    if (!root.classList.contains(appliedTheme)) {
      root.classList.toggle("dark", appliedTheme === "dark");
      root.classList.toggle("light", appliedTheme === "light");
    }

    // Save user choice if explicitly set
    if (themeState === "light" || themeState === "dark") {
      localStorage.setItem("theme", themeState);
    } else {
      localStorage.removeItem("theme");
    }
  }, [themeState]);

  return (
    <ThemeContext.Provider value={{ themeState, setThemeState, expandHeaderHeight, setExpandHeaderHeight }}>
      {children}
    </ThemeContext.Provider>
  );
};

export default ThemeWrapper;
