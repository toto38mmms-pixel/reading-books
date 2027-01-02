# デプロイの手順

[技術スタックと環境構築の方針](tech-stack.md) の関連文書。2027-01-02 に行った手順の記録。
構成と選んだ理由は [デプロイの構成と選んだ理由](deploy-decisions.md) を参照。

このリポジトリはパブリックのため、IP アドレス、合言葉、パスワード、公開先の名前は書かない。

## 1. できあがった構成

```
ブラウザ ─HTTPS─> CloudFront ─HTTPS+合言葉─> Nginx(443) ─> Next.js(3000) ─> Rails(3001) ─> MySQL(3306, Docker)
                 (自分の IP か確認)        (合言葉を確認)  └───────── すべて 127.0.0.1 で待ち受ける ─────────┘
```

| 用語 | 意味 |
|---|---|
| `<サーバーの名前>` | `サーバーの固定IP.sslip.io` |
| `<公開先>` | CloudFront のディストリビューションドメイン名 |
| `<家の IP>` | https://checkip.amazonaws.com を家のパソコンで開いた値(IPv4) |
| 合言葉 | サーバーの `~/origin-secret` |

## 2. Lightsail

1. インスタンスを作成する(値は [構成と理由](deploy-decisions.md) の5節)
2. Networking タブで固定 IP(`reading-app-ip`)を付ける
3. ファイアウォールを次のようにする

| 用途 | ポート | 許可する相手 |
|---|---|---|
| HTTP | 80 | すべて(証明書の更新に使う。他の依頼は Nginx が 404 を返す) |
| HTTPS | 443 | すべての IPv4(合言葉のない依頼は Nginx が断る) |
| SSH | 22 | `<家の IP>` と Lightsail のブラウザ SSH |

## 3. サーバーの準備

ブラウザ SSH(Connect using SSH)で実行する。

```bash
sudo apt update
sudo apt upgrade -y

# スワップ 2GB(メモリ 2GB を補う)
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab

sudo apt install -y docker.io docker-compose-v2 libatomic1 build-essential libssl-dev libyaml-dev zlib1g-dev pkg-config

# Ruby と Node.js(版は手元と合わせる)
curl https://mise.run | sh
echo 'eval "$(~/.local/bin/mise activate bash)"' >> ~/.bashrc
source ~/.bashrc
mise settings ruby.compile=false
mise use -g ruby@4.0.10
mise use -g node@26.15.0
```

`libatomic1` がないと、Node.js のインストールが失敗する。

## 4. アプリの準備

### 4.1 取得と秘密の値

`.env` はサーバー上で作る。手元のものはコピーしない。作り直すと MySQL のパスワードと合わなくなるので、1回だけ実行する。

```bash
cd ~
git clone https://github.com/toto38mmms-pixel/reading-books.git
cd ~/reading-books
printf 'MYSQL_ROOT_PASSWORD=%s\nMYSQL_PASSWORD=%s\n' "$(openssl rand -hex 24)" "$(openssl rand -hex 24)" > .env
printf 'SECRET_KEY_BASE=%s\n' "$(openssl rand -hex 64)" >> .env
chmod 600 .env
```

### 4.2 MySQL

```bash
sudo docker compose up -d --wait
sudo docker update --restart unless-stopped yomidoki-db-1
```

2行目は、サーバーの再起動後も MySQL を起動するための設定。`compose.yaml` には書いていないため、**コンテナを作り直した場合はもう一度実行する**。

### 4.3 Rails と Next.js

```bash
cd ~/reading-books/backend
bundle config set --local without 'development test'
bundle install
set -a; source ~/reading-books/.env; set +a
RAILS_ENV=production bin/rails db:prepare

cd ~/reading-books/frontend
npm ci
npm run build
```

### 4.4 常に動かす(systemd)

```bash
sudo tee /etc/systemd/system/reading-api.service > /dev/null <<'EOF'
[Unit]
Description=Reading app API (Rails)
After=network.target docker.service

[Service]
User=ubuntu
WorkingDirectory=/home/ubuntu/reading-books/backend
EnvironmentFile=/home/ubuntu/reading-books/.env
Environment=RAILS_ENV=production
ExecStart=/home/ubuntu/.local/bin/mise exec -- bin/rails server -b 127.0.0.1 -p 3001
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

sudo tee /etc/systemd/system/reading-web.service > /dev/null <<'EOF'
[Unit]
Description=Reading app Web (Next.js)
After=network.target reading-api.service

[Service]
User=ubuntu
WorkingDirectory=/home/ubuntu/reading-books/frontend
Environment=NODE_ENV=production
ExecStart=/home/ubuntu/.local/bin/mise exec -- npm run start
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl enable --now reading-api reading-web
curl -i http://127.0.0.1:3000/api/health
```

`200 OK` と `{"status":"ok","database":"ok"}` が返れば、画面から MySQL までつながっている。

## 5. HTTPS と合言葉(Nginx)

