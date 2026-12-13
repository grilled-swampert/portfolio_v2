import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import Icons from "unplugin-icons/vite";
import { fileURLToPath } from "node:url";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), Icons({ compiler: "jsx", jsx: "react" })],
  resolve: {
    // the papercraft kit imports itself as "papercraft/lib/..."
    alias: { papercraft: fileURLToPath(new URL("./src/papercraft", import.meta.url)) },
  },
});
