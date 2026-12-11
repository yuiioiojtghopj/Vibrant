"""Isolated browser QA harness. Not imported by the application."""
import secrets,threading,json,pymysql,urllib.request
from pathlib import Path
from unittest.mock import patch
from database import Database,config
from auth import AuthStore
from fitness import FitnessStore
from test_fitness import RAW
import server

if __name__=='__main__':
    fixture=Path(__file__).parent/'data'/'qa-pose.jpg'
    if not fixture.exists():
        fixture.parent.mkdir(parents=True,exist_ok=True)
        with urllib.request.urlopen('https://storage.googleapis.com/mediapipe-assets/pose.jpg',timeout=30) as response:fixture.write_bytes(response.read())
    settings={**config(),'database':'stride_browser_'+secrets.token_hex(6)};db=Database(settings)
    with patch('database.Database',return_value=db):server.AUTH=AuthStore(mailer=lambda *_:None)
    server.FITNESS=FitnessStore(db,model=lambda _:RAW)
    server.PORT=8766;server.ORIGIN='http://127.0.0.1:8766'
    original=server.Handler.do_GET
    def get(self):
        if self.path=='/qa-pose.jpg':return self.send_data(200,(Path(__file__).parent/'data'/'qa-pose.jpg').read_bytes(),'image/jpeg')
        return original(self)
    server.Handler.do_GET=get
    http=server.ThreadingHTTPServer(('127.0.0.1',8766),server.Handler)
    print('QA isolated MySQL server on 8766',flush=True)
    try:
        with patch('auth.secrets.randbelow',return_value=830571):http.serve_forever()
    except KeyboardInterrupt:pass
    finally:
        http.server_close();server.FITNESS.pool.shutdown(wait=True)
        cfg={**settings};name=cfg.pop('database');assert name.startswith('stride_browser_') and len(name)==27
        with pymysql.connect(**cfg,autocommit=True) as c:
            with c.cursor() as cursor:cursor.execute('DROP DATABASE `'+name+'`')
