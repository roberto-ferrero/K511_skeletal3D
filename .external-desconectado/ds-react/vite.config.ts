import path from "node:path";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { defineConfig, type Plugin } from "vite";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import dts from "vite-plugin-dts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const themeSrc = path.resolve(__dirname, "src/styles/theme.css");
const themeDist = path.resolve(__dirname, "dist/theme.css");
const safelistSrc = path.resolve(__dirname, "src/styles/safelist.css");
const safelistDist = path.resolve(__dirname, "dist/safelist.css");
const dsPackageWatch = process.env.TMOG_DS_PACKAGE_WATCH === "true";

function copyStaticCssPlugin(): Plugin {
  const copyFile = (src: string, dest: string) => {
    if (!existsSync(src)) return;
    mkdirSync(path.dirname(dest), { recursive: true });
    copyFileSync(src, dest);
  };

  const copy = () => {
    copyFile(themeSrc, themeDist);
    copyFile(safelistSrc, safelistDist);
  };

  return {
    name: "copy-static-css",
    buildStart() {
      copy();
    },
    closeBundle() {
      copy();
    },
  };
}

export default defineConfig({
  plugins: [
    tailwindcss(),
    react(),
    dts({ rollupTypes: true }),
    copyStaticCssPlugin(),
  ],
  build: {
    emptyOutDir: !dsPackageWatch,
    ...(dsPackageWatch
      ? {
          watch: {
            include: ["src/**", "../tokens/dist/**", "../icons/dist/**"],
          },
        }
      : {}),
    lib: {
      entry: path.resolve(__dirname, "src/index.ts"),
      formats: ["es"],
      fileName: "index",
    },
    rollupOptions: {
      external: ["react", "react-dom", "@mantine/core", "@mantine/hooks"],
    },
  },
});
