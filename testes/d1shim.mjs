// Shim mínimo de D1 sobre SQLite (node:sqlite). batch() roda em transação, como o D1.
import { DatabaseSync } from "node:sqlite";
class S {
  constructor(db, sql, args = []) { this.db = db; this.sql = sql; this.args = args; }
  bind(...a) { return new S(this.db, this.sql, a); }
  async run() {
    const r = this.db.prepare(this.sql).run(...this.args);
    return { success: true, results: [], meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } };
  }
  async first() { const row = this.db.prepare(this.sql).get(...this.args); return row ?? null; }
  async all() { return { results: this.db.prepare(this.sql).all(...this.args), success: true }; }
}
export function makeD1(file) {
  const db = new DatabaseSync(file);
  return {
    raw: db,
    prepare: (sql) => new S(db, sql, []),
    async batch(list) {
      db.exec("BEGIN");
      try { const out = []; for (const s of list) out.push(await s.run()); db.exec("COMMIT"); return out; }
      catch (e) { db.exec("ROLLBACK"); throw e; }
    },
  };
}
