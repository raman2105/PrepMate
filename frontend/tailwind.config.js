export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  darkMode: "class", // <--- add this line!
  plugins: [require("daisyui")],
  daisyui: {
    themes: [
      {
        light: {
          ...require("daisyui/src/theming/themes")["[data-theme=light]"],
          "base-100": "#ffffff",   // pure white cards/backgrounds
          "base-200": "#f9fafb",   // subtle contrast layer
          "base-300": "#e5e7eb",   // light borders
          "text-base-content": "#111827", // readable dark text
        },
      },
      "dark",
      "coffee",
    ],
  },
};
