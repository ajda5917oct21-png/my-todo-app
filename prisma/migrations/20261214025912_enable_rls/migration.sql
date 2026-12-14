-- Supabase の Data API（公開キー）から todos を読み書きできないようにする。
-- ポリシーは作らないので anon / authenticated ロールからは全行が見えない。
-- アプリは Prisma（postgres ロール）経由で接続するため影響を受けない。
ALTER TABLE "todos" ENABLE ROW LEVEL SECURITY;
