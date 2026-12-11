"""Email OTP authentication and account-owned storage for the local prototype."""
from pathlib import Path
from email.message import EmailMessage
from email.utils import formatdate, make_msgid
import hashlib, hmac, json, os, re, secrets, smtplib, sqlite3, ssl, time
from contextlib import contextmanager

ROOT = Path(__file__).resolve().parent
OTP_TTL = 300
RESEND_SECONDS = 60
SESSION_TTL = 7 * 24 * 3600

class AuthError(Exception):
    def __init__(self, message, status=400, retry_after=None):
        super().__init__(message)
        self.status, self.retry_after = status, retry_after

def normalize_email(value):
    if not isinstance(value,str): raise AuthError('请输入有效的邮箱地址。')
    value=value.strip().lower()
    if len(value)>254 or not re.fullmatch(r"[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+",value):
        raise AuthError('请输入有效的邮箱地址。')
    local=value.split('@')[0]
    if len(local)>64 or local.startswith('.') or local.endswith('.') or '..' in local:
        raise AuthError('请输入有效的邮箱地址。')
    return value

def smtp_settings():
    cfg={}
    config_path=ROOT/'mail.local.json'
    if config_path.exists(): cfg=json.loads(config_path.read_text(encoding='utf-8'))
    sender=os.environ.get('QQ_SMTP_USER') or cfg.get('sender','')
    try: sender=normalize_email(sender)
    except AuthError: raise AuthError('邮件服务尚未配置发件邮箱。',503)
    code=os.environ.get('QQ_SMTP_AUTH_CODE')
    if not code:
        path=Path(os.environ.get('QQ_SMTP_AUTH_FILE',str(Path.home()/'Desktop'/'111.txt')))
        try: lines=path.read_text(encoding='utf-8-sig').splitlines()
        except OSError: raise AuthError('邮件服务无法读取授权码文件。',503)
        candidates=[s.strip() for s in lines if re.fullmatch(r'[A-Za-z]{16}',s.strip())]
        if len(candidates)!=1: raise AuthError('邮件授权码格式不正确，请检查后端配置。',503)
        code=candidates[0]
    if not re.fullmatch(r'[A-Za-z]{16}',code): raise AuthError('邮件授权码格式不正确。',503)
    return sender,code

def send_otp(email, code):
    sender,password=smtp_settings()
    message=EmailMessage()
    message['Subject']='【跃动 STRIDE】邮箱登录验证码'
    message['From']=f'跃动 STRIDE <{sender}>'
    message['To']=email
    message['Date']=formatdate(localtime=False)
    message['Message-ID']=make_msgid(domain=sender.split('@')[1])
    message.set_content(f'你的跃动 STRIDE 登录验证码为：{code}\n验证码 5 分钟内有效，仅可使用一次。\n请勿向他人提供验证码。如非本人操作，请忽略此邮件。\n跃动 · 让每一次行动，都有反馈。')
    message.add_alternative(f'''<html lang="zh-CN"><body style="margin:0;background:#101510;padding:32px;font-family:Arial,Microsoft YaHei,sans-serif;color:#f6f6ee"><div style="max-width:480px;margin:auto;background:#1a211b;padding:36px;border-radius:20px"><p style="color:#ffb774;letter-spacing:3px;font-weight:bold">STRIDE / 跃动</p><h1 style="font-size:26px">你的下一次进步，从这里开始。</h1><p style="color:#b3bdaf">输入验证码，进入你的训练空间。</p><div style="font-size:36px;letter-spacing:10px;background:#ffb774;color:#182116;border-radius:12px;padding:20px;text-align:center;font-weight:bold">{code}</div><p style="color:#b3bdaf;line-height:1.8">5 分钟内有效 · 仅限使用一次<br>请勿向他人提供验证码。如非本人操作，请忽略此邮件。</p></div></body></html>''',subtype='html')
    client=None
    try:
        client=smtplib.SMTP_SSL('smtp.qq.com',465,timeout=25,context=ssl.create_default_context())
        client.login(sender,password)
        refused=client.send_message(message)
        if refused: raise AuthError('邮箱暂时无法接收验证码，请核对邮箱后重试。',502)
    except smtplib.SMTPAuthenticationError:
        raise AuthError('发件邮箱认证失败，请检查 SMTP 服务与授权码。',503)
    except (smtplib.SMTPException,OSError):
        raise AuthError('验证码发送失败，请稍后重试。',503)
    finally:
        if client:
            try: client.quit()
            except (smtplib.SMTPException,OSError): client.close()

