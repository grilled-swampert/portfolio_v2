/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Soil (top of the page) to lettuce heart (the light it grows into)
        humus: "#1C1510",
        loam: "#2B2118",
        rib: "#C9DB8A",
        heart: "#EEF4D6",
        leaf: "#47702A",
        stem: "#24361A",
        water: "#5FA3C7",
      },
      fontFamily: {
        display: ['"Fraunces Variable"', "Georgia", "serif"],
        sans: ['"Instrument Sans Variable"', "system-ui", "sans-serif"],
      },
      maxWidth: {
        measure: "68ch",
      },
    },
  },
  plugins: [],
};
