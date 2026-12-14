-- CreateEnum
CREATE TYPE "todo_priority" AS ENUM ('high', 'medium', 'low');

-- AlterTable（既存の TODO は「中」になる）
ALTER TABLE "todos" ADD COLUMN     "priority" "todo_priority" NOT NULL DEFAULT 'medium';
