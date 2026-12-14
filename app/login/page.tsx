"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthForm } from "@/app/_components/auth-form";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(email: string, password: string) {
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setError(
        error.code === "email_not_confirmed"
          ? "メールアドレスの確認が済んでいません。届いたメールのリンクを開いてください。"
          : "メールアドレスまたはパスワードが正しくありません。",
      );
      return;
    }

    router.replace("/");
    router.refresh();
  }

  return (
    <AuthForm
      title="ログイン"
      description="メールアドレスとパスワードでログインします。"
      submitLabel="ログイン"
      pendingLabel="ログイン中…"
      passwordAutoComplete="current-password"
      onSubmit={handleLogin}
      error={error}
      footer={{ text: "アカウントをお持ちでない方は", linkLabel: "新規登録", href: "/signup" }}
    />
  );
}
