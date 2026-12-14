import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/supabase/server";
import {
  DEFAULT_PRIORITY,
  isPriority,
  TITLE_MAX_LENGTH,
  type Priority,
} from "@/lib/todo-rules";
import { errorJson, toTodoItem } from "./_helpers";

// ───────── API の型（画面側は import type で使う） ─────────

/** 画面に返す TODO（日時は JSON 化されて ISO 文字列になる） */
export type TodoItem = {
  id: string;
  title: string;
  isCompleted: boolean;
  priority: Priority;
  createdAt: string;
};

/** エラー時のレスポンス */
export type ErrorResponse = { error: string };

/** GET /api/todos */
export type GetTodosResponse = { todos: TodoItem[] };

/** POST /api/todos */
export type CreateTodoRequest = { title: string; priority?: Priority };
export type CreateTodoResponse = { todo: TodoItem };

// ───────── Route Handler ─────────
// Prisma の接続は RLS を通らないので、必ずログイン中ユーザーの userId で絞り込む

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return errorJson("ログインしてください", 401);

  const todos = await prisma.todo.findMany({
    where: { userId: user.id },
    // enum は定義順（high → medium → low）で並ぶ。lib/todo-rules.ts の compareTodos と揃える
    orderBy: [{ priority: "asc" }, { createdAt: "desc" }],
  });

  return Response.json({ todos: todos.map(toTodoItem) } satisfies GetTodosResponse);
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return errorJson("ログインしてください", 401);

  const body = (await request.json().catch(() => null)) as Partial<CreateTodoRequest> | null;
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  if (!title || title.length > TITLE_MAX_LENGTH) {
    return errorJson(`タイトルは1〜${TITLE_MAX_LENGTH}文字で入力してください`, 400);
  }

  const priority = body?.priority ?? DEFAULT_PRIORITY;
  if (!isPriority(priority)) {
    return errorJson("優先度は high / medium / low のいずれかで指定してください", 400);
  }

  const todo = await prisma.todo.create({ data: { title, priority, userId: user.id } });

  return Response.json({ todo: toTodoItem(todo) } satisfies CreateTodoResponse, { status: 201 });
}
