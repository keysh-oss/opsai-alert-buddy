/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: { mono: ["JetBrains Mono", "Fira Code", "monospace"] },
      colors: {
        surface: { DEFAULT: "#0f1117", 1: "#161b27", 2: "#1c2333", 3: "#232d42" },
        brand: { DEFAULT: "#3b82f6", dim: "#1d4ed8" },
      },
      animation: {
        "pulse-slow": "pulse 3s ease-in-out infinite",
        "scroll-up": "scrollUp 20s linear infinite",
        "fade-in": "fadeIn 0.3s ease-out",
      },
      keyframes: {
        scrollUp: { "0%": { transform: "translateY(0)" }, "100%": { transform: "translateY(-50%)" } },
        fadeIn: { "0%": { opacity: 0, transform: "scale(0.97)" }, "100%": { opacity: 1, transform: "scale(1)" } },
      },
    },
  },
  plugins: [],
};
