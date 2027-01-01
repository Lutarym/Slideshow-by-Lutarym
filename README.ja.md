# Slideshow by Lutarym

[Deutsch](README.md) · [English](README.en.md) · [Français](README.fr.md) · **日本語**

有効期限付きの画像スライドショー用 Lovelace カードです。

画像はファイル名 (`DD.MM.YYYY.jpg`) に有効期限を持ちます。期限切れの画像はすぐに非表示になり、クリーンアップ時にアーカイブフォルダーへ移動されるか削除されます。

## 前提条件

NAS の共有フォルダーを、ネットワークストレージ (メディア) として Home Assistant にマウントしてください。

**設定 → システム → ストレージ → ネットワークストレージを追加**

「共有」欄には共有フォルダー名のみを入力します。バックスラッシュや IP アドレスは含めません。

## インストール

### HACS

1. HACS → フロントエンド → カスタムリポジトリ
2. URL: `https://github.com/Lutarym/Slideshow-by-Lutarym`
3. カテゴリー: Lovelace
4. インストール後、Home Assistant を再起動

### 手動

`lutarym-slideshow-card.js` を `/config/www/` にコピーします。

`configuration.yaml` に次を追加します。
```yaml
frontend:
  extra_module_url:
    - /local/lutarym-slideshow-card.js
```

## ダッシュボードへの追加

ダッシュボードの編集画面で「カードを追加」→ Slideshow by Lutarym を選びます。

設定はすべて UI から行います。カード自体には画像だけが表示されます。

## 設定項目

| 項目 | 型 | 既定値 | 範囲 | 説明 |
|------|-----|--------|------|------|
| `smb_path` | string | | | SMB パス。記録用のみ (例: `\\192.168.10.10\HomeAssistant`) |
| `media_path` | string | | | HA メディアディレクトリ内の画像フォルダー |
| `archive_path` | string | | | アーカイブフォルダー |
| `interval_seconds` | number | 30 | 1 〜 3600 | 画像の切り替え間隔 (秒) |
| `image_height` | number | 300 | 50 〜 2000 | 画像の高さ (ピクセル) |
| `image_fit` | string | contain | contain, cover, fill, none | 拡大縮小の方法 |
| `action` | string | archive | archive, delete | 期限切れ画像の扱い |

範囲外の値は上限または下限に丸められ、不明な値は既定値に戻ります。

## 対応言語

インターフェースはドイツ語、英語、フランス語、日本語に対応しています。

言語は各ユーザーが Home Assistant で設定した言語に従います。それ以外の言語では英語が使われます。切り替えはダッシュボードを再読み込みせずに即座に反映されます。

## 日付の書式

ファイル名: `DD.MM.YYYY.jpg`

例: `26.08.2026.jpg`、`31.12.2025.jpg`、`写真 08.09.2025 旅行.jpg`

対応形式: jpg、jpeg、png (拡張子の大文字と小文字は区別しません)

画像は有効期限当日まで表示され、翌日のクリーンアップで初めて移動または削除されます。

名前に日付を含まないファイル、および日付が存在しないファイル (例: `31.02.2026.jpg`、`29.02.2025.jpg`) は無視され、表示も移動もされません。

## クリーンアップの設定

### 1. スクリプトのコピー

`slideshow_cleanup.sh` を `/config/scripts/` にコピーします。

スクリプト冒頭の `BILDER_DIR` と `ARCHIV_DIR` を実際のパスに合わせて変更してください。

### 2. configuration.yaml のシェルコマンド

```yaml
shell_command:
  slideshow_cleanup_archive: "sh /config/scripts/slideshow_cleanup.sh archive"
  slideshow_cleanup_delete: "sh /config/scripts/slideshow_cleanup.sh delete"
```

このスクリプトは POSIX 準拠で、`sh` で動作します。Home Assistant のコンテナは Alpine Linux を基盤としており、既定では `/bin/sh` (busybox) のみを備えているため、`bash` は必要ありません。

### 3. configuration.yaml のオートメーション

```yaml
automation:
  - alias: "Slideshow Cleanup"
    id: slideshow_cleanup
    trigger:
      - platform: time
        at: "00:00:00"
    action:
      - service: shell_command.slideshow_cleanup_archive
```

Home Assistant を再起動します。

## 長時間運用時の動作

カードは起動時に画像一覧を読み込み、その後は 1 時間ごとに更新します。Home Assistant が生成する画像 URL は署名付きで 24 時間後に失効するため、また夜間のクリーンアップで取り除かれた画像を表示し続けないために必要です。

継続運用のためのその他の対策は次のとおりです。

- 画像の読み込みに失敗した場合、カードは一覧を再取得します。30 秒のロックにより再取得の連鎖を防ぎます。
- ダッシュボードのタブ切り替えなどでカードが非表示になり再表示された場合も、画像の切り替えと更新は継続します。その間に期限が来た更新は直ちに実行されます。
- 次の画像を背景で先読みするため、切り替えに待ち時間が生じません。
- 画像が多いフォルダーでは URL を 8 件ずつ解決し、Home Assistant への接続に負荷をかけません。

## ログファイル

クリーンアップスクリプトは `/config/slideshow_cleanup.log` に記録します。移動、削除、スキップされたファイルが残ります。ファイルは自動的に最新 500 行に切り詰められます。

実行中に別の実行が始まった場合、後から始まった方は中止されます。

## 既知の制限

Home Assistant の `shell_command` は 60 秒で中断されます。低速なネットワーク共有上にファイルが非常に多い場合、クリーンアップが途中で打ち切られることがあります。その時点までに処理されたファイルは正しく移動されており、残りは次回の実行で処理されます。

## ライセンス

GNU General Public License v3.0 (GPL-3.0)、LICENSE を参照。
