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

export function isPriority(value: unknown): value is Priority {
  return typeof value === "string" && (PRIORITIES as readonly string[]).includes(value);
}
