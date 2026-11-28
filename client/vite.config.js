import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const projectId = createHash("sha256")
  .update(new URL(".", import.meta.url).href)
  .digest("hex")
  .slice(0, 12);

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Keep generated dependencies outside node_modules on Windows.
  cacheDir: join(tmpdir(), "secure-home-vite", projectId),
});
