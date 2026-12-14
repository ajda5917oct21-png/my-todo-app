import "server-only";
import type { Todo } from "@/app/_generated/prisma/client";
import type { ErrorResponse, TodoItem } from "./route";

export function toTodoItem(todo: Todo): TodoItem {
  return {
    id: todo.id,
    title: todo.title,
    isCompleted: todo.isCompleted,
    priority: todo.priority,
    createdAt: todo.createdAt.toISOString(),
  };
}

export function errorJson(error: string, status: number) {
  return Response.json({ error } satisfies ErrorResponse, { status });
}
