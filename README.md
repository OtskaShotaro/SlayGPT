# SlayGPT MVP

Slay the Spire風の小規模デッキ構築ローグライクMVPです。TypeScript相当のES6 JavaScript + HTML Canvasのみで動作します。

## 起動方法

1. `index.html` をブラウザで開きます。
2. Seedを指定して「New Run」を押すと同じ結果を再現できます。

## 仕様メモ

- 戦闘画面のみ（プレイヤー→敵→プレイヤーのターン制）
- 毎ターンエナジー3、手札5枚ドロー、ターン終了で捨て札
- 山札が尽きたら捨て札をシャッフル
- 状態異常: Weak / Vulnerable / Strength（持続ターン付き）
- 敵は3種類で、行動パターンがあり次の行動を表示
- UI: 手札、捨て札/山札数、HP/ブロック、状態異常、敵HP/行動、エンドターン、ログ

