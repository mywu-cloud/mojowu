-- 入門 0-1～0-5＋N5 預備的過關紀錄（= app S.intro，位元：第 n 段＝1 << (n-1)）。
-- 在 D1 主控台執行一次（ALTER TABLE 不能重跑；重跑出現 duplicate column 錯誤可忽略）。
-- 沒執行之前，/api/sync 會略過 intro、其他資料照常同步。
ALTER TABLE users ADD COLUMN intro INTEGER NOT NULL DEFAULT 0;
