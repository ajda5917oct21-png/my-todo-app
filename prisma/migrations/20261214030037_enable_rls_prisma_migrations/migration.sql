-- Prisma の管理用テーブルも Data API（公開キー）から読めないようにする。
ALTER TABLE "_prisma_migrations" ENABLE ROW LEVEL SECURITY;