class AuthStore:
    def __init__(self,path=None,mailer=send_otp,clock=time.time):
        self.mysql=None
        if path is None:
            from database import Database,AUTH_SCHEMA
            self.mysql=Database();self.mysql.schema(AUTH_SCHEMA)
            self.path=None
        else:
            self.path=Path(path);self.path.parent.mkdir(parents=True,exist_ok=True)
        self.mailer,self.clock=mailer,clock
        with self.db() as db:
            if self.mysql is None:db.executescript('''
              CREATE TABLE IF NOT EXISTS settings (name TEXT PRIMARY KEY, value TEXT NOT NULL);
              CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,created REAL NOT NULL,state TEXT NOT NULL DEFAULT '{}',version INTEGER NOT NULL DEFAULT 0);
              CREATE TABLE IF NOT EXISTS challenges (id TEXT PRIMARY KEY,email TEXT NOT NULL,ip TEXT NOT NULL,digest TEXT NOT NULL,created REAL NOT NULL,expires REAL NOT NULL,attempts INTEGER NOT NULL DEFAULT 0,status TEXT NOT NULL);
              CREATE INDEX IF NOT EXISTS challenges_email_time ON challenges(email,created);
              CREATE TABLE IF NOT EXISTS sessions (digest TEXT PRIMARY KEY,user_id TEXT NOT NULL,expires REAL NOT NULL);
              CREATE TABLE IF NOT EXISTS verify_events (ip TEXT NOT NULL,created REAL NOT NULL);
            ''')
            db.execute('INSERT OR IGNORE INTO settings VALUES (?,?)',('otp_pepper',secrets.token_hex(32)))
            self.pepper=bytes.fromhex(db.execute('SELECT value FROM settings WHERE name=?',('otp_pepper',)).fetchone()[0])
    @contextmanager
    def db(self):
        if self.mysql is not None:
            with self.mysql.transaction() as db:yield db
            return
        db=sqlite3.connect(self.path,timeout=10)
        db.row_factory=sqlite3.Row
        try:
            with db: yield db
        finally: db.close()
    def digest(self,email,challenge,code):
        return hmac.new(self.pepper,(email+'|'+challenge+'|'+code).encode(),hashlib.sha256).hexdigest()
    def request_code(self,email,ip):
        email=normalize_email(email);now=self.clock()
        challenge=secrets.token_urlsafe(24);code=f'{secrets.randbelow(1000000):06d}'
        with self.db() as db:
            db.execute('BEGIN IMMEDIATE')
            db.execute('DELETE FROM challenges WHERE created<?',(now-86400,))
            db.execute('DELETE FROM verify_events WHERE created<?',(now-300,))
            db.execute('DELETE FROM sessions WHERE expires<?',(now,))
            last=db.execute('SELECT created FROM challenges WHERE email=? ORDER BY created DESC LIMIT 1',(email,)).fetchone()
            if last and now-last['created']<RESEND_SECONDS:
                raise AuthError('发送过于频繁，请等待倒计时结束。',429,max(1,int(RESEND_SECONDS-(now-last['created']))))
            count=db.execute('SELECT COUNT(*) FROM challenges WHERE email=? AND created>?',(email,now-3600)).fetchone()[0]
            total=db.execute('SELECT COUNT(*) FROM challenges WHERE ip=? AND created>?',(ip,now-3600)).fetchone()[0]
            if count>=5 or total>=20: raise AuthError('验证码请求较多，请一小时后再试。',429,3600)
            db.execute("UPDATE challenges SET status='replaced' WHERE email=? AND status IN ('sent','pending')",(email,))
            db.execute('INSERT INTO challenges(id,email,ip,digest,created,expires,status) VALUES(?,?,?,?,?,?,?)',(challenge,email,ip,self.digest(email,challenge,code),now,now+OTP_TTL,'pending'))
        try: self.mailer(email,code)
        except Exception:
            with self.db() as db: db.execute("UPDATE challenges SET status='failed' WHERE id=?",(challenge,))
            raise
        with self.db() as db: db.execute("UPDATE challenges SET status='sent' WHERE id=? AND status='pending'",(challenge,))
        return {'challenge_id':challenge,'expires_in':OTP_TTL,'retry_after':RESEND_SECONDS,'message':'验证码已发送，请查收邮箱。'}
    def verify(self,email,challenge,code,ip):
        email=normalize_email(email)
        if not isinstance(challenge,str) or len(challenge)>100 or not isinstance(code,str) or not re.fullmatch(r'[0-9]{6}',code):
            raise AuthError('请输入完整的 6 位验证码。')
        now=self.clock();failure=None;result=None
        with self.db() as db:
            db.execute('BEGIN IMMEDIATE')
            count=db.execute('SELECT COUNT(*) FROM verify_events WHERE ip=? AND created>?',(ip,now-300)).fetchone()[0]
            if count>=30: raise AuthError('验证尝试过于频繁，请稍后再试。',429,300)
            db.execute('INSERT INTO verify_events(ip,created) VALUES(?,?)',(ip,now))
            row=db.execute('SELECT * FROM challenges WHERE id=? AND email=?',(challenge,email)).fetchone()
            if not row or row['status']!='sent' or row['expires']<=now or row['attempts']>=5:
                failure=AuthError('验证码已失效或已使用，请重新获取。')
            elif not hmac.compare_digest(row['digest'],self.digest(email,challenge,code)):
                db.execute("UPDATE challenges SET status=CASE WHEN attempts+1>=5 THEN 'locked' ELSE status END,attempts=attempts+1 WHERE id=?",(challenge,))
                failure=AuthError('验证码不正确，请重试。' if row['attempts']<4 else '验证次数已达上限，请重新获取验证码。')
            else:
                db.execute("UPDATE challenges SET status='used' WHERE id=?",(challenge,))
                user=db.execute('SELECT id,email FROM users WHERE email=?',(email,)).fetchone()
                created=not bool(user)
                if not user:
                    uid=secrets.token_hex(16)
                    db.execute('INSERT INTO users(id,email,created) VALUES(?,?,?)',(uid,email,now))
                    user={'id':uid,'email':email}
                token=secrets.token_urlsafe(32)
                db.execute('INSERT INTO sessions VALUES(?,?,?)',(hashlib.sha256(token.encode()).hexdigest(),user['id'],now+SESSION_TTL))
                result={'token':token,'user':dict(user),'new_account':created}
        if failure: raise failure
        return result
    def session(self,token):
        if not isinstance(token,str) or not 20<=len(token)<=128: return None
        with self.db() as db:
            row=db.execute('SELECT u.id,u.email FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.digest=? AND s.expires>?',(hashlib.sha256(token.encode()).hexdigest(),self.clock())).fetchone()
            return dict(row) if row else None
    def logout(self,token):
        if token:
            with self.db() as db: db.execute('DELETE FROM sessions WHERE digest=?',(hashlib.sha256(token.encode()).hexdigest(),))
    def load_state(self,uid):
        with self.db() as db: row=db.execute('SELECT state,version FROM users WHERE id=?',(uid,)).fetchone()
        return {'state':json.loads(row['state'] or '{}'),'version':row['version']}
    def save_state(self,uid,state,version):
        if not isinstance(state,dict) or set(state)-{'app','ai'} or any(v is not None and not isinstance(v,dict) for v in state.values()):
            raise AuthError('档案格式不正确。')
        if type(version)!=int: raise AuthError('档案版本不正确。')
        payload=json.dumps(state,ensure_ascii=False)
        if len(payload.encode())>180000: raise AuthError('档案内容过大，请精简对话记录。',413)
        with self.db() as db:
            cursor=db.execute('UPDATE users SET state=?,version=version+1 WHERE id=? AND version=?',(payload,uid,version))
            if cursor.rowcount!=1: raise AuthError('档案已在其他窗口更新，请刷新后继续。',409)
        return {'version':version+1}
