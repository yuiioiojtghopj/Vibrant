"""MySQL persistence. Runtime never falls back to SQLite."""
from pathlib import Path
from contextlib import contextmanager
import json, os, re
import pymysql

ROOT=Path(__file__).resolve().parent

def config():
    p=ROOT/'mysql.local.json'
    cfg=json.loads(p.read_text(encoding='utf-8-sig')) if p.exists() else {}
    result={'host':os.environ.get('MYSQL_HOST',cfg.get('host','127.0.0.1')),'port':int(os.environ.get('MYSQL_PORT',cfg.get('port',3306))),'user':os.environ.get('MYSQL_USER',cfg.get('user','root')),'database':os.environ.get('MYSQL_DATABASE',cfg.get('database','stride_fitness'))}
    password=os.environ.get('MYSQL_PASSWORD')
    if password is None:
        password_file=os.environ.get('MYSQL_PASSWORD_FILE',cfg.get('password_file'))
        if password_file:password=Path(password_file).read_text(encoding='utf-8-sig').strip()
        else:password=cfg.get('password','')
    result['password']=password
    if not re.fullmatch(r'[A-Za-z0-9_]{1,64}',result['database']):raise ValueError('数据库名称格式不正确。')
    return result

class Row(dict):
    def __getitem__(self,key):
        return list(self.values())[key] if isinstance(key,int) else super().__getitem__(key)

class Cursor:
    def __init__(self,cursor):self.cursor=cursor;self.rowcount=cursor.rowcount;self.lastrowid=cursor.lastrowid
    def fetchone(self):
        r=self.cursor.fetchone();return Row(r) if r is not None else None
    def fetchall(self):return [Row(r) for r in self.cursor.fetchall()]

class Connection:
    def __init__(self,conn,name):self.conn=conn;self.name=name;self.locked=False
    def execute(self,sql,args=()):
        if sql=='BEGIN IMMEDIATE':
            c=self.conn.cursor();c.execute('SELECT GET_LOCK(%s,10) AS ok',(self.name+':auth',))
            if c.fetchone()['ok']!=1:raise RuntimeError('账号服务繁忙，请稍后重试。')
            self.locked=True;self.conn.begin();return Cursor(c)
        sql=sql.replace('INSERT OR IGNORE','INSERT IGNORE').replace('?','%s')
        c=self.conn.cursor();c.execute(sql,args);return Cursor(c)

class Database:
    def __init__(self,settings=None,create=True):
        self.settings=settings or config()
        if create:
            cfg={**self.settings};name=cfg.pop('database')
            with pymysql.connect(**cfg,charset='utf8mb4',connect_timeout=8,autocommit=True) as conn:
                with conn.cursor() as c:c.execute(f'CREATE DATABASE IF NOT EXISTS `{name}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci')
    @contextmanager
    def transaction(self):
        conn=pymysql.connect(**self.settings,charset='utf8mb4',cursorclass=pymysql.cursors.DictCursor,connect_timeout=8,read_timeout=20,write_timeout=20,autocommit=False)
        wrapper=Connection(conn,self.settings['database'])
        try:
            yield wrapper
            conn.commit()
        except Exception:
            conn.rollback();raise
        finally:
            if wrapper.locked:
                with conn.cursor() as c:c.execute('SELECT RELEASE_LOCK(%s)',(wrapper.name+':auth',))
            conn.close()
    def schema(self,sql):
        with self.transaction() as db:
            for statement in sql.split(';'):
                if statement.strip():db.execute(statement)

