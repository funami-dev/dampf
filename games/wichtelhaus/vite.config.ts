import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { dampfCompat } from "@dampf/game-kit/vite";

// Das Spiel wird unter /games/<slug>/ ausgeliefert (BUILD-AK-03).
export default defineConfig({
  base: "/games/wichtelhaus/",
  build: {
    chunkSizeWarningLimit: 2000,
    // zweite Seite: Flugtafel einzeln (WH-AK-31)
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL("index.html", import.meta.url)),
        flugtafel: fileURLToPath(new URL("flugtafel/index.html", import.meta.url)),
      },
    },
  },
  plugins: [dampfCompat()],
});
