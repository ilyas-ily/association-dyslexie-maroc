export default {
  content: ["./public/**/*.{html,js}"],
  theme: {
    extend: {
      colors: {
        night: "#081423",
        ink: "#10253a",
        aqua: "#38bdf8",
        mint: "#5eead4",
        coral: "#ff8a65",
        sand: "#f7f4ef",
        line: "rgba(148, 163, 184, 0.18)"
      },
      fontFamily: {
        display: ["Sora", "sans-serif"],
        body: ["IBM Plex Sans Arabic", "sans-serif"]
      },
      boxShadow: {
        soft: "0 24px 60px rgba(8, 20, 35, 0.18)",
        glow: "0 18px 45px rgba(56, 189, 248, 0.18)"
      }
    }
  },
  plugins: []
};
