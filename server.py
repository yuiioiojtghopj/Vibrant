"""Local MySQL application: authenticated fitness APIs and offline pose assets."""
from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
from http.cookies import SimpleCookie
from urllib.parse import urlsplit,unquote
from pathlib import Path
import json,os,mimetypes
from auth import AuthStore,AuthError,SESSION_TTL,smtp_settings
from fitness import FitnessStore
from fitness_rules import RuleError
from ai_service import read_key
ROOT=Path(__file__).resolve().parent
PORT=int(os.environ.get('STRIDE_PORT','8765'))
ORIGIN=f'http://127.0.0.1:{PORT}'
AUTH=None
FITNESS=None
def initialize():
    global AUTH,FITNESS
    AUTH=AuthStore();FITNESS=FitnessStore(AUTH.mysql);FITNESS.resume_jobs()
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def send_data(self,status,body,ctype='application/json; charset=utf-8',headers=None):
        data=body if isinstance(body,bytes) else json.dumps(body,ensure_ascii=False,default=str).encode()
        self.send_response(status);self.send_header('Content-Type',ctype);self.send_header('Content-Length',str(len(data)))
        self.send_header('Cache-Control','no-store');self.send_header('X-Content-Type-Options','nosniff');self.send_header('Referrer-Policy','no-referrer')
        self.send_header('Permissions-Policy','camera=(self), microphone=(), geolocation=()')
        self.send_header('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; worker-src 'self' blob:; media-src 'self' blob:; frame-ancestors 'none'")
        for k,v in (headers or {}).items():self.send_header(k,v)
        try:
            self.end_headers();self.wfile.write(data)
        except (BrokenPipeError,ConnectionResetError,ConnectionAbortedError):pass
    def trusted(self):return self.headers.get('Host')==f'127.0.0.1:{PORT}'
    def token(self):
        try:
            c=SimpleCookie(self.headers.get('Cookie',''));return c['stride_session'].value if 'stride_session' in c else None
        except Exception:return None
    def user(self):
        user=AUTH.session(self.token())
        if not user:raise AuthError('登录已过期，请重新登录。',401)
        return user
    def error(self,e):
        body={'error':str(e)}
        if getattr(e,'retry_after',None):body['retry_after']=e.retry_after
        if getattr(e,'details',None):body['details']=e.details
        self.send_data(e.status,body)
    def do_GET(self):
        if not self.trusted():return self.send_data(403,{'error':'不支持的访问来源。'})
        path=unquote(urlsplit(self.path).path)
        try:
            if path=='/api/auth/me':return self.send_data(200,{'user':AUTH.session(self.token())})
            if path=='/api/auth/config':
                try:smtp_settings();configured=True
                except Exception:configured=False
                return self.send_data(200,{'mail_configured':configured})
            if path.startswith('/api/v1/'):
                user=self.user();uid=user['id']
                if path=='/api/v1/bootstrap':return self.send_data(200,{'user':user,**FITNESS.bootstrap(uid)})
                if path=='/api/v1/export':return self.send_data(200,FITNESS.export_csv(uid),'text/csv; charset=utf-8',{'Content-Disposition':'attachment; filename="stride-training.csv"'})
                return self.send_data(404,{'error':'接口不存在。'})
            if path in ['/app','/app.html']:
                try:self.user()
                except AuthError:return self.send_data(303,b'',headers={'Location':'/'})
                return self.send_data(200,(ROOT/'public/ui/index.html').read_bytes(),'text/html; charset=utf-8')
            if path in ['/api/state','/api/status','/api/chat']:
                self.user();return self.send_data(410,{'error':'旧版原型接口已升级，请刷新页面。'})
            files={'/':'login.html','/index.html':'login.html','/login':'login.html','/login.css':'login.css','/login.js':'login.js','/login-hero.png':'login-hero.png','/motivation.jpg':'motivation.jpg','/lucide.js':'lucide.js'}
            if path in files:p=ROOT/'public'/files[path]
            elif path.startswith(('/ui/assets/','/models/','/exercises/')):
                p=(ROOT/'public'/path.lstrip('/')).resolve();parent=(ROOT/'public'/('ui/assets' if path.startswith('/ui/') else 'exercises' if path.startswith('/exercises/') else 'models')).resolve()
                if not p.is_relative_to(parent) or p.suffix.lower() not in ['.js','.mjs','.wasm','.task','.css','.woff2','.svg','.gif','.json','.txt','.csv','.zip']:return self.send_data(404,{'error':'文件不存在。'})
            else:return self.send_data(404,{'error':'页面不存在。'})
            types={'.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm','.task':'application/octet-stream','.css':'text/css','.html':'text/html','.txt':'text/plain; charset=utf-8','.csv':'text/csv; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.gif':'image/gif','.zip':'application/zip'}
            return self.send_data(200,p.read_bytes(),types.get(p.suffix,mimetypes.guess_type(p.name)[0] or 'application/octet-stream'))
        except (AuthError,RuleError) as e:self.error(e)
        except FileNotFoundError:self.send_data(404,{'error':'资源尚未构建，请完成前端构建。'})
        except Exception:self.send_data(503,{'error':'本地数据库暂不可用，请检查 MySQL 服务。'})
    def do_POST(self):
        if not self.trusted() or self.headers.get('Origin')!=ORIGIN or self.headers.get('X-Stride-Client')!='local-ui':return self.send_data(403,{'error':'请求来源不受支持。'})
        if self.headers.get('Content-Type','').split(';')[0]!='application/json':return self.send_data(415,{'error':'请求格式不正确。'})
        try:
            size=int(self.headers.get('Content-Length','0'))
            if not 0<size<=48000:raise RuleError('请求内容过大。',413)
            body=json.loads(self.rfile.read(size))
            if not isinstance(body,dict):raise RuleError('请求格式不正确。')
            path=urlsplit(self.path).path
            if path=='/api/auth/request-code':return self.send_data(200,AUTH.request_code(body.get('email'),self.client_address[0]))
            if path=='/api/auth/verify':
                result=AUTH.verify(body.get('email'),body.get('challenge_id'),body.get('code'),self.client_address[0]);AUTH.logout(self.token());token=result.pop('token')
                return self.send_data(200,result,headers={'Set-Cookie':f'stride_session={token}; HttpOnly; SameSite=Strict; Path=/; Max-Age={SESSION_TTL}'})
            if path=='/api/auth/logout':
                AUTH.logout(self.token());return self.send_data(200,{'ok':True},headers={'Set-Cookie':'stride_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'})
            uid=self.user()['id']
            actions={
                '/api/v1/profile':lambda:FITNESS.save_profile(uid,body),
                '/api/v1/chat':lambda:FITNESS.chat(uid,body.get('message')),
                '/api/v1/plans/generate':lambda:FITNESS.generate_plan(uid,body.get('request','')),
                '/api/v1/plans/apply':lambda:FITNESS.apply_plan(uid,body.get('plan_id')),
                '/api/v1/training/start':lambda:FITNESS.start_session(uid,body.get('confirmed')),
                '/api/v1/training/checkpoint':lambda:FITNESS.checkpoint(uid,body.get('session_id'),body),
                '/api/v1/training/segment':lambda:FITNESS.finish_segment(uid,body.get('session_id'),body),
                '/api/v1/training/interrupt':lambda:FITNESS.interrupt(uid,body.get('session_id'),body.get('reason')),
                '/api/v1/training/feedback':lambda:FITNESS.feedback(uid,body.get('session_id'),body.get('feedback')),
                '/api/v1/updates/retry':lambda:FITNESS.retry_update(uid,body.get('update_id')),
                '/api/v1/tests':lambda:FITNESS.add_tests(uid,body.get('entries')),
                '/api/v1/meals':lambda:FITNESS.log_meal(uid,body),
                '/api/v1/preferences':lambda:FITNESS.preferences(uid,body),
            }
            if path not in actions:return self.send_data(404,{'error':'接口不存在。'})
            self.send_data(200,actions[path]())
        except (AuthError,RuleError) as e:self.error(e)
        except (ValueError,TypeError,KeyError,IndexError):self.send_data(422,{'error':'请求格式不正确，请核对输入。'})
        except Exception:self.send_data(503,{'error':'本地服务暂未完成请求，数据不会伪装为已保存，请稍后重试。'})
if __name__=='__main__':
    initialize();server=ThreadingHTTPServer(('127.0.0.1',PORT),Handler)
    print('Stride MySQL application: '+ORIGIN,flush=True)
    try:server.serve_forever()
    except KeyboardInterrupt:pass
    finally:server.server_close();FITNESS.pool.shutdown(wait=True)