`--agree-tos` は [Let's Encrypt の利用規約](https://letsencrypt.org/repository/)への同意を意味する。証明書は自動で更新される。

```bash
sudo apt install -y nginx certbot python3-certbot-nginx
DOMAIN="$(curl -4 -s https://checkip.amazonaws.com).sslip.io"
sudo certbot certonly --nginx -d "$DOMAIN" --register-unsafely-without-email --agree-tos --deploy-hook "systemctl reload nginx"

openssl rand -hex 32 > ~/origin-secret && chmod 600 ~/origin-secret
SECRET="$(cat ~/origin-secret)"
sudo tee /etc/nginx/sites-available/reading > /dev/null <<EOF
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name $DOMAIN;
    location / { return 404; }
}
server {
    listen 443 ssl default_server;
    server_name $DOMAIN;
    ssl_certificate /etc/letsencrypt/live/$DOMAIN/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/$DOMAIN/privkey.pem;

    if (\$http_x_origin_secret != "$SECRET") { return 403; }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }
}
EOF
sudo ln -s /etc/nginx/sites-available/reading /etc/nginx/sites-enabled/reading
sudo rm /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
```

確認。1つ目は `403`、2つ目は `{"status":"ok","database":"ok"}` になる。

```bash
curl -s -o /dev/null -w '%{http_code}\n' "https://$DOMAIN/api/health"
curl -s -H "X-Origin-Secret: $SECRET" "https://$DOMAIN/api/health"; echo
```

## 6. CloudFront

合言葉は最後に設定する。それまでは Nginx が断るので、IP 制限のない状態でアプリが見えることがない。

### 6.1 IP を確認する関数

「関数」で `reading-app-ip-check`(cloudfront-js-2.0)を作り、保存して**公開**する。`<家の IP>` はここにだけ書き、リポジトリには書かない。

```javascript
function handler(event) {
    var allowed = ['<家の IP>'];
    if (allowed.indexOf(event.viewer.ip) !== -1) {
        return event.request;
    }
    return { statusCode: 403, statusDescription: 'Forbidden' };
}
```

### 6.2 ディストリビューション

| 項目 | 値 |
|---|---|
| 名前 | `reading-app` |
| 独自ドメイン | なし |
| オリジンの種類 | Other(カスタムオリジン) |
| オリジンのドメイン | `<サーバーの名前>` |
| オリジンへの接続 | HTTPS のみ(443、TLSv1.2)、IPv4、HTTP/1.1 |
| ビューワープロトコルポリシー | Redirect HTTP to HTTPS |
| 許可する HTTP メソッド | GET, HEAD, OPTIONS, PUT, POST, PATCH, DELETE |
| キャッシュポリシー | CachingDisabled |
| オリジンリクエストポリシー | AllViewerExceptHostHeader |
| WAF のセキュリティ保護 | 有効にしない(有効にすると有料。作成画面の見積もりは月 14 USD) |
| 請求 | Pay-as-you-go |

### 6.3 作成した後

1. 一般の設定で **IPv6 をオフ**にする(関数に登録するのは IPv4 のため)
2. 「動作」の `デフォルト (*)` を編集し、ビューワーリクエストに `reading-app-ip-check` を関連付ける
3. 「オリジン」を編集し、カスタムヘッダー `X-Origin-Secret` に合言葉を入れる(`cat ~/origin-secret` で表示し、終わったら `clear`)

## 7. 確認した結果(2027-01-02)

| 確認 | 結果 |
|---|---|
| 家の Wi-Fi の PC とスマホで `https://<公開先>` を開く | 本棚が表示された |
| スマホをモバイル回線にして開く | 表示されない(関数は本文を返さないため、真っ白な画面になる) |
| 合言葉なしでサーバーに直接アクセスする | 403 |

公開先からの本の登録と、カメラの映像は、この時点では確認していない。

## 8. アプリを更新する

main にマージした変更は、自動では反映されない。次の手順はまだ実行していないので、初回に結果を確かめる。

```bash
cd ~/reading-books && git pull --ff-only
cd backend && bundle install
set -a; source ~/reading-books/.env; set +a
RAILS_ENV=production bin/rails db:prepare
cd ../frontend && npm ci && npm run build
sudo systemctl restart reading-api reading-web
```

## 9. 困ったとき

| 症状 | 確認すること |
|---|---|
| 家からも開けない(白い画面) | 家の IP アドレスが変わっていないか。変わっていたら、関数を直して公開し、SSH のルールも直す |
| 403 で `nginx` と表示される | CloudFront の合言葉と `~/origin-secret` が合っているか |
| 502、504 | `sudo systemctl status nginx reading-web reading-api`、`sudo docker compose ps`。sslip.io が止まっている場合もある |
| 原因を調べる | `sudo journalctl -u reading-api -n 50`(画面側は `reading-web`) |

## 10. やめるとき

サーバーは停止しても料金がかかる。次の順に削除する。

1. CloudFront のディストリビューション(無効にしてから削除)と関数
2. Lightsail のインスタンス
3. Lightsail の固定 IP(付け先がないまま残すと料金がかかる)

サーバーを削除すると、本のデータも消える。データのバックアップはまだ用意していない。
