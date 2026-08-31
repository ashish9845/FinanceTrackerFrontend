/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F9FAFB",
        ink: "#111614",
        forest: "#0E3B2E",
        brick: "#8C2F1B",
        gold: "#C9A86A",
        moss: "#7A9A7E",
        brand: { 50: "#ecfdf5", 600: "#0E3B2E", 700: "#0B2F24" },
      },
      fontFamily: {
        display: ['Poppins'],
        sans: ['Poppins'],
        mono: ['Poppins'],
      },
      borderRadius: { "2xl": "0.75rem", "3xl": "1rem" },
      boxShadow: {
        paper: "0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)",
        stamp: "0 1px 2px rgba(0,0,0,0.06)",
      },
      backgroundImage: {
        lokta: "radial-gradient(rgba(14,59,46,0.04) 1px, transparent 1px)",
      },
    },
  },
  plugins: [],
};
