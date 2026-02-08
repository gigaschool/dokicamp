# どきどきキャンパス

gpt-5.3-codexの性能を試すために、ときメモ風の恋愛シミュレーションを作ってみました。  
ブラウザだけで動作する、30日間の選択式ストーリーゲームです。

## 概要
- ヒロインを1人選び、`Day 1` から `Day 30` まで物語を進めます。
- 現在のシナリオは `ver2 ラストクォーター編`（三年生の進路と卒業までの30日）です。
- `橘みなみ` ルートは探偵ストーリー（冤罪・内通者・時計塔での最終推理）を採用しています。
- `白石あおい` ルートは異世界ストーリー（星門・帰還期限・別れの選択）を採用しています。
- `黒川さくら` ルートは逃亡ストーリー（血筋の告白・屋敷離脱・追跡網の突破）を採用しています。
- 毎日2択の行動を選ぶと、`親密度` と `緊張度` が変化します。
- 最終日にステータスに応じて `ハッピーエンド` / `バッドエンド` が分岐します。
- エンディング後は全画面の回想演出と、次回作予告カットを再生します。

## UIコンセプト
- スマホ1画面で遊べるレイアウトを採用しています。
- メイン画面には「ストーリー」と「パラメータ（Day/親密度/緊張度）」のみ表示します。
- 履歴や設定系操作は、右上のハンバーガーメニュー内に収納しています。
- キャラクター選択の開始画面は、モバイルで3人のカードが1画面に収まるグリッドです。

## 主な機能
- ヒロイン3ルート（みなみ / あおい / さくら）
- 30日分のシーン進行と選択肢
- `ver2` 専用の選択肢テキストと反応文（全Day差し替え）
- `ver2` 専用のエンディング判定（しきい値をやや厳しめに調整）
- みなみルート専用の隠し捜査フラグ（信頼 / 疑念 / 証拠）による `TRUE / GOOD / BAD` 分岐
- あおいルート専用の隠し星門フラグ（信頼 / 時間圧 / 門安定）による `TRUE / GOOD / BAD` 分岐
- さくらルート専用の隠し逃亡フラグ（信頼 / 亀裂 / 脱出策）による `TRUE / GOOD / BAD` 分岐
- 親密度/緊張度ゲージのリアルタイム反映
- ルート進行の自動保存（`localStorage`）
- 通常 / ハッピー / バッドでBGM切り替え
- エンディング回想演出（Day1-30のシーン画像）

## 起動方法
1. `index.html` をブラウザで開きます。
2. ヒロインを選びます。
3. `〜との物語を始める` を押して開始します。
4. 1日ごとに選択肢を選んで進めます。

## 画像・音声アセット

### シーン画像
- `assets/scenes/minami/day-01.png` 〜 `assets/scenes/minami/day-30.png`
- `assets/scenes/aoi/day-01.png` 〜 `assets/scenes/aoi/day-30.png`
- `assets/scenes/sakura/day-01.png` 〜 `assets/scenes/sakura/day-30.png`

同じファイル名で差し替えれば、任意の画像に変更できます。

### キャラクター画像
- ルート選択用（正方形）:
  - `assets/characters/minami-picker.png`
  - `assets/characters/aoi-picker.png`
  - `assets/characters/sakura-picker.png`
- プロフィール用（正方形）:
  - `assets/characters/minami-face.png`
  - `assets/characters/aoi-face.png`
  - `assets/characters/sakura-face.png`

### エンディング画像
- `assets/endings/minami-happy.png`
- `assets/endings/minami-bad.png`
- `assets/endings/aoi-happy.png`
- `assets/endings/aoi-bad.png`
- `assets/endings/sakura-happy.png`
- `assets/endings/sakura-bad.png`
- `assets/endings/teaser-man.png`（次回作予告）

### BGM
- `sound/tachibana_minami_bgm.mp3`（橘みなみルート通常）
- `sound/shiraishi_aoi_bgm.mp3`（白石あおいルート通常）
- `sound/kurokawa_sakura_bgm.mp3`（黒川さくらルート通常）
- `sound/sound01.mp3`（通常BGMのフォールバック）
- `sound/happyend.mp3`（ハッピーエンド）
- `sound/badend.mp3`（バッドエンド）
- `sound/next_movie.mp3`（次回作予告表示時）

### オープニング動画
- `movies/opening_movie.mp4`（Now Loading表示。約9秒で自動遷移、または `SKIP` で即スキップ）

## セーブ仕様
- `localStorage` のキー: `tokimeki-story-route-ver2`
- 進行日数、選択ヒロイン、ステータス、履歴、エンディング状態を保存します。
- メニュー内の `セーブ削除` で初期化できます。

## Geminiで画像生成する場合（任意）
このリポジトリには、Gemini APIを使ってシーン画像を生成するスクリプトを同梱しています。

### 準備
1. Google Gemini APIキーを用意します。
2. PowerShellで環境変数を設定します。

```powershell
$env:GOOGLE_API_KEY="YOUR_API_KEY"
```

### 実行コマンド
- `npm run profiles:build`（`docs/*.md` からプロフィール表示データ生成）
- `npm run gemini:faces`（ルート選択/プロフィール画像生成）
- `npm run gemini:faces:dry`（キャラ画像生成のドライラン）
- `npm run gemini:scenes`（全シーン生成）
- `npm run gemini:dry`（シーン生成のドライラン）
- `npm run gemini:endings`（エンディング画像生成）
- `npm run gemini:endings:dry`（エンディング生成のドライラン）
- `npm run gemini:teaser`（予告カット生成）
- `npm run gemini:teaser:dry`（予告カット生成のドライラン）
- `npm run balance:sim`（ルート分岐の到達率シミュレーション）

### 直接実行の例
```powershell
node generate_gemini_faces.js --type=picker --force
node generate_gemini_scenes.js --heroine=minami --day=1 --force
node generate_gemini_scenes.js --heroine=minami --from-day=13 --to-day=30 --force
node generate_gemini_endings.js --heroine=sakura --type=happy --force
node generate_gemini_teaser.js --force
```

### モデル指定
デフォルトは `gemini-3-pro-image-preview` です。別モデルを使う場合:

```powershell
$env:GEMINI_IMAGE_MODEL="YOUR_MODEL_NAME"
```

または引数で指定:

```powershell
node generate_gemini_scenes.js --model=YOUR_MODEL_NAME
```

## 注意
- 本作は非公式のファンメイド・試作プロジェクトです。
- 商用利用時は、使用アセットのライセンスを必ず確認してください。

