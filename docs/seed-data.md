# Seed Data Guide

`cmd_308d` で seed 群を3用途に分割した。

## Files

- `data/demo/initial-runs.json`
  - 3ユースケース分の Run/Task/Artifact/Message/Event/Approval/Evidence の初期値。
- `data/sample/use-cases.json`
  - 根拠テーブルへ注入する mock source データ。
- `data/capture/screenshot-seed.json`
  - デモ撮影時の推奨 run 順序、注目パネル、撮影メモ。

## Replay

```bash
npm run db:seed
```

この seed は毎回 `title` が `[Seed]` で始まる Run を削除して再作成するため、再実行で同じデモ状態を復元できる。
