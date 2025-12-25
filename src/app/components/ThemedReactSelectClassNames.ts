import { twMerge } from "tailwind-merge";
import clsx from "clsx";

type SelectClassNamesOptions = {
  message?: boolean;
  contrast?: boolean;
};

const createReactSelectClassNames = ({
  message,
  contrast,
}: SelectClassNamesOptions) => ({
  container: () => "",

  control: (state: { isFocused: boolean; menuIsOpen: boolean }) =>
    twMerge(
      clsx(
        // layout
        "pl-10 pr-3 py-1.75 w-full rounded-xl outline-hidden border",

        // background (contrast-aware)
        contrast
          ? "bg-white dark:bg-sp-gray-800"
          : "bg-sp-gray-100 dark:bg-sp-gray-700",

        // text
        "dark:text-sp-gray-100",

        // default borders
        "border-sp-gray-200 dark:border-sp-gray-600",

        // focus state
        state.isFocused &&
          "border-sp-gray-300 dark:border-sp-gray-400",

        // open menu state
        state.menuIsOpen &&
          "rounded-b-none! hover:cursor-text!",

        // error state (must win)
        message &&
          "border-sp-red-400! hover:border-sp-red-400!"
      )
    ),

  menu: () =>
    twMerge(
      clsx(
        "z-[5]! rounded-xl rounded-t-none! overflow-visible border border-t-0!",
        contrast
          ? "bg-white dark:bg-sp-gray-800"
          : "bg-white dark:bg-sp-gray-700",
        "border-sp-gray-300 dark:border-sp-gray-400"
      )
    ),

  option: () =>
    "px-4 py-2 rounded-xl hover:bg-sp-gray-200 dark:hover:bg-sp-gray-500 whitespace-normal break-words",

  multiValue: () =>
    "bg-sp-blue-400 px-3 rounded-full border-2 border-sp-blue-500 mr-2",

  multiValueLabel: () => "pr-3",
});

export default createReactSelectClassNames;
