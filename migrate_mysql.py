"""Idempotent one-time import. Never deletes or rewrites the SQLite source."""
from pathlib import Path
import sqlite3,json,time
from database import Database,AUTH_SCHEMA,FITNESS_SCHEMA

def migrate(source=None,database=None):
    source=Path(source or Path(__file__).parent/'data'/'stride.sqlite3')
    target=database or Database();target.schema(AUTH_SCHEMA);target.schema(FITNESS_SCHEMA)
    if not source.exists():return {'status':'new_database','users':0}
    with target.transaction() as db:
        marker=db.execute("SELECT value FROM settings WHERE name='sqlite_import_v1'").fetchone()
        if marker:return {'status':'already_imported',**json.loads(marker['value'])}
        if db.execute('SELECT COUNT(*) AS n FROM users').fetchone()['n']:
            raise RuntimeError('目标库已有账号，未自动覆盖。请检查数据库名称。')
        with sqlite3.connect(source.as_uri()+'?mode=ro',uri=True) as old:
            old.row_factory=sqlite3.Row
            tables={r[0] for r in old.execute("SELECT name FROM sqlite_master WHERE type='table'")}
            counts={}
            for table in ['settings','users','challenges','sessions','verify_events']:
                if table not in tables:continue
                rows=old.execute('SELECT * FROM '+table).fetchall();counts[table]=len(rows)
                for row in rows:
                    cols=list(row.keys());values=tuple(row)
                    if table=='settings':
                        db.execute('INSERT INTO settings(name,value) VALUES(?,?) ON DUPLICATE KEY UPDATE value=VALUES(value)',values)
                    else:db.execute('INSERT INTO '+table+'('+','.join(cols)+') VALUES('+','.join('?' for _ in cols)+')',values)
            # Legacy state remains in users.state as an archive; simulated records do not enter real training tables.
            counts['imported_at']=int(time.time())
            db.execute('INSERT INTO settings(name,value) VALUES(?,?)',('sqlite_import_v1',json.dumps(counts)))
    return {'status':'imported',**counts}

if __name__=='__main__':print(json.dumps(migrate(),ensure_ascii=False))
