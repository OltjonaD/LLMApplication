import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          50: "#f6f7fb",
          100: "#eceef5",
          200: "#d6dae8",
          300: "#b3bbd2",
          400: "#8a95b6",
          500: "#6b769b",
          600: "#525c7e",
          700: "#404764",
          800: "#2c3149",
          900: "#1a1d2e",
          950: "#0d0f1c",
        },
      },
      boxShadow: {
        glow: "0 0 40px -10px rgba(99, 102, 241, 0.4)",
      },
      animation: {
        "pulse-slow": "pulse 2.5s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
