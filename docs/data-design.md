# データ・API設計

[要件定義書](requirements.md) の関連文書。

## 1. ER図

本1冊に、メモを何件でも持てる(1対多)。本とタグは多対多で、book_tags でつなぐ。

```mermaid
erDiagram
  books ||--o{ reading_memos : "持つ"
  books ||--o{ book_tags : "持つ"
  tags ||--o{ book_tags : "持つ"
  books {
    bigint id PK
    string title
    string isbn13 UK
    string status
    int purchase_price
    date purchased_on
    text review
  }
  reading_memos {
    bigint id PK
    bigint book_id FK
    int page
    text body
  }
  tags {
    bigint id PK
    string name UK
  }
  book_tags {
    bigint book_id FK
    bigint tag_id FK
  }
```

## 2. テーブル定義

文字コードは `utf8mb4`。

### books
| カラム | 型 | 必須 | 説明 |
|---|---|---|---|
| id | bigint | ○ | 主キー |
| title | varchar(255) | ○ | タイトル |
| authors | varchar(255) | | 著者(複数はカンマ区切り) |
| publisher | varchar(255) | | 出版社 |
| published_on | varchar(20) | | 出版日。取得元により「年」「年月」だけの場合があるため文字列 |
| isbn13 | varchar(13) | | ISBN。一意(空は複数可) |
| page_count | int | | ページ数(1以上) |
| cover_url | varchar(1000) | | 検索で取得した表紙画像のURL |
| status | varchar(20) | ○ | `tsundoku` / `reading` / `finished`。初期値 `tsundoku` |
| disposed | boolean | ○ | 手放したか。初期値 false |
| purchase_price | int | | 購入金額・円(0以上)。任意。取得できた定価(税込)が初期値。もらった本は0に直せる、不明は空 |
| purchased_on | date | | 購入日 |
| current_page | int | | 今のページ(0以上、ページ数以下) |
| rating | int | | 1〜5 |
| review | text | | 感想(2000文字以内) |
| started_on | date | | 読み始めた日 |
| finished_on | date | | 読み終えた日 |
| created_at / updated_at | datetime | ○ | Rails が自動で入れる。`created_at` が登録日 |

### reading_memos
| カラム | 型 | 必須 | 説明 |
|---|---|---|---|
| id | bigint | ○ | 主キー |
| book_id | bigint | ○ | books への外部キー(本の削除と一緒に削除) |
| page | int | | ページ番号(1以上) |
| body | text | ○ | 本文(1000文字以内) |
| created_at / updated_at | datetime | ○ | |

### tags
| カラム | 型 | 必須 | 説明 |
|---|---|---|---|
| id | bigint | ○ | 主キー |
| name | varchar(30) | ○ | タグ名。一意 |
| created_at / updated_at | datetime | ○ | |

### book_tags
| カラム | 型 | 必須 | 説明 |
|---|---|---|---|
| id | bigint | ○ | 主キー |
| book_id | bigint | ○ | books への外部キー(本の削除と一緒に削除) |
| tag_id | bigint | ○ | tags への外部キー。`book_id` との組は一意 |

### 設計で決めたこと
- 感想は books に1つ、ページごとのメモは reading_memos に何件でも持つ
- 書籍代は保存せず、表示のたびに `purchase_price` から計算する(二重管理を避ける)
- 登録月と購入月は、日本時間で区切る(Rails のタイムゾーンを `Asia/Tokyo` にする)
- 積んでいる期間は、購入日から数える(購入日がなければ登録日)
- 撮影した表紙は Rails の Active Storage でサーバーのディスクに保存する(専用のテーブルは Rails が作る)。撮影した表紙があれば `cover_url` より優先して表示する。本を削除すると写真も削除する
- バーコードはカメラの映像からブラウザで読み取り、映像はサーバーに送らず保存もしない。読み取った ISBN で本を検索する
- 手放した本(`disposed`)は、積読の冊数・金額・長く積んでいる本から除く。書籍代の合計と月ごとの金額には含める
- 再読の履歴は持たない
- 著者は別テーブルにしない

## 3. API一覧

Rails が JSON を返す。パスは `/api` で始める。

| メソッド | パス | 内容 |
|---|---|---|
| GET | `/api/books?status=&month=2026-12&tag=&q=&sort=` | 本の一覧(`month` は登録月) |
| POST | `/api/books` | 本の登録 |
| GET | `/api/books/:id` | 本の詳細(メモを含む) |
| PATCH | `/api/books/:id` | 本の更新(状態・金額・評価・感想など) |
| DELETE | `/api/books/:id` | 本の削除 |
| PUT | `/api/books/:id/cover` | 表紙の写真の保存 |
| POST | `/api/books/:book_id/memos` | メモの追加 |
| PATCH | `/api/memos/:id` | メモの更新 |
| DELETE | `/api/memos/:id` | メモの削除 |
| GET | `/api/tags` | 使っているタグの一覧 |
| POST | `/api/books/:book_id/tags` | 本にタグを付ける(なければ作る) |
| DELETE | `/api/books/:book_id/tags/:id` | 本からタグを外す |
| GET | `/api/book_search?q=` | Google Books API で本を検索 |
| GET | `/api/stats` | 書籍代(合計・月ごと)と積読の集計 |

外部APIは Rails から呼ぶ。APIキーをブラウザに渡さないためと、取得先を後から変えやすくするため。

### エラーの形
```json
{ "errors": { "title": ["を入力してください"] } }
```

| コード | 場面 |
|---|---|
| 404 | 対象がない |
| 422 | 入力エラー、ISBN の重複 |
| 502 | 外部APIの失敗 |
