import "dotenv/config";
import { defineConfig, env } from "prisma/config";

// CLI（migrate / db push / studio など）用の接続設定。
// pgbouncer を経由しない DIRECT_URL（Supabase Session pooler / 5432）を使う。
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("DIRECT_URL"),
  },
});
