# Recipe Studio
ゲーム開発向けのレシピツリー・マスターデータ編集ツール。

## ローカル実行
`npm ci` → `npm run build` → `npm start`。http://localhost:3000
Node.js バックエンドが `data/project.json` に保存します（DATA_FILE で変更可）。
ホスト版は Worker + R2 のプロジェクトJSON永続化を使用します。

ローカルAPIは初期設定では localhost のみにバインドします。HOST で変更できます。APIキー認証は未実装のため、認証やアクセス制限なしでインターネットに公開しないでください。

ホスト固有のデプロイ設定は公開リポジトリに含めていません。`.openai/hosting.example.json` を参考に独自の設定を用意してください。

## 構成
- `src/`: React / React Flow の表示・入力、API クライアント
- `server/domain.js`: アイテム共有参照、数量、循環検証、再帰展開、原料集計
- `server/graph.js`: ドメインから表示用グラフ生成
- `server/exporter.js`: JSONata・JSON Schema 検証
- `server/api.js`: フロントエンドや将来のMCPから共用するREST API
- `server/local.js`: ローカル用HTTPサーバー・ファイル永続化
- `server/worker.js`: ホスト版 Worker

## API
OpenAPI: `GET /api/openapi.json`
- GET /api/project : プロジェクト・ツリー・集計・出力・検証結果
- GET /api/items : マスター一覧
- GET /api/items/{id} : 個別マスター
- GET /api/tree?root=steel_sword : 再帰展開
- GET /api/materials?root=steel_sword : 原材料集計（生産数按分）
- GET /api/export?mode=flat : flat/tree/total/custom
- POST /api/commands : 変更コマンド（JSON）
  - {"action":"addIngredient","parent":"steel_sword","child":"wood","quantity":1}
  - {"action":"setQuantity","parent":"steel_sword","child":"wood","quantity":2}
  - {"action":"removeIngredient","parent":"steel_sword","child":"wood"}
  - {"action":"addItem","item":{"id":"new_item","name":"新規","category":"material"}}
  - {"action":"updateItem","id":"new_item","patch":{"name":"新しい名称"}}
  - {"action":"deleteItem","id":"new_item"}
  - {"action":"setRoot","id":"steel_sword"}
  - {"action":"configureExport","mode":"custom","expression":"$"}
  - {"action":"replace","project":{...}}

MCPサーバーは未実装。上記HTTP APIを呼ぶツールとして追加可能。
試作版は単一プロジェクト、ホスト側のアクセス制御を利用し、専用APIキー管理は未実装です。

## UIデザインシステム (v0.2)
- shadcn/ui の公式 Radix Mira レジストリから Button / Input / Textarea / Badge / Dialog / Tabs を導入し、`src/components/ui/` にローカル管理。
- React Flow UI の公式 Base Node / Base Handle を `src/components/flow/` に導入。
- Tailwind CSS 4 と shadcn Neutral の `src/tokens.css` で配色を統一し、ライト・ダークモードを永続化。
- 左右および下部のパネルをリサイズ可能（ブラウザ内にサイズを保存）。
- UIロジックとREST APIの境界は維持。追加の防御としてブラウザのクロスオリジン書き込みを拒否し、ホスト版は所有者のみのSitesアクセス制御を使用する。R2未設定の場合はAPIエラーとし、データをメモリ保存で代替しない。

公式コンポーネントのライセンスは `licenses/` を参照。MCP等の外部クライアント向け専用APIキー認証は別途実装が必要です。

## 開発規約

[AGENTS.md](AGENTS.md) を工程別ガイドの索引として使用します。UI実装では [UI実装規約](docs/engineering/ui.md) に従い、独自CSSは原則禁止、shadcn/ui Mira＋React Flow UI＋Tailwind標準ユーティリティを優先します。CSS規約は `npm test` で検証します。

## アイテムマスター

起動時のアイテムマスター画面から検索、カテゴリ絞り込み、ソート、ページング、作成、編集、削除ができます。行選択によるカテゴリ一括変更・一括削除も利用できます。各行の「レシピ」で対象アイテムのレシピエディタを開きます。アイテムIDの変更は対象外です。

追加のRESTコマンド（既存 `POST /api/commands`）:
- `{"action":"bulkSetCategory","ids":["iron_ore","coal"],"category":"material"}`
- `{"action":"bulkDeleteItems","ids":["fiber","copper_ore"]}` — 他レシピからの参照も削除。最後の1件は削除できません。
- マスターから `addItem` を送信するとき `"preserveRoot":true` を指定すると、現在のレシピルートを維持します。
