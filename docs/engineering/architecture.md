# 設計とAPI

- UI (`src/`): APIから取得したプロジェクト、レシピツリー、集計・検証・出力を表示し、ユーザー操作をGraphQLコマンドとして送信する。
- ドメイン (`server/domain.js`, `server/graph.js`): 共有参照、数量、再帰展開、循環検証、配置の正本。
- 出力 (`server/exporter.js`): JSON Schema・JSONata・出力変換。
- API (`server/presentation/graphql-api.js`): UI・将来のMCPで共有するインターフェース。契約は `GraphQL schema` と README を参照。
- 永続化 (`server/local.js`, `server/worker.js`): SQLite / ホスト側R2。UI実装の都合でAPI契約や保存先を変更しない。認証・アクセス制御を弱めない。

## アイテムマスターとレシピ編集

マスター画面は `src/components/master/` に分離。TanStack Table は検索、表示順、フィルタ、ページング、行選択のUI状態のみ管理する。個別の追加・更新は既存 `createItem` / `updateItem` のGraphQLコマンド、複数選択操作は `updateItemCategories` / `deleteItems` を使用する。対象の存在確認、最後のアイテムの削除防止、参照の整理と永続化はバックエンドで一括処理する。マスター追加は `preserveRoot: true` で編集中のレシピを維持する。

React Flow の Provider はレシピキャンバスのマウント期間に限定する。ビューポートとノードの計測完了後に表示範囲を調整し、マスター画面では実行しない。パネルの寸法は外側のレイアウト要素で確保する。
