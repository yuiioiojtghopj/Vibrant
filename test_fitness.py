"""Real MySQL integration tests in a newly created, isolated database."""
import unittest,copy,time,secrets,json,os,tempfile,sqlite3
from unittest.mock import patch
import pymysql
from database import Database,config,AUTH_SCHEMA
from auth import AuthStore,AuthError
from fitness import FitnessStore
from fitness_rules import *
from migrate_mysql import migrate

PROFILE={'age':21,'height_cm':172,'weight_kg':65,'goal':'foundation','days':3,'minutes':20,'frequency':'some','place':'indoor','restriction':'none','baseline':'intro','meal_budget':18,'diet':'any','allergies':[],'allergies_confirmed':True}
RAW={'name':'测试计划','reason':'档案与记录','blocks':[['warmup',1,90],['squat',1,8],['plank',1,20],['cooldown',1,90]],'meals':{'breakfast':0,'lunch':0,'dinner':0},'nutrition':{'training':'规律进餐','rest':'正常三餐','test':'选择熟悉食物'}}
FEEDBACK={'rpe':4,'feeling':'good','sleep':'normal','meal':'normal','pain':False}

class MySQLTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.settings={**config(),'database':'stride_test_'+secrets.token_hex(6)}
        cls.db=Database(cls.settings);cls.db.schema(AUTH_SCHEMA)
    @classmethod
    def tearDownClass(cls):
        cfg={**cls.settings};name=cfg.pop('database');assert name.startswith('stride_test_') and len(name)==24
        with pymysql.connect(**cfg,autocommit=True) as conn:
            with conn.cursor() as c:c.execute('DROP DATABASE `'+name+'`')
    def setUp(self):
        self.now=time.time();self.user=secrets.token_hex(16);self.calls=[]
        with self.db.transaction() as db:db.execute('INSERT INTO users(id,email,created) VALUES(?,?,?)',(self.user,self.user+'@example.com',self.now))
        def model(context):self.calls.append(context);return copy.deepcopy(RAW)
        self.store=FitnessStore(self.db,lambda:self.now,model,workers=False)
    def ready(self):return self.store.save_profile(self.user,{'profile':PROFILE,'revision':0})
    def plan(self):self.ready();p=self.store.generate_plan(self.user);self.store.apply_plan(self.user,p['id']);return p
    def finish(self,s):
        for i,stage in enumerate(stages(s['plan'])):self.store.finish_segment(self.user,s['id'],{'index':i,'actual':stage['target'],'source':'manual'})
        return self.store.session(self.user,s['id'])
    def test_missing_data_never_calls_model(self):
        with self.assertRaises(RuleError):self.store.generate_plan(self.user)
        self.assertFalse(self.calls)
        p={**PROFILE,'allergies_confirmed':False};self.store.save_profile(self.user,{'profile':p,'revision':0})
        with self.assertRaises(RuleError):self.store.generate_plan(self.user)
        self.assertFalse(self.calls)
    def test_injury_and_incompatible_menu_are_blocked(self):
        for changes in [{'restriction':'injury'},{'meal_budget':5},{'allergies':['milk','soy','egg']},{'food_notes':'特殊饮食限制'}]:self.assertFalse(validate_profile({**PROFILE,**changes})['ready'])
    def test_plan_validation_rejects_unknown_misfit_and_overload(self):
        c=adaptive_constraints(PROFILE)
        for raw in [{**RAW,'meals':{'breakfast':99}}, {**RAW,'blocks':[['warmup',1,90],['pullup',1,8],['plank',1,20],['cooldown',1,90]]}]:
            with self.assertRaises(RuleError):validate_plan(raw,PROFILE,c)
        with self.assertRaises(RuleError):validate_plan(RAW,PROFILE,{**c,'max_load':10})
    def test_end_to_end_feedback_updates_once(self):
        p=self.plan();s=self.store.start_session(self.user,True)
        with self.assertRaises(RuleError):self.store.feedback(self.user,s['id'],FEEDBACK)
        with self.assertRaises(RuleError):self.store.generate_plan(self.user)
        self.finish(s);result=self.store.feedback(self.user,s['id'],FEEDBACK);job=result['update']
        self.assertEqual(job['status'],'pending');self.store.run_update(job['id']);self.store.run_update(job['id'])
        self.assertEqual(self.store.jobs(self.user)[0]['status'],'complete');self.assertEqual(len(self.calls),2)
        self.assertEqual(self.store.active_plan(self.user)['source_session'],s['id'])
        self.assertEqual(self.store.session(self.user,s['id'])['plan']['id'],p['id'])
        again=self.store.feedback(self.user,s['id'],FEEDBACK);self.assertEqual(again['update']['id'],job['id'])
        with self.assertRaises(RuleError):self.store.start_session(self.user,True)
        self.now+=25*3600;self.assertEqual(self.store.start_session(self.user,True)['status'],'active')
    def test_segment_validation_ownership_and_resume(self):
        self.plan();s=self.store.start_session(self.user,True)
        with self.assertRaises(RuleError):self.store.session('someone_else',s['id'])
        for index in [-1,None,'0']:
            with self.assertRaises(RuleError):self.store.finish_segment(self.user,s['id'],{'index':index})
        self.store.checkpoint(self.user,s['id'],{'index':0,'value':24,'elapsed':25})
        reopened=FitnessStore(self.db,workers=False);self.assertEqual(reopened.active_session(self.user)['progress']['value'],24)
        body={'index':0,'actual':90,'source':'timer','elapsed':55};self.store.finish_segment(self.user,s['id'],body);again=self.store.finish_segment(self.user,s['id'],body)
        self.assertEqual(len(again['progress']['done']),1)
        self.assertEqual(again['progress']['elapsed'],55)
        self.assertEqual(again['progress']['rest_until'],self.now+15)
        with self.assertRaises(RuleError):self.store.finish_segment(self.user,s['id'],{'index':1,'actual':8,'source':'timer'})
    def test_high_fatigue_reduces_and_invalid_ai_is_not_applied(self):
        self.plan();s=self.store.start_session(self.user,True);self.finish(s)
        j=self.store.feedback(self.user,s['id'],{**FEEDBACK,'rpe':9})['update'];self.store.run_update(j['id'])
        self.assertEqual(self.store.jobs(self.user)[0]['status'],'failed');self.assertEqual(len(self.store.plans(self.user)),1)
        self.store.model=lambda _: {**RAW,'blocks':[['warmup',1,90],['squat',1,4],['plank',1,15],['cooldown',1,90]]}
        self.store.retry_update(self.user,j['id']);self.store.run_update(j['id']);p=self.store.active_plan(self.user)
        self.assertEqual(p['constraints']['mode'],'reduce');self.assertLessEqual(training_load(p['blocks'][1:-1]),35)
    def test_pain_hold_requires_explicit_confirmation(self):
        self.plan();s=self.store.start_session(self.user,True);self.finish(s)
        j=self.store.feedback(self.user,s['id'],{**FEEDBACK,'pain':True})['update'];self.assertEqual(j['status'],'blocked')
        with self.assertRaises(RuleError):self.store.generate_plan(self.user)
        self.store.save_profile(self.user,{'profile':PROFILE,'revision':1});self.assertTrue(self.store.profile(self.user)['hold_reason'])
        self.store.save_profile(self.user,{'profile':PROFILE,'revision':2,'confirm_recovery':True});self.assertFalse(self.store.profile(self.user)['hold_reason'])
    def test_profile_and_test_revision_invalidates_plan(self):
        self.plan();self.store.add_tests(self.user,[{'kind':'run800','value':270,'test_date':today(self.now)}])
        with self.assertRaises(RuleError):self.store.start_session(self.user,True)
        self.assertEqual(self.store.profile(self.user)['revision'],2)
        with self.assertRaises(RuleError):self.store.add_tests(self.user,[{'kind':'run800','value':-1,'test_date':today(self.now)}])
    def test_meals_do_not_fabricate_completion(self):
        self.store.log_meal(self.user,{'slot':'lunch','status':'partial'});self.store.log_meal(self.user,{'slot':'lunch','status':'followed'})
        self.assertEqual(len(self.store.meals(self.user)),1);self.assertEqual(self.store.meals(self.user)[0]['status'],'followed')
        self.assertFalse(self.store.sessions(self.user))
    def test_job_recovery_after_plan_commit(self):
        self.plan();s=self.store.start_session(self.user,True);self.finish(s);j=self.store.feedback(self.user,s['id'],FEEDBACK)['update'];self.store.run_update(j['id'])
        with self.db.transaction() as db:db.execute("UPDATE plan_updates SET status='pending' WHERE id=?",(j['id'],))
        self.store.run_update(j['id']);self.assertEqual(len(self.calls),2);self.assertEqual(self.store.jobs(self.user)[0]['status'],'complete')
    def test_conservative_progress_and_meal_feedback(self):
        stable={'feedback':FEEDBACK,'completion_rate':1}
        self.assertEqual(adaptive_constraints(PROFILE,RAW,[stable])['mode'],'maintain')
        self.assertEqual(adaptive_constraints(PROFILE,RAW,[stable,stable])['mode'],'progress')
        self.assertEqual(adaptive_constraints(PROFILE,RAW,[{'feedback':{**FEEDBACK,'meal':'missed'},'completion_rate':1}])['mode'],'reduce')
    def test_mysql_otp_limits_and_cookie_token(self):
        sent=[];email=self.user+'-auth@example.com'
        with patch('database.Database',return_value=self.db):auth=AuthStore(mailer=lambda e,c:sent.append(c),clock=lambda:self.now)
        issued=auth.request_code(email,self.user);code=sent[-1];wrong='000000' if code!='000000' else '111111'
        for _ in range(4):
            with self.assertRaises(AuthError):auth.verify(email,issued['challenge_id'],wrong,self.user)
        result=auth.verify(email,issued['challenge_id'],code,self.user)
        self.assertEqual(auth.session(result['token'])['email'],email)
        with self.assertRaises(AuthError):auth.verify(email,issued['challenge_id'],code,self.user)
        auth.logout(result['token']);self.assertIsNone(auth.session(result['token']))

if __name__=='__main__':unittest.main(verbosity=2)
