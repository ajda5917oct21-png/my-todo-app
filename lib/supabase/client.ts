import { createBrowserClient } from "@supabase/ssr";

// 画面（クライアントコンポーネント）から使う Supabase クライアント。
// セッションは Cookie に保存されるので、proxy.ts や Route Handler からも読める。
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
