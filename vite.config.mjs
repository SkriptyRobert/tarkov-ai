import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  build: {
    target: "esnext",
    rollupOptions: {
      input: { game: "index.html", foundry: "foundry/index.html" },
    },
  },
});
