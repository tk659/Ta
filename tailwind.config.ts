import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["'Hiragino Mincho ProN'", "'Yu Mincho'", "Georgia", "serif"],
      },
      colors: {
        ink: "#0a0a12",
        cream: "#f4f1ea",
        ember: "#e07a5f",
        dusk: "#3d405b",
      },
      animation: {
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "breathe": "breathe 4s ease-in-out infinite",
        "drift": "drift 18s ease-in-out infinite",
      },
      keyframes: {
        breathe: {
          "0%, 100%": { transform: "scale(1)", opacity: "0.85" },
          "50%": { transform: "scale(1.04)", opacity: "1" },
        },
        drift: {
          "0%, 100%": { transform: "translate(0, 0) rotate(0deg)" },
          "33%": { transform: "translate(20px, -15px) rotate(2deg)" },
          "66%": { transform: "translate(-15px, 10px) rotate(-1deg)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
