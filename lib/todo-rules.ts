// 画面と API の両方で使う入力ルール（サーバー専用の依存を持たないこと）
export const TITLE_MAX_LENGTH = 200;

/** 優先度（prisma/schema.prisma の enum Priority と揃えること） */
export const PRIORITIES = ["high", "medium", "low"] as const;
export type Priority = (typeof PRIORITIES)[number];
export const DEFAULT_PRIORITY: Priority = "medium";

export const PRIORITY_LABELS: Record<Priority, string> = {
  high: "高",
  medium: "中",
  low: "低",
};

/**
 * 一覧の並び順：優先度（高→中→低）、同じ優先度なら新しい順。
 * API の orderBy もこれと揃えること（app/api/todos/route.ts）
 */
export function compareTodos(
  a: { priority: Priority; createdAt: string },
  b: { priority: Priority; createdAt: string },
) {
  const byPriority = PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority);
  if (byPriority !== 0) return byPriority;
  return Date.parse(b.createdAt) - Date.parse(a.createdAt);
}

export function isPriority(value: unknown): value is Priority {
  return typeof value === "string" && (PRIORITIES as readonly string[]).includes(value);
}
