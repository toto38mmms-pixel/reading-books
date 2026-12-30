# 開発ルール(必ず守る)

このプロジェクトでは、以下のルールを例外なく守る。
ユーザーの依頼がルールに反する場合は、実行せずに理由を伝え、ルールに沿う方法を提案する。

## ルール

1. **作業は issue から始める。** ファイルを変更する前に対応する issue を確認し、なければ先に作る
2. **ブランチは最新の main から作る。** 名前は `<種類>/<issue番号>-<英小文字とハイフン>`
   - 種類: `feature`(機能)/ `fix`(不具合修正)/ `docs`(文書)/ `chore`(設定・整備)
3. **main への直接コミット・直接 push・force push は禁止**
4. **1 issue = 1 ブランチ = 1 PR。** PR 本文に `Closes #番号` を書く。issue の範囲外の変更は別の issue にする
5. **コミットメッセージは日本語。** `.env` などの秘密情報はコミットしない(このリポジトリはパブリック)
6. **PR のマージはユーザーが行う。** Claude はマージしない
7. **ルールを外す・回避する操作はしない。** `--no-verify`、GitHub の保護設定の変更、`.claude/hooks/` の無効化など

## 作業の流れ

```bash
gh issue list                                   # 1. issue を確認(なければ gh issue create)
git switch main                                 # 2. main を最新にする
git pull --ff-only
git switch -c feature/<番号>-<内容>             # 3. ブランチを作る
git add <対象ファイル>                          # 4. 対象を指定してステージ
git commit -m "内容"
git push -u origin feature/<番号>-<内容>        # 5. push
gh pr create                                    # 6. PR を作る(本文に Closes #番号)
```

- `git switch` と `git commit` は別々のコマンドとして実行する(フックは実行前のブランチで判定する)
- PR を作る前にテストと静的チェックを実行し、結果を PR 本文に書く

## プロジェクトの情報

- 要件は `docs/requirements.md` と関連文書
- 構成: Next.js(`frontend/`、3000)、Rails API(`backend/`、3001)、MySQL(Docker、3306)
- 開発環境(自分の PC)のサーバーとDBは 127.0.0.1 のみで待ち受ける。別のポートは使わない
- デプロイ版は、自分の IP アドレスからのみアクセスできるようにする(家の Wi-Fi の端末は使える)
- ポートが使用中の場合、停止してよいのはこのプロジェクトのものと確認できたプロセスだけ

## ユーザーについて

アプリ開発は2回目で、この技術スタックは初めて。何をするかを説明してから、一歩ずつ進める。

## 強制の仕組み

- GitHub の ruleset: main は PR 経由のみ。force push と削除は禁止
- Claude Code のフック `.claude/hooks/guard-git.sh`: 違反する git 操作を実行前に止める(補助であり、全ての書き方は防げない)
