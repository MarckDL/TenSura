/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        night: "#0b1020",
        panel: "#141c32",
        accent: "#7dd3fc",
        magic: "#c4b5fd",
      },
    },
  },
  plugins: [],
};
