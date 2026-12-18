import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  testMatch: [
    "public.spec.ts",
    "workspace.spec.ts",
    "auth-errors.spec.ts",
    "password-recovery.spec.ts",
  ],
  use: { baseURL: "http://127.0.0.1:5173", browserName: "chromium" },
  webServer: {
    command:
      "npm exec --workspace @trail/client -- vite --host 127.0.0.1 --strictPort",
    url: "http://127.0.0.1:5173",
    reuseExistingServer: !process.env.CI,
    env: { VITE_NEON_AUTH_URL: "https://auth.example.com/neondb/auth" },
  },
});
