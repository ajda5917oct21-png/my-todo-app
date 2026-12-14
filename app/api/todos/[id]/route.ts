import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/supabase/server";
import { errorJson, toTodoItem } from "../_helpers";
import type { TodoItem } from "../route";

// ───────── API の型（画面側は import type で使う） ─────────

/** PATCH /api/todos/[id] */
export type UpdateTodoRequest = { isCompleted: boolean };
export type UpdateTodoResponse = { todo: TodoItem };

/** DELETE /api/todos/[id] */
export type DeleteTodoResponse = { id: string };

// ───────── Route Handler ─────────

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(request: NextRequest, ctx: RouteContext<"/api/todos/[id]">) {
  const user = await getCurrentUser();
  if (!user) return errorJson("ログインしてください", 401);

  const { id } = await ctx.params;
  if (!UUID.test(id)) return errorJson("TODO が見つかりません", 404);

  const body = (await request.json().catch(() => null)) as Partial<UpdateTodoRequest> | null;
  if (typeof body?.isCompleted !== "boolean") {
    return errorJson("isCompleted は true か false で指定してください", 400);
  }

  // id と user_id の両方で絞るので、他人の TODO は更新されない（0 件 → 404）
  const { count } = await prisma.todo.updateMany({
    where: { id, userId: user.id },
    data: { isCompleted: body.isCompleted },
  });
  if (count === 0) return errorJson("TODO が見つかりません", 404);

  const todo = await prisma.todo.findFirstOrThrow({ where: { id, userId: user.id } });

  return Response.json({ todo: toTodoItem(todo) } satisfies UpdateTodoResponse);
}

export async function DELETE(_request: NextRequest, ctx: RouteContext<"/api/todos/[id]">) {
  const user = await getCurrentUser();
  if (!user) return errorJson("ログインしてください", 401);

  const { id } = await ctx.params;
  if (!UUID.test(id)) return errorJson("TODO が見つかりません", 404);

  const { count } = await prisma.todo.deleteMany({ where: { id, userId: user.id } });
  if (count === 0) return errorJson("TODO が見つかりません", 404);

  return Response.json({ id } satisfies DeleteTodoResponse);
}
