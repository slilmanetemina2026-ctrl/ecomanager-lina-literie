import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#14211b",
        paper: "#f3efe6",
        brass: "#9a6b2f",
        pine: "#1f6b4a",
        pineink: "#0e2a1f",
        clay: "#8d3b32",
        line: "#e4dccb"
      },
      fontFamily: {
        sans: ["var(--font-sans)", "Segoe UI", "Tahoma", "sans-serif"],
        arabic: ["var(--font-arabic)", "Tahoma", "sans-serif"]
      },
      boxShadow: {
        card: "0 1px 0 rgba(20,33,27,0.04), 0 12px 32px -20px rgba(20,33,27,0.35)"
      }
    }
  },
  plugins: []
};

export default config;
