import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const legacyEnv = existsSync(".local.env")
    ? parseEnv(readFileSync(".local.env", "utf8"))
    : {};
  const env = { ...legacyEnv, ...loadEnv(mode, process.cwd(), ["SUPABASE_", "BUNQ_", "SESSION_SECRET"]) };
  for (const name of Object.keys(env)) {
    process.env[name] ??= env[name];
  }

  return {
    plugins: [tailwindcss(), reactRouter()],
    server: {
      port: 5173,
      strictPort: true,
      fs: {
        deny: [
          ".env", ".env.*", "*.{crt,pem,key,p12,pfx,cer,der}",
          ".npmrc", ".yarnrc.yml", "**/.git/**",
          ".local.env", ".bunq.json", "**/.bunq-oauth/**",
        ],
      },
    },
    resolve: {
      tsconfigPaths: true,
    },
  };
});
