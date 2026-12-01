import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  // Support the project's existing .local.env and standard Vite env files.
  const legacyEnv = existsSync(".local.env")
    ? parseEnv(readFileSync(".local.env", "utf8"))
    : {};
  const env = { ...legacyEnv, ...loadEnv(mode, process.cwd(), "SUPABASE_") };
  for (const name of ["SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY"]) {
    process.env[name] ??= env[name];
  }

  return {
    plugins: [tailwindcss(), reactRouter()],
    resolve: {
      tsconfigPaths: true,
    },
  };
});
