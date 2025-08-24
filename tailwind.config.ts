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
        bw6: "#F9F9F9", // black-white 6
        bw5: "#ECECEC", // black-white 5
        bw4: "#B5B5B5", // black-white 4 old D1D1D1
        bw3: "#9D9D9D", // black-white 3
        bw2: "#414141", // black-white 2 old: 5E5E5E, second old: #4A4A4A, third old: 606060
        bw1half: "#303030", // black-white 1.5
        bw1: "#222222", // black-white 1
        bw0half: "#1D1D1D", // black-white 0.5
        bw0: "#131313", // black-white 0 old 181818
        bb3: "#C6E9F9", // blue (something with b) 3
        bb2: "#8BD2F0", // blue (something with b) 2
        bb1: "#47B5E4", // blue (something with b) 1
        bmain: "#1DA4DE", // blue main
        bd1: "#0B99D6", // blue dark 1
        bd2: "#0A8BC2", // blue dark 2
        red: "#DE1D1D",
        redder: "#D21B1B",
        reddest: "#C31616",
        green: "#3EB833",
        greener: "#37A32E",
        greenest: "#309027",
        yellow: "#E0D101",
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
      },
      animation: {
        "fade-in-up": "fadeInUp 0.2s ease-out forwards",
        "fade-in-down": "fadeInDown 0.2s ease-out forwards",
      },
    },
  },
  plugins: [],
};
export default config;
