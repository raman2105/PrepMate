import daisyui from "daisyui";

export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: ["selector", '[data-theme="dark"]'],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "sans-serif"],
        display: ["Plus Jakarta Sans", "sans-serif"],
      },
      colors: {
        prep: { lavender: "#7467E8", mint: "#DDF4E7", peach: "#FFF0DF" },
      },
    },
  },
  plugins: [daisyui],
  daisyui: {
    themes: [
      {
        light: {
          primary: "#7467E8", "primary-content": "#ffffff",
          secondary: "#5AAE8D", "secondary-content": "#ffffff",
          accent: "#F0B87A", "accent-content": "#24243A",
          neutral: "#24243A", "neutral-content": "#ffffff",
          "base-100": "#ffffff", "base-200": "#F8F7FF", "base-300": "#E9E7F2", "base-content": "#24243A",
          info: "#5D9FE7", success: "#35A779", warning: "#E6A14B", error: "#E86E7D",
        },
      },
      {
        dark: {
          primary: "#A99CFF", "primary-content": "#141522",
          secondary: "#7DD6AF", "secondary-content": "#141522",
          accent: "#F0B87A", "accent-content": "#141522",
          neutral: "#2D3044", "neutral-content": "#F3F1FF",
          "base-100": "#202235", "base-200": "#141522", "base-300": "#35364C", "base-content": "#F3F1FF",
          info: "#80B9F2", success: "#7DD6AF", warning: "#F0B87A", error: "#FF929E",
        },
      },
    ],
  },
};
