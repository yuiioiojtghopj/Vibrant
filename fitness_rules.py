"""Deterministic product rules; these are not medical or injury diagnoses."""
from pathlib import Path
from datetime import datetime,timezone,timedelta
import json,math

CATALOG=json.loads((Path(__file__).parent/'catalog.json').read_text(encoding='utf-8'))
CN=timezone(timedelta(hours=8))
LABELS={'age':'年龄','height_cm':'身高','weight_kg':'体重','goal':'训练目标','days':'每周训练天数','minutes':'每次可用时间','frequency':'日常运动频率','place':'训练场地','restriction':'伤病与运动限制','baseline':'基线来源','meal_budget':'单餐预算','diet':'饮食偏好','allergies_confirmed':'忌口确认','target_test':'体测目标'}
OPTIONS={'goal':['foundation','strength','endurance','test','fatloss'],'days':[2,3,4],'minutes':[10,15,20,30,40],'frequency':['none','some','regular'],'place':['indoor','track'],'restriction':['none','injury','unsure'],'baseline':['intro','tests'],'diet':['any','vegetarian'],'target_test':['run800','run1000','jump','pullup','reach','lung']}
ALLERGENS=['egg','milk','soy','fish','wheat','peanut','shellfish']
TESTS={'run800':('800 米','秒',120,1200),'run1000':('1000 米','秒',150,1500),'jump':('立定跳远','厘米',30,400),'pullup':('引体向上','次',0,80),'lung':('肺活量','毫升',500,9000),'reach':('坐位体前屈','厘米',-30,50)}

class RuleError(Exception):
    def __init__(self,message,status=422,details=None):super().__init__(message);self.status=status;self.details=details

def number(value):return isinstance(value,(int,float)) and not isinstance(value,bool) and math.isfinite(value)
def today(now=None):return datetime.fromtimestamp(now,CN).date().isoformat() if now is not None else datetime.now(CN).date().isoformat()
def sanitize_profile(data):
    if not isinstance(data,dict):raise RuleError('个人档案格式不正确。')
    keys=set(LABELS)|{'allergies','food_notes','nickname'}
    out={k:v for k,v in data.items() if k in keys}
    for k in ['food_notes','nickname']:out[k]=str(out.get(k,'')).strip()[:300 if k=='food_notes' else 30]
    return out

def eligible_meals(profile):
    allergens=set(profile.get('allergies') or [])
    budget=profile.get('meal_budget',0)
    if not number(budget):budget=0
    return {slot:[i for i,m in enumerate(options) if m['price']<=budget and (profile.get('diet')!='vegetarian' or m['vegetarian']) and not allergens.intersection(m['allergens'])] for slot,options in CATALOG['meals'].items()}

def validate_profile(profile,tests=None,hold_reason=None):
    p=profile or {};issues=[]
    def add(field,reason):issues.append({'field':field,'label':LABELS.get(field,field),'reason':reason})
    for key,(low,high,unit) in {'age':(18,65,'岁'),'height_cm':(100,230,'厘米'),'weight_kg':(30,250,'公斤'),'meal_budget':(5,100,'元')}.items():
        if p.get(key) in [None,'']:add(key,'请补充'+LABELS[key])
        elif not number(p[key]) or not low<=p[key]<=high or (key=='age' and int(p[key])!=p[key]):add(key,f'本基础版支持 {low}–{high} {unit}；请核对输入，超出适用范围时不自动制定计划')
    for key,values in OPTIONS.items():
        if key=='target_test' and p.get('goal')!='test':continue
        if p.get(key) not in values:add(key,'请选择'+LABELS[key])
    if p.get('restriction') in ['injury','unsure']:add('restriction','当前存在伤病、运动不适或尚未确认是否适合运动，暂不生成可执行训练')
    if p.get('allergies_confirmed') is not True:add('allergies_confirmed','请明确确认已知过敏原与忌口；无忌口也需要确认')
    allergens=p.get('allergies')
    if not isinstance(allergens,list) or any(x not in ALLERGENS for x in allergens):add('allergies_confirmed','请选择已知过敏原；不支持的限制请写入补充说明')
    if p.get('food_notes'):add('allergies_confirmed','存在菜品库尚不能核对的补充饮食限制，请先确认食堂原料并完善可选范围；系统不会忽略这项限制')
    if p.get('baseline')=='tests' and not tests:add('baseline','你选择了体测基线，请先录入至少一项有效体测成绩；也可选择保守入门方案')
    if hold_reason:add('restriction',hold_reason)
    if not issues:
        for slot,values in eligible_meals(p).items():
            if not values:add('meal_budget',{'breakfast':'早餐','lunch':'午餐','dinner':'晚餐'}[slot]+'暂无同时满足预算、偏好和忌口的菜品，不能生成完整饮食方案')
    return {'ready':not issues,'issues':issues,'level':'保守入门' if p.get('baseline')=='intro' or p.get('frequency')=='none' else '按记录逐步适应'}

def training_load(blocks):return sum(b[1]*b[2]*(3 if CATALOG['exercises'][b[0]]['unit']=='rep' else 1) for b in blocks)
def plan_seconds(blocks):return sum(b[1]*(b[2]*(3 if CATALOG['exercises'][b[0]]['unit']=='rep' else 1)+CATALOG['exercises'][b[0]]['rest']) for b in blocks)
def stages(plan):return [{'id':b[0],'block':i,'set':j+1,'sets':b[1],'target':b[2],'unit':CATALOG['exercises'][b[0]]['unit'],'rest':CATALOG['exercises'][b[0]]['rest']} for i,b in enumerate(plan['blocks']) for j in range(b[1])]

