# 設計とAPI

- UI (`src/`): APIから取得したプロジェクト、レシピツリー、集計・検証・出力を表示し、ユーザー操作をRESTコマンドとして送信する。
- ドメイン (`server/domain.js`, `server/graph.js`): 共有参照、数量、再帰展開、循環検証、配置の正本。
- 出力 (`server/exporter.js`): JSON Schema・JSONata・出力変換。
- API (`server/api.js`): UI・将来のMCPで共有するインターフェース。契約は `GET /api/openapi.json` と README を参照。
- 永続化 (`server/local.js`, `server/worker.js`): ローカルファイル / ホスト側R2。UI実装の都合でAPI契約や保存先を変更しない。認証・アクセス制御を弱めない。
