import { defineConfig } from "vite";
export default defineConfig({
  build: {
    target: "esnext",
    rollupOptions: {
      input: { game: "index.html", foundry: "foundry/index.html" },
    },
  },
});
