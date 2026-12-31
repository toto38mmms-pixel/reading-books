-- 最初の起動時だけ実行される。yomidoki_ で始まるデータベース(開発用・テスト用)を使えるようにする
GRANT ALL PRIVILEGES ON `yomidoki\_%`.* TO 'yomidoki'@'%';
