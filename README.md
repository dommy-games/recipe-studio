# Recipe Studio
ゲーム開発向けのレシピツリー・マスターデータ編集ツール。

## ローカル実行
`npm ci` → `npm run build` → `npm start`。http://localhost:3000
Node.js uses SQLite (data/workspace.sqlite by default; DATABASE_FILE overrides it). DATA_FILE points to the legacy JSON import source. Hosted Worker storage uses R2.

ローカルAPIは初期設定では localhost のみにバインドします。HOST で変更できます。APIキー認証は未実装のため、認証やアクセス制限なしでインターネットに公開しないでください。

ホスト固有のデプロイ設定は公開リポジトリに含めていません。`.openai/hosting.example.json` を参考に独自の設定を用意してください。

## 構成
- `src/`: React / React Flow の表示・入力、API クライアント
- `server/domain.js`: アイテム共有参照、数量、循環検証、再帰展開、原料集計
- `server/graph.js`: ドメインから表示用グラフ生成
- `server/exporter.js`: JSONata・JSON Schema 検証
- `server/presentation/graphql-api.js`: フロントエンドや将来のMCPから共用するGraphQL API
- `server/local.js`: ローカル用HTTPサーバー・SQLite
- `server/worker.js`: ホスト版 Worker

## API (GraphQL)

- POST /api/graphql
- GET /api/health
- Schema: `server/presentation/graphql-api.js`
- Client operations: `src/graphql/*.graphql`
- Query: workspace (revision, catalog, settings, derived graph and output).
- Mutations require expectedRevision; stale writes return REVISION_CONFLICT.
- Legacy REST endpoints are removed.
- Run `npm run codegen` to generate client types locally; generated files are not committed.

Example query:

```graphql
query {
  workspace {
    revision
    workspace { catalog { items { id name category } } }
  }
}
```

## UIデザインシステム (v0.2)
- shadcn/ui の公式 Radix Mira レジストリから Button / Input / Textarea / Badge / Dialog / Tabs を導入し、`src/components/ui/` にローカル管理。
- React Flow UI の公式 Base Node / Base Handle を `src/components/flow/` に導入。
- Tailwind CSS 4 と shadcn Neutral の `src/tokens.css` で配色を統一し、ライト・ダークモードを永続化。
- 左右および下部のパネルをリサイズ可能（ブラウザ内にサイズを保存）。
- UIロジックとGraphQL APIの境界は維持。追加の防御としてブラウザのクロスオリジン書き込みを拒否し、ホスト版は所有者のみのSitesアクセス制御を使用する。R2未設定の場合はAPIエラーとし、データをメモリ保存で代替しない。

公式コンポーネントのライセンスは `licenses/` を参照。MCP等の外部クライアント向け専用APIキー認証は別途実装が必要です。

## 開発規約

[AGENTS.md](AGENTS.md) を工程別ガイドの索引として使用します。UI実装では [UI実装規約](docs/engineering/ui.md) に従い、独自CSSは原則禁止、shadcn/ui Mira＋React Flow UI＋Tailwind標準ユーティリティを優先します。CSS規約は `npm test` で検証します。

## アイテムマスター

起動時のアイテムマスター画面から検索、カテゴリ絞り込み、ソート、ページング、作成、編集、削除ができます。行選択によるカテゴリ一括変更・一括削除も利用できます。各行の「レシピ」で対象アイテムのレシピエディタを開きます。アイテムIDの変更は対象外です。

GraphQL: createItem (preserveRoot: true), updateItem, updateItemCategories, deleteItems.
