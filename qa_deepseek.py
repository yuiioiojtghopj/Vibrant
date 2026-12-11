"""Opt-in real API smoke test; consumes a small amount of DeepSeek quota."""
import secrets,time,json,pymysql
from database import Database,config,AUTH_SCHEMA
from fitness import FitnessStore
from fitness_rules import stages,training_load
from test_fitness import PROFILE,FEEDBACK

if __name__=='__main__':
    cfg={**config(),'database':'stride_aiqa_'+secrets.token_hex(6)};db=Database(cfg);db.schema(AUTH_SCHEMA);user=secrets.token_hex(16)
    try:
        with db.transaction() as c:c.execute('INSERT INTO users(id,email,created) VALUES(?,?,?)',(user,'qa@example.com',time.time()))
        store=FitnessStore(db,workers=False);store.save_profile(user,{'profile':PROFILE,'revision':0})
        p=store.generate_plan(user);store.apply_plan(user,p['id']);print('REAL_DEEPSEEK_INITIAL_PASS '+json.dumps({'actions':len(p['blocks']),'minutes':p['minutes']},ensure_ascii=False),flush=True)
        session=store.start_session(user,True)
        for i,s in enumerate(stages(p)):store.finish_segment(user,session['id'],{'index':i,'actual':s['target'],'source':'manual'})
        job=store.feedback(user,session['id'],{**FEEDBACK,'rpe':8})['update'];store.run_update(job['id']);result=store.jobs(user)[0]
        if result['status']!='complete':raise RuntimeError(result['error'])
        updated=store.active_plan(user);assert updated['constraints']['mode']=='reduce';assert training_load(updated['blocks'][1:-1])<=training_load(p['blocks'][1:-1])*.8
        print('REAL_DEEPSEEK_ADAPT_PASS '+json.dumps({'version':updated['version'],'mode':updated['constraints']['mode']}),flush=True)
        chat=store.chat(user,'请简短解释为什么训练后降低了练习量。');assert chat['reply'];print('REAL_DEEPSEEK_CHAT_PASS',flush=True)
    finally:
        name=cfg.pop('database');assert name.startswith('stride_aiqa_') and len(name)==24
        with pymysql.connect(**cfg,autocommit=True) as c:
            with c.cursor() as cursor:cursor.execute('DROP DATABASE `'+name+'`')
