import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import fs from "fs";

// https://vitejs.dev/config/
export default defineConfig({
  resolve: {
    alias: {
      "@": "/src",
      assets: "/src/assets",
      styles: "/src/styles",
      components: "/src/components",
      contexts: "/src/contexts",
      utils: "/src/utils",
      types: "/src/types",
    },
  },
  plugins: [react()],
  build: {
    outDir: "../server/web",
  },
  server: {
    https:
      fs.existsSync("local.svg-2m.com-key.pem") &&
      fs.existsSync("local.svg-2m.com.pem")
        ? {
            /**
             * Todo: Use your certificate
             */
            key: fs.readFileSync("local.svg-2m.com-key.pem"),
            cert: fs.readFileSync("local.svg-2m.com.pem"),
          }
        : undefined,
    host: "local.svg-2m.com",
    port: 5173,
  },
  optimizeDeps: {
    include: ["@emotion/styled"],
  },
});
