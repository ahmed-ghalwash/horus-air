import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#070B14",
        night: "#0C1424",
        slate: "#16203A",
        gold: "#D9A94A",
        goldsoft: "#F0CE85",
        sand: "#F5EFE2",
        teal: "#2FB8A6",
      },
      fontFamily: {
        sans: ["Inter", "Segoe UI", "system-ui", "-apple-system", "sans-serif"],
      },
      boxShadow: {
        glow: "0 0 40px -12px rgba(217,169,74,0.45)",
        card: "0 20px 45px -30px rgba(4,8,18,0.9)",
      },
      keyframes: {
        floaty: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-8px)" } },
        fadeUp: { from: { opacity: "0", transform: "translateY(12px)" }, to: { opacity: "1", transform: "translateY(0)" } },
      },
      animation: { floaty: "floaty 6s ease-in-out infinite", fadeUp: "fadeUp .45s ease-out both" },
    },
  },
  plugins: [],
};
export default config;
