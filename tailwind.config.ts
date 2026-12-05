
import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-cairo)", "sans-serif"],
      },
      colors: {
        saudi: {
          green: "#006C35",
          dark: "#004D26",
          gold: "#C9A227",
          sand: "#F5EFE1",
        },
        ink: "#0B1F17",
      },
    },
  },
  plugins: [],
};

export default config;
