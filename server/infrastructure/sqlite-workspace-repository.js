import {DatabaseSync} from "node:sqlite";
import {RevisionConflict} from "../application/workspace-repository.js";

export class SqliteWorkspaceRepository {
  constructor(filename){
    this.db=new DatabaseSync(filename);
    this.db.exec("PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS workspace (id INTEGER PRIMARY KEY CHECK(id=1), revision TEXT NOT NULL, body TEXT NOT NULL)");
  }
  async read(){
    const row=this.db.prepare("SELECT revision, body FROM workspace WHERE id=1").get();
    return row?{revision:row.revision,workspace:JSON.parse(row.body)}:{revision:"initial",workspace:null};
  }
  async compareAndSwap(workspace,expectedRevision){
    const revision=crypto.randomUUID(), body=JSON.stringify(workspace);
    const result=expectedRevision==="initial"
      ?this.db.prepare("INSERT INTO workspace(id,revision,body) VALUES(1,?,?) ON CONFLICT(id) DO NOTHING").run(revision,body)
      :this.db.prepare("UPDATE workspace SET revision=?,body=? WHERE id=1 AND revision=?").run(revision,body,expectedRevision);
    if(Number(result.changes)!==1)throw new RevisionConflict();
    return {revision,workspace:JSON.parse(body)};
  }
  close(){this.db.close();}
}
