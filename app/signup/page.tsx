"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthForm } from "@/app/_components/auth-form";
import { createClient } from "@/lib/supabase/client";

export default function SignupPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSignup(email: string, password: string) {
    setError(null);
    setNotice(null);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/login` },
    });

    if (error) {
      setError(
        error.code === "user_already_exists"
          ? "このメールアドレスはすでに登録されています。"
          : error.code === "weak_password"
            ? "パスワードが弱すぎます。もっと長く、推測されにくいものにしてください。"
            : `登録できませんでした：${error.message}`,
      );
      return;
    }

    // メール確認が無効な設定なら、その場でセッションが発行される
    if (data.session) {
      router.replace("/");
      router.refresh();
      return;
    }

    // メール確認が有効な設定では、確認後にログインしてもらう
    setNotice("確認メールを送信しました。メール内のリンクを開いてから、ログインしてください。");
  }

  return (
    <AuthForm
      title="新規登録"
      description="メールアドレスとパスワードでアカウントを作成します。"
      submitLabel="登録する"
      pendingLabel="登録中…"
      passwordAutoComplete="new-password"
      onSubmit={handleSignup}
      error={error}
      notice={notice}
      footer={{ text: "すでにアカウントをお持ちの方は", linkLabel: "ログイン", href: "/login" }}
    />
  );
}
