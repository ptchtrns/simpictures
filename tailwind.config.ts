import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "selector",
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-mulish)"],
      },
      spacing: {
        standard: "calc(max((100vw - 1300px) / 2, 14rem))",
      },
      colors: {
        "sp-gray-100": "#F9F9F9", // black-white 6
        "sp-gray-200": "#ECECEC", // black-white 5
        "sp-gray-300": "#B5B5B5", // black-white 4 old D1D1D1
        "sp-gray-400": "#9D9D9D", // black-white 3
        "sp-gray-500": "#414141", // black-white 2 old: 5E5E5E, second old: #4A4A4A, third old: 606060
        "sp-gray-600": "#303030", // black-white 1.5
        "sp-gray-700": "#222222", // black-white 1
        "sp-gray-800": "#1D1D1D", // black-white 0.5
        "sp-gray-900": "#131313", // black-white 0 old 181818
        "sp-blue-100": "#C6E9F9", // blue (something with b) 3
        "sp-blue-200": "#8BD2F0", // blue (something with b) 2
        "sp-blue-300": "#47B5E4", // blue (something with b) 1
        "sp-blue-400": "#1DA4DE", // blue main
        "sp-blue-500": "#0B99D6", // blue dark 1
        "sp-blue-600": "#0A8BC2", // blue dark 2
        "sp-red-400": "#DE1D1D",
        "sp-red-500": "#D21B1B",
        "sp-red-600": "#C31616",
        "sp-green-400": "#3EB833",
        "sp-green-500": "#37A32E",
        "sp-green-600": "#309027",
        "sp-gold": "#E0D101",
      },
      keyframes: {
        fadeInUp: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeInDown: {
          "0%": { opacity: "0", transform: "translateY(-8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        heartPop: {
          "0%": { transform: "translate(-50%, -50%) scale(0)", opacity: "0" },
          "30%": {
            transform: "translate(-50%, -50%) scale(1.5)",
            opacity: "1",
          },
          "85%": {
            transform: "translate(-50%, -50%) scale(1.4)",
            opacity: "1",
          },
          "100%": { transform: "translate(-50%, -50%) scale(1)", opacity: "0" },
        },
        'loading-spinner': {
          to: { transform: 'rotate(1turn)' },
        },
      },
      animation: {
        "fade-in-up": "fadeInUp 0.2s ease-out forwards",
        "fade-in-down": "fadeInDown 0.2s ease-out forwards",
        heart: "heartPop 0.8s ease forwards",
        'loading-spinner': 'loading-spinner 0.8s linear infinite',
      },
    },
  },
  plugins: [],
};
export default config;
