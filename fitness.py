from pathlib import Path
from datetime import date,datetime
from concurrent.futures import ThreadPoolExecutor
import csv,io,json,secrets,time,threading,math
from database import Database,FITNESS_SCHEMA
from fitness_rules import *
import ai_service

def dumps(x):return json.dumps(x,ensure_ascii=False,default=str)
def parse(x,fallback=None):return json.loads(x) if x else fallback
def uid():return secrets.token_hex(16)

class FitnessStore:
    def __init__(self,database=None,clock=time.time,model=None,workers=True):
        self.db=database or Database();self.db.schema(FITNESS_SCHEMA);self.clock=clock;self.model=model or ai_service.generate
        self.pool=ThreadPoolExecutor(max_workers=2,thread_name_prefix='stride-plan') if workers else None
        self.locks={};self.guard=threading.Lock()
    def user_lock(self,user_id):
        with self.guard:return self.locks.setdefault(user_id,threading.Lock())
    def rows(self,sql,args=()):
        with self.db.transaction() as db:return db.execute(sql,args).fetchall()
    def profile(self,user_id):
        rows=self.rows('SELECT * FROM fitness_profiles WHERE user_id=?',(user_id,))
        return {'data':parse(rows[0]['data'],{}),'revision':rows[0]['revision'],'hold_reason':rows[0]['hold_reason'],'updated':rows[0]['updated']} if rows else {'data':{},'revision':0,'hold_reason':None,'updated':None}
    def tests(self,user_id):
        return [{**dict(r),'test_date':str(r['test_date'])} for r in self.rows('SELECT * FROM fitness_tests WHERE user_id=? ORDER BY test_date DESC,created DESC LIMIT 100',(user_id,))]
    def plan(self,row):return {**parse(row['data'],{}),'id':row['id'],'version':row['version'],'profile_revision':row['profile_revision'],'status':row['status'],'created':row['created'],'source_session':row['source_session']} if row else None
    def plans(self,user_id):return [self.plan(r) for r in self.rows('SELECT * FROM fitness_plans WHERE user_id=? ORDER BY created DESC LIMIT 40',(user_id,))]
    def session_object(self,r):
        if not r:return None
        snapshot=parse(r['snapshot'],{});progress=parse(r['progress'],{});done=progress.get('done',[])
        total=sum(s['target']*(3 if s['unit']=='rep' else 1) for s in stages(snapshot))
        actual=sum(d.get('actual',0)*(3 if CATALOG['exercises'][d['id']]['unit']=='rep' else 1) for d in done)
        return {'id':r['id'],'plan_id':r['plan_id'],'status':r['status'],'plan':snapshot,'progress':progress,'feedback':parse(r['feedback']),'started':r['started'],'finished':r['finished'],'completion_rate':round(actual/total,3) if total else 0}
    def sessions(self,user_id):return [self.session_object(r) for r in self.rows('SELECT * FROM training_sessions WHERE user_id=? ORDER BY started DESC LIMIT 100',(user_id,))]
    def session(self,user_id,session_id):
        rows=self.rows('SELECT * FROM training_sessions WHERE id=? AND user_id=?',(session_id,user_id))
        if not rows:raise RuleError('没有找到属于当前账号的训练。',404)
        return self.session_object(rows[0])
    def jobs(self,user_id):return [dict(r) for r in self.rows('SELECT * FROM plan_updates WHERE user_id=? ORDER BY created DESC LIMIT 12',(user_id,))]
    def meals(self,user_id):return [{**dict(r),'log_date':str(r['log_date'])} for r in self.rows('SELECT * FROM meal_logs WHERE user_id=? ORDER BY log_date DESC,created DESC LIMIT 45',(user_id,))]
    def messages(self,user_id):return [dict(r) for r in reversed(self.rows('SELECT role,content,created FROM coach_messages WHERE user_id=? ORDER BY id DESC LIMIT 40',(user_id,)))]
    def active_session(self,user_id):return next((s for s in self.sessions(user_id) if s['status'] in ['active','awaiting_feedback']),None)
    def active_plan(self,user_id):return next((p for p in self.plans(user_id) if p['status']=='active'),None)
    def bootstrap(self,user_id):
        profile=self.profile(user_id);tests=self.tests(user_id);records=self.sessions(user_id);plans=self.plans(user_id)
        preferences=self.rows('SELECT data FROM user_preferences WHERE user_id=?',(user_id,))
        return {'profile':profile,'validation':validate_profile(profile['data'],tests,profile['hold_reason']),'plans':plans,'sessions':records,'tests':tests,'meal_logs':self.meals(user_id),'messages':self.messages(user_id),'updates':self.jobs(user_id),'catalog':CATALOG,'test_types':TESTS,'preferences':parse(preferences[0]['data'],{}) if preferences else {},'server_time':self.clock(),'today':today(self.clock()),'database':'MySQL'}
    def save_profile(self,user_id,body):
        data=sanitize_profile(body.get('profile'));now=self.clock()
        with self.user_lock(user_id),self.db.transaction() as db:
            db.execute('SELECT id FROM users WHERE id=? FOR UPDATE',(user_id,))
            if self.active_session(user_id):raise RuleError('训练进行中或等待整次反馈，暂不修改档案。',409)
            old=db.execute('SELECT * FROM fitness_profiles WHERE user_id=? FOR UPDATE',(user_id,)).fetchone()
            revision=old['revision'] if old else 0
            if body.get('revision')!=revision:raise RuleError('档案已更新，请刷新后重试。',409)
            hold=old['hold_reason'] if old else None
            if hold and body.get('confirm_recovery') is True and data.get('restriction')=='none':hold=None
            if data.get('restriction') in ['injury','unsure']:hold='当前已声明伤病、运动不适或尚未确认运动限制，暂停自动安排。'
            if old:db.execute('UPDATE fitness_profiles SET data=?,revision=revision+1,hold_reason=?,updated=? WHERE user_id=?',(dumps(data),hold,now,user_id))
            else:db.execute('INSERT INTO fitness_profiles(user_id,data,revision,hold_reason,updated) VALUES(?,?,1,?,?)',(user_id,dumps(data),hold,now))
            db.execute('INSERT INTO profile_history(user_id,data,created) VALUES(?,?,?)',(user_id,dumps(data),now))
        return {'profile':self.profile(user_id),'validation':validate_profile(data,self.tests(user_id),hold)}
    def require_ready(self,user_id):
        p=self.profile(user_id);v=validate_profile(p['data'],self.tests(user_id),p['hold_reason'])
        if not v['ready']:raise RuleError('资料尚未满足生成条件，请先补全或处理提示。',422,v)
        return p
    def context(self,user_id):
        p=self.profile(user_id);records=[s for s in self.sessions(user_id) if s['status'] in ['complete','interrupted']]
        summaries=[{'status':s['status'],'completion_rate':s['completion_rate'],'feedback':s['feedback'],'reason':s['progress'].get('reason'),'quality':s['progress'].get('done',[]),'finished':s['finished']} for s in records[:5]]
        return {'profile':p['data'],'validation':validate_profile(p['data'],self.tests(user_id),p['hold_reason']),'recent_sessions':summaries,'test_results':self.tests(user_id)[:12],'recent_meals':self.meals(user_id)[:9],'current_plan':self.active_plan(user_id)}
    def insert_plan(self,user_id,data,revision,status='draft',source_session=None):
        now=self.clock();pid=uid()
        with self.db.transaction() as db:
            db.execute('SELECT id FROM users WHERE id=? FOR UPDATE',(user_id,))
            actual=db.execute('SELECT revision,hold_reason FROM fitness_profiles WHERE user_id=?',(user_id,)).fetchone()
            if not actual or actual['revision']!=revision or actual['hold_reason']:raise RuleError('生成期间档案或安全状态发生变化，请基于最新资料重试。',409)
            active=db.execute("SELECT id FROM training_sessions WHERE user_id=? AND status IN ('active','awaiting_feedback') LIMIT 1",(user_id,)).fetchone()
            if active:raise RuleError('已有训练进行中，不能替换其计划。',409)
            n=db.execute('SELECT COALESCE(MAX(version),0) AS v FROM fitness_plans WHERE user_id=?',(user_id,)).fetchone()['v']+1
            db.execute("UPDATE fitness_plans SET status='archived' WHERE user_id=? AND status='draft'",(user_id,))
            if status=='active':db.execute("UPDATE fitness_plans SET status='archived' WHERE user_id=? AND status='active'",(user_id,))
            db.execute('INSERT INTO fitness_plans VALUES(?,?,?,?,?,?,?,?)',(pid,user_id,n,revision,status,dumps(data),now,source_session))
        return next(p for p in self.plans(user_id) if p['id']==pid)
    def generate_plan(self,user_id,request=''):
        lock=self.user_lock(user_id)
        if not lock.acquire(blocking=False):raise RuleError('当前已有资料更新或方案生成，请稍候。',409)
        try:
            p=self.require_ready(user_id)
            if self.active_session(user_id):raise RuleError('请先结束训练并完成反馈，再更新下一次计划。',409)
            if any(j['status'] in ['pending','running'] for j in self.jobs(user_id)):raise RuleError('训练后自动更新正在进行，请稍候。',409)
            context=self.context(user_id);records=[r for r in context['recent_sessions'] if r['status']=='complete' or r.get('reason')=='fatigue']
            constraints=adaptive_constraints(p['data'],context['current_plan'],records)
            raw=self.model({**context,'constraints':constraints,'discussion_request':str(request)[:1000]})
            data=validate_plan(raw,p['data'],constraints)
            return self.insert_plan(user_id,data,p['revision'])
        finally:lock.release()
    def apply_plan(self,user_id,plan_id):
        with self.user_lock(user_id):
            p=self.require_ready(user_id)
            if self.active_session(user_id):raise RuleError('当前训练使用固定版本，请结束后再应用新计划。',409)
            plan=next((x for x in self.plans(user_id) if x['id']==plan_id),None)
            if not plan or plan['status']!='draft':raise RuleError('这份草案已不可应用，请刷新。',409)
            if plan['profile_revision']!=p['revision']:raise RuleError('档案已变更，请重新生成方案。',409)
            with self.db.transaction() as db:
                db.execute('SELECT id FROM users WHERE id=? FOR UPDATE',(user_id,))
                db.execute("UPDATE fitness_plans SET status='archived' WHERE user_id=? AND status='active'",(user_id,))
                db.execute("UPDATE fitness_plans SET status='active' WHERE id=? AND user_id=?",(plan_id,user_id))
            return self.active_plan(user_id)
    def start_session(self,user_id,checks):
        with self.user_lock(user_id):
            p=self.require_ready(user_id)
            existing=self.active_session(user_id)
            if existing:return existing
            if checks is not True:raise RuleError('请先确认当前无不适、训练空间安全，并了解停止方式。')
            jobs=self.jobs(user_id)
            if jobs and jobs[0]['status'] in ['pending','running','failed']:raise RuleError('上一轮反馈的计划更新尚未完成，请等待或重试更新。',409)
            plan=self.active_plan(user_id)
            if not plan:raise RuleError('请先生成并确认训练与饮食方案。',409)
            if plan['profile_revision']!=p['revision']:raise RuleError('档案已修改，请重新生成与确认方案。',409)
            last=next(iter(self.sessions(user_id)),None)
            if last and last['status']=='interrupted' and last['progress'].get('reason')=='fatigue':
                if plan['created']<=last['finished']:raise RuleError('上次因疲劳停止，请先与 AI 讨论并重新生成减少负荷的方案。',409)
                if self.clock()<last['finished']+48*3600:raise RuleError('上次因疲劳停止，请先安排恢复，48 小时后再核对状态。',409)
            completed=next((s for s in self.sessions(user_id) if s['status']=='complete'),None)
            if completed:
                hours=plan.get('constraints',{}).get('recovery_hours',24)
                until=completed['finished']+hours*3600
                if self.clock()<until:raise RuleError('上一轮训练后的建议恢复时间尚未结束，请先恢复。',409,{'available_at':until})
            sid=uid();progress={'done':[],'value':0,'elapsed':0,'paused':True}
            with self.db.transaction() as db:db.execute('INSERT INTO training_sessions(id,user_id,plan_id,status,snapshot,progress,started) VALUES(?,?,?,?,?,?,?)',(sid,user_id,plan['id'],'active',dumps(plan),dumps(progress),self.clock()))
            return self.session(user_id,sid)
    def checkpoint(self,user_id,sid,body):
        with self.user_lock(user_id):
            s=self.session(user_id,sid)
            if s['status']!='active':raise RuleError('当前训练已结束或正在等待反馈。',409)
            index=len(s['progress']['done']);stage=stages(s['plan'])[index]
            if body.get('index')!=index:raise RuleError('训练进度已变更，请刷新后继续。',409)
            value=body.get('value',0);elapsed=body.get('elapsed',0)
            if not number(value) or not 0<=value<=stage['target'] or not number(elapsed) or not 0<=elapsed<=86400:raise RuleError('训练进度数值无效。')
            s['progress'].update(value=value,elapsed=max(elapsed,s['progress'].get('elapsed',0)),paused=True)
            with self.db.transaction() as db:db.execute('UPDATE training_sessions SET progress=? WHERE id=? AND user_id=?',(dumps(s['progress']),sid,user_id))
            return s
    def finish_segment(self,user_id,sid,body):
        with self.user_lock(user_id):
            s=self.session(user_id,sid);done=s['progress']['done'];index=len(done)
            if type(body.get('index'))!=int or body['index']<0:raise RuleError('训练段编号无效。')
            if body['index']<index:return s  # Retried response is idempotent.
            if s['status']!='active' or body.get('index')!=index:raise RuleError('当前训练阶段已改变，请刷新。',409)
            all_stages=stages(s['plan']);stage=all_stages[index];actual=body.get('actual');source=body.get('source')
            if not number(actual) or not 0<=actual<=stage['target']:raise RuleError('本组完成值超出计划范围。')
            if source not in ['camera','timer','manual']:raise RuleError('请明确本组记录来源。')
            if source=='camera' and not CATALOG['exercises'][stage['id']]['camera']:raise RuleError('当前动作不支持摄像头自动评估。')
            if source=='timer' and stage['unit']!='sec':raise RuleError('计次动作需要摄像头或手动记录。')
            quality=body.get('quality') or {};good=quality.get('good_frames',0);total=quality.get('total_frames',0)
            if any(type(v)!=int or not 0<=v<=1000000 for v in [good,total]) or good>total:raise RuleError('姿态摘要格式不正确。')
            errors=quality.get('errors',{})
            if not isinstance(errors,dict):errors={}
            clean_errors={str(k)[:60]:int(v) for k,v in errors.items() if number(v) and 0<=v<100000}
            done.append({**stage,'actual':round(actual,2),'source':source,'quality':{'good_frames':good,'total_frames':total,'errors':clean_errors},'finished':self.clock()})
            elapsed=body.get('elapsed',s['progress'].get('elapsed',0))
            if not number(elapsed) or not 0<=elapsed<=86400:raise RuleError('训练时长格式不正确。')
            s['progress'].update(done=done,value=0,paused=True,elapsed=max(elapsed,s['progress'].get('elapsed',0)),rest_until=self.clock()+stage['rest'])
            status='awaiting_feedback' if len(done)==len(all_stages) else 'active'
            with self.db.transaction() as db:db.execute('UPDATE training_sessions SET progress=?,status=? WHERE id=? AND user_id=?',(dumps(s['progress']),status,sid,user_id))
            return self.session(user_id,sid)
    def interrupt(self,user_id,sid,reason):
        if reason not in ['time','fatigue','device','pain']:raise RuleError('请选择中断原因。')
        with self.user_lock(user_id):
            s=self.session(user_id,sid)
            if s['status']=='interrupted':return s
            if s['status']!='active':raise RuleError('当前训练不能记为中断。',409)
            s['progress']['reason']=reason
            with self.db.transaction() as db:
                db.execute("UPDATE training_sessions SET status='interrupted',progress=?,finished=? WHERE id=? AND user_id=?",(dumps(s['progress']),self.clock(),sid,user_id))
                if reason=='pain':db.execute('UPDATE fitness_profiles SET hold_reason=?,updated=? WHERE user_id=?',('最近训练因疼痛或不适停止，请先确认身体状态。',self.clock(),user_id))
            return self.session(user_id,sid)
    def feedback(self,user_id,sid,body):
        data=validate_feedback(body)
        with self.user_lock(user_id):
            s=self.session(user_id,sid)
            if s['status']=='complete':return {'session':s,'update':next((j for j in self.jobs(user_id) if j['session_id']==sid),None)}
            if s['status']!='awaiting_feedback' or len(s['progress']['done'])!=len(stages(s['plan'])):raise RuleError('需要完成全部训练段和放松后，才能提交整次反馈。',409)
            jid=uid();now=self.clock();status='blocked' if data['pain'] else 'pending'
            with self.db.transaction() as db:
                db.execute("UPDATE training_sessions SET status='complete',feedback=?,finished=? WHERE id=? AND user_id=?",(dumps(data),now,sid,user_id))
                if data['pain']:db.execute('UPDATE fitness_profiles SET hold_reason=?,updated=? WHERE user_id=?',('最近一次训练报告疼痛或不适，已暂停自动计划更新。请先处理不适并确认状态。',now,user_id))
                db.execute('INSERT INTO plan_updates(id,user_id,session_id,status,error,created,updated) VALUES(?,?,?,?,?,?,?)',(jid,user_id,sid,status,'因不适反馈暂停更新。' if data['pain'] else None,now,now))
        if status=='pending' and self.pool:self.pool.submit(self.run_update,jid)
        return {'session':self.session(user_id,sid),'update':next(j for j in self.jobs(user_id) if j['id']==jid)}
    def run_update(self,jid):
        rows=self.rows('SELECT * FROM plan_updates WHERE id=?',(jid,))
        if not rows:return
        job=rows[0];user_id=job['user_id']
        with self.user_lock(user_id):
            with self.db.transaction() as db:
                changed=db.execute("UPDATE plan_updates SET status='running',error=NULL,updated=? WHERE id=? AND status='pending'",(self.clock(),jid)).rowcount
            if not changed:return
            try:
                existing=self.rows('SELECT id FROM fitness_plans WHERE user_id=? AND source_session=?',(user_id,job['session_id']))
                if existing:
                    with self.db.transaction() as db:db.execute("UPDATE plan_updates SET status='complete',plan_id=?,updated=? WHERE id=?",(existing[0]['id'],self.clock(),jid))
                    return
                profile=self.require_ready(user_id);context=self.context(user_id)
                session=self.session(user_id,job['session_id'])
                constraints=adaptive_constraints(profile['data'],session['plan'],[s for s in context['recent_sessions'] if s['status']=='complete'])
                raw=self.model({**context,'constraints':constraints,'trigger':'整次训练完成并已保存反馈，统筹档案更新下一次计划'})
                plan=validate_plan(raw,profile['data'],constraints)
                created=self.insert_plan(user_id,plan,profile['revision'],'active',job['session_id'])
                with self.db.transaction() as db:db.execute("UPDATE plan_updates SET status='complete',plan_id=?,updated=? WHERE id=?",(created['id'],self.clock(),jid))
            except Exception as e:
                message=str(e) if isinstance(e,RuleError) else '自动更新暂未完成，请重试；已保留训练和反馈记录。'
                with self.db.transaction() as db:db.execute("UPDATE plan_updates SET status='failed',error=?,updated=? WHERE id=?",(message[:500],self.clock(),jid))
    def retry_update(self,user_id,jid):
        job=next((j for j in self.jobs(user_id) if j['id']==jid),None)
        if not job or job['status']!='failed':raise RuleError('当前更新任务无需重试。',409)
        self.require_ready(user_id)
        with self.db.transaction() as db:db.execute("UPDATE plan_updates SET status='pending',error=NULL,updated=? WHERE id=? AND user_id=?",(self.clock(),jid,user_id))
        if self.pool:self.pool.submit(self.run_update,jid)
        return {'queued':True}
    def resume_jobs(self):
        with self.db.transaction() as db:db.execute("UPDATE plan_updates SET status='pending' WHERE status='running'")
        if self.pool:
            for j in self.rows("SELECT id FROM plan_updates WHERE status='pending'"):self.pool.submit(self.run_update,j['id'])
    def chat(self,user_id,message):
        if not isinstance(message,str) or not 1<=len(message.strip())<=2000:raise RuleError('请输入 1–2000 字的消息。')
        lock=self.user_lock(user_id)
        if not lock.acquire(blocking=False):raise RuleError('AI 正在生成或更新，请稍候。',409)
        try:
            history=[{'role':m['role'],'content':m['content']} for m in self.messages(user_id)[-10:]]
            result=ai_service.chat(self.context(user_id),history+[{'role':'user','content':message.strip()}])
            with self.db.transaction() as db:
                for role,content in [('user',message.strip()),('assistant',result['reply'])]:db.execute('INSERT INTO coach_messages(user_id,role,content,created) VALUES(?,?,?,?)',(user_id,role,content,self.clock()))
            return result
        finally:lock.release()
    def add_tests(self,user_id,entries):
        if not isinstance(entries,list) or not 1<=len(entries)<=30:raise RuleError('请提交 1–30 项体测成绩。')
        clean=[]
        for e in entries:
            if not isinstance(e,dict) or e.get('kind') not in TESTS:raise RuleError('体测项目不受支持。')
            name,unit,lo,hi=TESTS[e['kind']];v=e.get('value')
            if not number(v) or not lo<=v<=hi or (e['kind']=='pullup' and int(v)!=v):raise RuleError(name+f'成绩范围应为 {lo}–{hi} {unit}，请核对。')
            try:d=date.fromisoformat(e['test_date'])
            except (ValueError,KeyError,TypeError):raise RuleError('测试日期格式不正确。')
            if str(d)>today(self.clock()) or str(d)<'2000-01-01':raise RuleError('测试日期不能晚于今天。')
            clean.append((e['kind'],v,unit,str(d),'CSV 导入' if e.get('source')=='csv' else '手动录入'))
        with self.user_lock(user_id),self.db.transaction() as db:
            if self.active_session(user_id):raise RuleError('请在本次训练及反馈结束后补充体测资料。',409)
            for kind,value,unit,d,source in clean:
                db.execute('INSERT INTO fitness_tests(id,user_id,kind,value,unit,test_date,source,created) VALUES(?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE value=VALUES(value),unit=VALUES(unit),source=VALUES(source)',(uid(),user_id,kind,value,unit,d,source,self.clock()))
            db.execute('UPDATE fitness_profiles SET revision=revision+1,updated=? WHERE user_id=?',(self.clock(),user_id))
        return self.tests(user_id)
    def log_meal(self,user_id,body):
        slot=body.get('slot');status=body.get('status');day=body.get('date',today(self.clock()))
        if slot not in ['breakfast','lunch','dinner'] or status not in ['followed','partial','missed']:raise RuleError('饮食记录格式不正确。')
        try:d=date.fromisoformat(day)
        except (ValueError,TypeError):raise RuleError('饮食日期不正确。')
        if str(d)>today(self.clock()):raise RuleError('不能提前记录未来饮食执行情况。')
        with self.db.transaction() as db:db.execute('INSERT INTO meal_logs VALUES(?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE status=VALUES(status),note=VALUES(note)',(uid(),user_id,str(d),slot,status,str(body.get('note',''))[:400],self.clock()))
        return self.meals(user_id)
    def preferences(self,user_id,data):
        result={k:v for k,v in data.items() if (k in ['voice','music','motion'] and type(v)==bool) or (k=='volume' and number(v) and 0<=v<=100)}
        with self.db.transaction() as db:db.execute('INSERT INTO user_preferences VALUES(?,?) ON DUPLICATE KEY UPDATE data=VALUES(data)',(user_id,dumps(result)))
        return result
    def export_csv(self,user_id):
        out=io.StringIO();w=csv.writer(out);w.writerow(['训练编号','开始时间','计划名称','状态','完成率','RPE','不适反馈','记录来源'])
        def cell(v):return "'"+v if isinstance(v,str) and v.lstrip().startswith(('=','+','-','@')) else v
        for s in self.sessions(user_id):w.writerow([s['id'],datetime.fromtimestamp(s['started'],CN).isoformat(),cell(s['plan']['name']),s['status'],s['completion_rate'],(s['feedback'] or {}).get('rpe',''),(s['feedback'] or {}).get('pain',''),'/'.join(sorted({x['source'] for x in s['progress'].get('done',[])}))])
        return ('\ufeff'+out.getvalue()).encode('utf-8')