def adaptive_constraints(profile,previous=None,records=None):
    records=records or [];recent=records[:3];mode='initial';reason='根据已确认档案建立保守起点。';cap=None
    if previous:
        mode='maintain';reason='保持已能完成的练习量，继续积累同条件记录。';cap=training_load(previous['blocks'])
        if recent:
            latest=recent[0];f=latest.get('feedback') or {};rate=latest.get('completion_rate',1)
            if f.get('pain'):
                return {'mode':'hold','reason':'训练后报告了疼痛或不适，暂停自动安排，先确认身体状态。','max_load':0}
            if f.get('rpe',0)>=7 or f.get('sleep')=='poor' or f.get('feeling')=='tired' or f.get('meal')=='missed' or latest.get('reason')=='fatigue' or rate<.8:
                mode='reduce';cap=math.floor(cap*.8);reason='本次较吃力、恢复不足或完成率偏低，下一次减少主训练量并延长恢复。'
            elif len(recent)>=2 and all((r.get('feedback') or {}).get('rpe',10)<=5 and (r.get('feedback') or {}).get('sleep')=='normal' and (r.get('feedback') or {}).get('meal')=='normal' and r.get('completion_rate',0)>=.95 for r in recent[:2]):
                mode='progress';cap=math.floor(cap*1.05);reason='连续两次完成稳定且恢复正常，下一次练习量最多小幅增加 5%。'
        # Warmup and cooldown retain time; constrain main work only.
        base=training_load(previous['blocks'][1:-1]);cap=math.floor(base*({'reduce':.8,'progress':1.05}.get(mode,1)))
    return {'mode':mode,'reason':reason,'max_load':cap,'max_sets':2 if profile.get('frequency')!='regular' or profile.get('baseline')=='intro' else 3,'recovery_hours':48 if mode=='reduce' else 24,'threshold_note':'渐进阈值为基础版工程规则，不是医疗负荷评估。'}

def validate_plan(raw,p,constraints):
    if not isinstance(raw,dict):raise RuleError('AI 返回的方案格式不正确，请重试。')
    blocks=raw.get('blocks')
    if not isinstance(blocks,list) or not 4<=len(blocks)<=8:raise RuleError('AI 方案缺少完整的热身、主训练和放松，已拦截。')
    seen=set()
    for b in blocks:
        if not isinstance(b,list) or len(b)!=3 or b[0] not in CATALOG['exercises']:raise RuleError('AI 返回了尚未支持的动作，已拦截。')
        eid,count,target=b;e=CATALOG['exercises'][eid]
        if eid in seen:raise RuleError('AI 方案包含重复动作区块，请重新生成。')
        seen.add(eid)
        if type(count)!=int or type(target)!=int:raise RuleError('动作组数和次数必须为整数。')
        if eid in ['warmup','cooldown']:
            if count!=1 or not 90<=target<=240:raise RuleError('热身或放松时间不符合基础版要求。')
        else:
            if not 1<=count<=constraints['max_sets']:raise RuleError('AI 组数超出当前档案的上限，未应用。')
            ceiling=16 if e['unit']=='rep' else 45 if eid=='plank' else 300
            if not (4 if e['unit']=='rep' else 10)<=target<=ceiling:raise RuleError('AI 动作剂量超出当前模块范围，未应用。')
        if p['place']=='indoor' and eid in ['walk','jog']:raise RuleError('室内计划包含户外动作，已拦截。')
    if blocks[0][0]!='warmup' or blocks[-1][0]!='cooldown':raise RuleError('方案须从热身开始、以放松结束。')
    duration=plan_seconds(blocks)
    if duration>p['minutes']*60:raise RuleError('AI 方案超出了可用时间，未应用，请重新生成。')
    if constraints.get('max_load') is not None and training_load(blocks[1:-1])>constraints['max_load']:raise RuleError('AI 方案超过本次反馈允许的练习量，未应用，请重试。')
    choices=raw.get('meals',{});allowed=eligible_meals(p)
    if not isinstance(choices,dict):raise RuleError('饮食方案格式不正确。')
    for slot in CATALOG['meals']:
        idx=choices.get(slot)
        if type(idx)!=int or idx not in allowed[slot]:raise RuleError('AI 饮食搭配不满足预算或忌口，已拦截，不会自动忽略限制。')
    nutrition=raw.get('nutrition',{})
    if not isinstance(nutrition,dict) or any(not isinstance(nutrition.get(k),str) or not nutrition[k].strip() for k in ['training','rest','test']):raise RuleError('饮食方案需包含训练日、休息日与体测日前后的建议。')
    return {'name':str(raw.get('name') or '我的体能计划')[:60],'reason':str(raw.get('reason') or constraints['reason'])[:900],'blocks':blocks,'meals':{k:choices[k] for k in allowed},'nutrition':{k:nutrition[k][:900] for k in ['training','rest','test']},'minutes':math.ceil(duration/60),'days':p['days'],'constraints':constraints,'schedule':[1,5] if p['days']==2 else [1,3,5,7] if p['days']==4 else [1,3,5],'source':'DeepSeek','price_note':'食堂菜品和价格为参考，实际原料与过敏原需现场确认。'}

def validate_feedback(data):
    if not isinstance(data,dict):raise RuleError('请填写本次训练反馈。')
    if type(data.get('rpe'))!=int or not 0<=data['rpe']<=10:raise RuleError('请选择 0–10 的本次用力程度。')
    for k,opts in {'feeling':['good','tired'],'sleep':['normal','poor'],'meal':['normal','missed','unknown']}.items():
        if data.get(k) not in opts:raise RuleError('请完成状态、睡眠与饮食反馈。')
    if type(data.get('pain'))!=bool:raise RuleError('请确认本次是否有疼痛或其他不适。')
    return {k:data[k] for k in ['rpe','feeling','sleep','meal','pain']}|{'note':str(data.get('note',''))[:500]}
