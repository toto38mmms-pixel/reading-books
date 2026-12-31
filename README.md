# reading-books

よみどき: 手元の本と書籍代を管理する読書アプリ(Next.js / Ruby on Rails / MySQL)

## 開発環境の準備

### データベース(MySQL)

Docker Desktop を起動してから実行する。

1. `.env.example` を `.env` という名前でコピーし、2つのパスワードを入れる
2. 起動: `docker compose up -d --wait`
3. 停止: `docker compose stop`

MySQL は `127.0.0.1:3306` で待ち受ける。データは Docker のボリュームに残る。
