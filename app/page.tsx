"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  compareTodos,
  DEFAULT_PRIORITY,
  isPriority,
  PRIORITIES,
  PRIORITY_LABELS,
  TITLE_MAX_LENGTH,
  type Priority,
} from "@/lib/todo-rules";
import type {
  CreateTodoRequest,
  CreateTodoResponse,
  ErrorResponse,
  GetTodosResponse,
  TodoItem,
} from "@/app/api/todos/route";
import type {
  DeleteTodoResponse,
  UpdateTodoRequest,
  UpdateTodoResponse,
} from "@/app/api/todos/[id]/route";

class UnauthorizedError extends Error {}

const PRIORITY_STYLES: Record<Priority, string> = {
  high: "border-red-800 bg-red-950/60 text-red-300",
  medium: "border-amber-800 bg-amber-950/60 text-amber-300",
  low: "border-zinc-700 bg-zinc-800/60 text-zinc-400",
};

const dateFormatter = new Intl.DateTimeFormat("ja-JP", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

/** 入力した日時を「2026/12/14 15:30」の形にする */
function formatCreatedAt(iso: string) {
  return dateFormatter.format(new Date(iso));
}

/** API を呼び、成功時は T を返す。失敗時はサーバーのエラーメッセージで throw する */
async function callApi<T>(input: string, init?: { method: string; body?: unknown }): Promise<T> {
  const res = await fetch(input, {
    method: init?.method ?? "GET",
    headers: init?.body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  if (res.status === 401) throw new UnauthorizedError("ログインしてください");

  const data: unknown = await res.json().catch(() => null);
  if (!res.ok || data === null) {
    const message = (data as ErrorResponse | null)?.error ?? "通信エラーが発生しました";
    throw new Error(message);
  }
  return data as T;
}

export default function Home() {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Priority>(DEFAULT_PRIORITY);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    let ignore = false;

    supabase.auth.getUser().then(({ data }) => {
      if (!ignore) setEmail(data.user?.email ?? null);
    });

    // 別タブでログアウトした場合なども /login へ戻す
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") router.replace("/login");
    });

    callApi<GetTodosResponse>("/api/todos")
      .then((data) => !ignore && setTodos(data.todos))
      .catch((e: Error) => {
        if (e instanceof UnauthorizedError) router.replace("/login");
        else if (!ignore) setError(e.message);
      })
      .finally(() => !ignore && setLoading(false));

    return () => {
      ignore = true;
      sub.subscription.unsubscribe();
    };
  }, [router]);

  function handleError(e: unknown) {
    if (e instanceof UnauthorizedError) {
      router.replace("/login");
      return;
    }
    setError(e instanceof Error ? e.message : "エラーが発生しました");
  }

  async function addTodo(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || adding) return;

    setError(null);
    setAdding(true);
    try {
      const body: CreateTodoRequest = { title: trimmed, priority };
      const data = await callApi<CreateTodoResponse>("/api/todos", { method: "POST", body });
      setTodos((prev) => [data.todo, ...prev]);
      setTitle("");
      setPriority(DEFAULT_PRIORITY);
    } catch (e) {
      handleError(e);
    } finally {
      setAdding(false);
    }
  }

  async function updateTodo(todo: TodoItem, body: UpdateTodoRequest) {
    setError(null);
    // 先に画面を切り替え、失敗したら元に戻す
    setTodos((prev) => prev.map((t) => (t.id === todo.id ? { ...t, ...body } : t)));
    try {
      const data = await callApi<UpdateTodoResponse>(`/api/todos/${todo.id}`, {
        method: "PATCH",
        body,
      });
      setTodos((prev) => prev.map((t) => (t.id === todo.id ? data.todo : t)));
    } catch (e) {
      setTodos((prev) => prev.map((t) => (t.id === todo.id ? todo : t)));
      handleError(e);
    }
  }

  async function deleteTodo(todo: TodoItem) {
    setError(null);
    const index = todos.findIndex((t) => t.id === todo.id);
    setTodos((prev) => prev.filter((t) => t.id !== todo.id));
    try {
      await callApi<DeleteTodoResponse>(`/api/todos/${todo.id}`, { method: "DELETE" });
    } catch (e) {
      // 元の位置に戻す
      setTodos((prev) => [...prev.slice(0, index), todo, ...prev.slice(index)]);
      handleError(e);
    }
  }

  async function logout() {
    await createClient().auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  const remaining = todos.filter((t) => !t.isCompleted).length;
  // 追加・優先度変更のたびに自動で並び替わる
  const sortedTodos = [...todos].sort(compareTodos);

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950 text-zinc-100">
      {/* ヘッダー */}
      <header className="sticky top-0 z-10 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
          <h1 className="shrink-0 text-base font-semibold tracking-tight sm:text-lg">My TODO App</h1>
          <div className="flex min-w-0 items-center gap-2 sm:gap-4">
            <span
              className="hidden min-w-0 truncate text-sm text-zinc-400 min-[420px]:block"
              title={email ?? undefined}
            >
              {email}
            </span>
            <button
              onClick={logout}
              className="shrink-0 rounded-lg border border-zinc-700 px-3 py-1.5 text-sm text-zinc-300 transition hover:border-zinc-500 hover:text-white"
            >
              ログアウト
            </button>
          </div>
        </div>
      </header>

      {/* メイン */}
      <main className="flex flex-1 justify-center px-4 py-8 sm:px-6 sm:py-12">
        <section className="w-full max-w-xl self-start rounded-2xl border border-zinc-800 bg-zinc-900 p-4 shadow-2xl shadow-black/50 sm:p-6">
          <form onSubmit={addTodo} className="flex flex-col gap-2 sm:flex-row">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={TITLE_MAX_LENGTH}
              placeholder="やることを入力"
              aria-label="新しい TODO"
              className="min-w-0 flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-base placeholder:text-zinc-600 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 sm:text-sm"
            />
            <div className="flex gap-2">
              <select
                value={priority}
                onChange={(e) => isPriority(e.target.value) && setPriority(e.target.value)}
                aria-label="優先度"
                className="flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-base text-zinc-100 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 sm:flex-none sm:text-sm"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    優先度：{PRIORITY_LABELS[p]}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={!title.trim() || adding}
                className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {adding ? "追加中…" : "追加"}
              </button>
            </div>
          </form>

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-lg border border-red-900 bg-red-950/50 px-3 py-2 text-sm text-red-300"
            >
              {error}
            </p>
          )}

          <ul className="mt-6 divide-y divide-zinc-800">
            {loading ? (
              <li className="py-8 text-center text-sm text-zinc-500">読み込み中…</li>
            ) : todos.length === 0 ? (
              <li className="py-8 text-center text-sm text-zinc-500">TODO はまだありません</li>
            ) : (
              sortedTodos.map((todo) => (
                <li key={todo.id} className="group flex items-center gap-3 py-3">
                  <input
                    id={`todo-${todo.id}`}
                    type="checkbox"
                    checked={todo.isCompleted}
                    onChange={() => updateTodo(todo, { isCompleted: !todo.isCompleted })}
                    className="size-5 shrink-0 cursor-pointer accent-indigo-500 sm:size-4"
                  />
                  <div className="min-w-0 flex-1">
                    <label
                      htmlFor={`todo-${todo.id}`}
                      className={`block cursor-pointer break-words text-sm transition ${
                        todo.isCompleted ? "text-zinc-500 line-through" : "text-zinc-100"
                      }`}
                    >
                      {todo.title}
                    </label>
                    <time dateTime={todo.createdAt} className="mt-0.5 block text-xs text-zinc-500">
                      {formatCreatedAt(todo.createdAt)}
                    </time>
                  </div>
                  <select
                    value={todo.priority}
                    onChange={(e) =>
                      isPriority(e.target.value) &&
                      e.target.value !== todo.priority &&
                      updateTodo(todo, { priority: e.target.value })
                    }
                    aria-label={`「${todo.title}」の優先度`}
                    className={`shrink-0 cursor-pointer rounded-full border px-2 py-0.5 text-xs font-medium outline-none transition focus:ring-2 focus:ring-indigo-500/30 ${PRIORITY_STYLES[todo.priority]}`}
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p} className="bg-zinc-900 text-zinc-100">
                        {PRIORITY_LABELS[p]}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => deleteTodo(todo)}
                    aria-label={`「${todo.title}」を削除`}
                    className="shrink-0 rounded-md px-2 py-1 text-xs text-zinc-500 transition hover:bg-red-950 hover:text-red-300 focus:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    削除
                  </button>
                </li>
              ))
            )}
          </ul>

          {todos.length > 0 && (
            <p className="mt-4 border-t border-zinc-800 pt-4 text-xs text-zinc-500">
              全 {todos.length} 件・未完了 {remaining} 件
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
