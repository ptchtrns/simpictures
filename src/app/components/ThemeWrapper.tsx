"use client";

import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useEffect,
  useState,
} from "react";

export const ThemeContext = createContext<{
  themeState: null | "light" | "dark";
  setThemeState: Dispatch<SetStateAction<null | "light" | "dark">>;
}>({ themeState: null, setThemeState: () => {} });

const ThemeWrapper = ({ children }: { children: ReactNode }) => {
  const [themeState, setThemeState] = useState<null | "light" | "dark">(null);
  const [activeTheme, setActiveTheme] = useState<null | "light" | "dark">(null);

  useEffect(() => {
    const theme = localStorage.getItem("theme") as string;
    if (theme === "light" || theme === "dark") {
      setThemeState(theme);
    } else {
      setThemeState(null);
    }

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    const handleDarkModeChange = (e: MediaQueryListEvent) => {
      setActiveTheme(e.matches ? "dark" : "light");
    };

    mediaQuery.addEventListener("change", handleDarkModeChange);

    return () => {
      mediaQuery.removeEventListener("change", handleDarkModeChange);
    };
  }, []);

  useEffect(() => {
    // Define a callback function to handle changes in dark mode preference
  }, []);

  useEffect(() => {
    if (themeState === "light" || themeState === "dark") {
      localStorage.setItem("theme", themeState);
      setActiveTheme(themeState);
    } else {
      localStorage.removeItem("theme");
      const prefersDark = window.matchMedia(
        "(prefers-color-scheme: dark)",
      ).matches;
      setActiveTheme(prefersDark ? "dark" : "light");
    }
  }, [themeState]);

  return (
    <ThemeContext.Provider value={{ themeState, setThemeState }}>
      <body className={activeTheme || ""} suppressHydrationWarning>
        {children}
      </body>
    </ThemeContext.Provider>
  );
};

export default ThemeWrapper;
