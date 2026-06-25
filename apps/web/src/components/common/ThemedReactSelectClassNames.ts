import { cn } from '@/lib/utils/cn';

type SelectClassNamesOptions = {
  message?: boolean;
};

const createReactSelectClassNames = ({ message }: SelectClassNamesOptions) => ({
  container: () => '',

  control: (state: { isFocused: boolean; menuIsOpen: boolean }) =>
    cn(
      // layout
      'pl-10 pr-3 py-1.75 w-full rounded-xl outline-hidden border',

      // background
      'bg-sp-gray-100 dark:bg-sp-gray-800',

      // text
      'dark:text-sp-gray-200',

      // default borders
      'border-sp-gray-200 dark:border-sp-gray-600',

      // focus state
      state.isFocused &&
        'border-sp-gray-300 dark:border-sp-gray-400 ring-2 ring-sp-blue-400 ring-offset-2 ring-offset-sp-gray-100 dark:ring-offset-sp-gray-900',

      // open menu state
      state.menuIsOpen && 'rounded-b-none! hover:cursor-text!',

      // error state (must win)
      message && 'border-sp-red-400! hover:border-sp-red-400!',
    ),

  menu: () =>
    cn(
      'z-[5]! rounded-xl rounded-t-none! overflow-visible border border-t-0!',
      'bg-white dark:bg-sp-gray-800',
      'border-sp-gray-300 dark:border-sp-gray-400',
    ),

  option: () =>
    'px-4 py-2 rounded-xl hover:bg-sp-gray-200 dark:hover:bg-sp-gray-500 whitespace-normal break-words',

  multiValue: () =>
    'bg-sp-blue-400 px-3 rounded-full border-2 border-sp-blue-500 mr-0.5 mb-0.5',

  multiValueLabel: () => 'text-sm',

  input: () => '[&_input]:[outline:none]! [&_input]:[box-shadow:none]!',
});

export default createReactSelectClassNames;
