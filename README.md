# reading-books

よみどき: 手元の本と書籍代を管理する読書アプリ(Next.js / Ruby on Rails / MySQL)

## 開発環境の準備

### データベース(MySQL)

Docker Desktop を起動してから実行する。

1. `.env.example` を `.env` という名前でコピーし、2つのパスワードを入れる
2. 起動: `docker compose up -d --wait`
3. 停止: `docker compose stop`

MySQL は `127.0.0.1:3306` で待ち受ける。データは Docker のボリュームに残る。

### API(Rails)

Ruby は `backend/.ruby-version` の版を使う(mise で入れる)。MySQL を起動してから、`backend/` で実行する。

1. 初回: `bundle install` と `bin/rails db:prepare`
2. 起動: `bin/rails server`(`127.0.0.1:3001`)
3. 確認: http://127.0.0.1:3001/api/health
4. テスト: `bundle exec rspec`
5. 静的チェック: `bin/rubocop`、`bin/brakeman`、`bin/bundler-audit`

### 画面(Next.js)

Node.js 24.15 以上を使う。API を起動してから、`frontend/` で実行する。

1. 初回: `npm install`
2. 起動: `npm run dev`(http://127.0.0.1:3000)
3. テスト: `npm test`
4. 静的チェック: `npm run lint`、`npm run typecheck`

`/api` で始まる通信は、Next.js が Rails(`127.0.0.1:3001`)へ転送する。