AUTH_SCHEMA='''
CREATE TABLE IF NOT EXISTS settings(name VARCHAR(64) PRIMARY KEY,value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS users(id VARCHAR(64) PRIMARY KEY,email VARCHAR(254) UNIQUE NOT NULL,created DOUBLE NOT NULL,state LONGTEXT NULL,version INT NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS challenges(id VARCHAR(64) PRIMARY KEY,email VARCHAR(254) NOT NULL,ip VARCHAR(64) NOT NULL,digest CHAR(64) NOT NULL,created DOUBLE NOT NULL,expires DOUBLE NOT NULL,attempts INT NOT NULL DEFAULT 0,status VARCHAR(20) NOT NULL,INDEX challenges_email_time(email,created),INDEX challenges_ip_time(ip,created));
CREATE TABLE IF NOT EXISTS sessions(digest CHAR(64) PRIMARY KEY,user_id VARCHAR(64) NOT NULL,expires DOUBLE NOT NULL,INDEX sessions_user(user_id));
CREATE TABLE IF NOT EXISTS verify_events(id BIGINT AUTO_INCREMENT PRIMARY KEY,ip VARCHAR(64) NOT NULL,created DOUBLE NOT NULL,INDEX verify_ip_time(ip,created));
'''

FITNESS_SCHEMA='''
CREATE TABLE IF NOT EXISTS fitness_profiles(user_id VARCHAR(64) PRIMARY KEY,data LONGTEXT NOT NULL,revision INT NOT NULL DEFAULT 1,hold_reason TEXT NULL,updated DOUBLE NOT NULL);
CREATE TABLE IF NOT EXISTS profile_history(id BIGINT AUTO_INCREMENT PRIMARY KEY,user_id VARCHAR(64) NOT NULL,data LONGTEXT NOT NULL,created DOUBLE NOT NULL,INDEX profile_user_time(user_id,created));
CREATE TABLE IF NOT EXISTS fitness_plans(id VARCHAR(64) PRIMARY KEY,user_id VARCHAR(64) NOT NULL,version INT NOT NULL,profile_revision INT NOT NULL,status VARCHAR(24) NOT NULL,data LONGTEXT NOT NULL,created DOUBLE NOT NULL,source_session VARCHAR(64) NULL,UNIQUE KEY plan_session(source_session),INDEX plan_user_time(user_id,created));
CREATE TABLE IF NOT EXISTS training_sessions(id VARCHAR(64) PRIMARY KEY,user_id VARCHAR(64) NOT NULL,plan_id VARCHAR(64) NOT NULL,status VARCHAR(24) NOT NULL,snapshot LONGTEXT NOT NULL,progress LONGTEXT NOT NULL,feedback LONGTEXT NULL,started DOUBLE NOT NULL,finished DOUBLE NULL,INDEX training_user_time(user_id,started));
CREATE TABLE IF NOT EXISTS plan_updates(id VARCHAR(64) PRIMARY KEY,user_id VARCHAR(64) NOT NULL,session_id VARCHAR(64) NOT NULL UNIQUE,status VARCHAR(24) NOT NULL,error TEXT NULL,plan_id VARCHAR(64) NULL,created DOUBLE NOT NULL,updated DOUBLE NOT NULL);
CREATE TABLE IF NOT EXISTS fitness_tests(id VARCHAR(64) PRIMARY KEY,user_id VARCHAR(64) NOT NULL,kind VARCHAR(32) NOT NULL,value DOUBLE NOT NULL,unit VARCHAR(20) NOT NULL,test_date DATE NOT NULL,source VARCHAR(32) NOT NULL,created DOUBLE NOT NULL,UNIQUE KEY test_user_day(user_id,kind,test_date));
CREATE TABLE IF NOT EXISTS meal_logs(id VARCHAR(64) PRIMARY KEY,user_id VARCHAR(64) NOT NULL,log_date DATE NOT NULL,slot VARCHAR(20) NOT NULL,status VARCHAR(20) NOT NULL,note VARCHAR(400) NOT NULL,created DOUBLE NOT NULL,UNIQUE KEY meal_user_slot(user_id,log_date,slot));
CREATE TABLE IF NOT EXISTS coach_messages(id BIGINT AUTO_INCREMENT PRIMARY KEY,user_id VARCHAR(64) NOT NULL,role VARCHAR(16) NOT NULL,content TEXT NOT NULL,created DOUBLE NOT NULL,INDEX message_user_time(user_id,created));
CREATE TABLE IF NOT EXISTS user_preferences(user_id VARCHAR(64) PRIMARY KEY,data TEXT NOT NULL);
'''
