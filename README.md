# Ta — ドライブの話し相手

ハンドルを握ったまま、声で壁打ちできる相棒。
中央のオーブをタップして話しかけると、Ta が聞いて、考えて、声で返してくれる。

## 設計コンセプト

- **声で完結**。運転中は画面を見ない。だから操作は「オーブをタップ」だけ。
- **短く返す**。一回 2〜4 文。だらだら説明しない。
- **凡庸な助言で逃げない**。相手の言葉の奥にある気持ちや、まだ言語化されてない違和感を拾う。求められたら切れ味のあるアイディアを出す。
- **いけてる見た目**。深い藍に灯る琥珀のオーブひとつ。余白で語る。

## スタック

- Next.js 14 (App Router) / TypeScript / Tailwind CSS
- Web Speech API（音声認識 / 音声合成、ブラウザ内蔵）
- Anthropic SDK + **Claude Opus 4.7**（ストリーミング、プロンプトキャッシュあり）

## セットアップ

```bash
npm install
cp .env.example .env.local
# .env.local の ANTHROPIC_API_KEY を埋める
npm run dev
```

`http://localhost:3000` を Chrome か Safari で開く。マイクの許可を出す。タップして話す。

## 動作の流れ

1. オーブをタップ → 音声認識スタート（`ja-JP`）
2. もう一度タップで送信 → `/api/chat` にストリームリクエスト
3. Claude Opus 4.7 がストリーミングで返答 → 文単位（`。！？`）に切って音声合成キューに流し込む
4. 最初の文を読み上げ始めた時点で、続きの文がまだ生成中でも体感ラグが短い

## ファイル構成

```
app/
  api/chat/route.ts   # Claude ストリーミング
  layout.tsx
  page.tsx            # メイン画面
  globals.css
components/
  VoiceOrb.tsx        # 中央のオーブ
lib/
  prompt.ts           # ペルソナ（システムプロンプト）
  useSpeech.ts        # STT + TTS フック
```

## カスタマイズ

- 性格を変えたい → `lib/prompt.ts`
- 声を変えたい → `lib/useSpeech.ts` の `pickJaVoice()`（ブラウザにインストールされている日本語音声から選択）
- モデルを軽くしたい → `app/api/chat/route.ts` の `model` を `claude-sonnet-4-6` に
