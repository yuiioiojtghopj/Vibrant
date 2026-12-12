"""Rebuild the reviewable voice scripts; no audio service or API key required."""
import csv, json, shutil, zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
SCENES={'intro':'完整教学','start':'开组引导','rhythm':'节奏提醒','breath':'呼吸提醒','correction':'常见问题自查','encourage':'途中鼓励','finish':'本组收尾'}
CAMERA={'visibility':'关节不清晰','torso':'上身前倾提示','range':'未识别到完整起落','speed':'起落过快','view':'机位调整','alignment':'身体连线提示'}
def export():
    lessons=json.loads((ROOT/'resources/teaching/lessons.zh-CN.json').read_text('utf-8'))
    catalog=json.loads((ROOT/'catalog.json').read_text('utf-8'))['exercises']
    assert set(lessons)==set(catalog), 'Teaching must cover exactly the supported exercise catalog'
    clips=[];sections=[]
    for id,l in lessons.items():
        rows=[(scene,label,l[scene]) for scene,label in SCENES.items()]
        rows += [('camera_'+key,'摄像头触发 · '+CAMERA[key],text) for key,text in l.get('camera_cues',{}).items()]
        sections.append(f'【{l["name"]}】\n{l["tagline"]}\n')
        for scene,label,text in rows:
            assert text.strip()
            clip=f'zh-CN_{id}_{scene}_v1'
            trigger='仅对应摄像头规则触发时播放' if scene.startswith('camera_') else '用户主动试听/自查' if scene in ('intro','correction') else '对应训练阶段，遵循语音间隔'
            clips.append({'clip_id':clip,'exercise_id':id,'exercise_name':l['name'],'scene':scene,'scene_label':label,'text':text,'suggested_filename':clip+'.mp3','trigger':trigger})
            sections.append(f'{label}\n建议文件名：{clip}.mp3\n{text}\n')
    assert len({c['clip_id'] for c in clips})==len(clips)
    guide='''STRIDE 跃动 · 中文配音文案包 v1

这是文案包，没有生成或附带 MP3。页面试听是系统语音预览。
教学内容覆盖当前 12 项训练。每项分为完整教学、开组引导、节奏、呼吸、自查、鼓励与收尾；深蹲和平板另有摄像头规则触发提示。

录音建议
像一位耐心的同学在旁边陪练：温暖、清楚、自然，不做广播腔，不催促冲刺。
每条单独录制，保留 manifest 中的文件名。开头留约 150 ms，结尾留约 300 ms；逗号轻停，句号稍停。
完整教学适合训练前试听；开组引导要简洁。后续接入时，节奏/呼吸/鼓励不应重叠连续播放。
“自查”是条件提醒，不是系统检测结论。camera_* 仅对应识别事件触发；其他动作没有摄像头纠错能力。
finish 只在本组完成后使用；中断或仅完成一部分时不要播放“完成”的收尾。warmup/cooldown 为组合活动。
动态提醒、次数、休息秒数目前仍由系统语音播报。导出清单中的其他场景是供后续录制和接入的候选文案。
页面已使用 start 和 camera_* 文案。生成 MP3 后还需接入播放器；将文件放到文件夹并不会自动启用。
音频建议：单声道 MP3，44.1/48 kHz，统一响度，避免爆音，不混入背景音乐。
录制或声音合成时选择有使用权的音色。

许可
中文教学改写内容按 CC BY-SA 4.0 发布，参考资料与署名见 sources.json / THIRD_PARTY_NOTICES.txt。
GIF/SVG 动作示意不在此配音包内，其 PolyForm Noncommercial 1.0.0 许可单独适用。
'''
    out=ROOT/'voice-pack';out.mkdir(exist_ok=True)
    (out/'README.txt').write_text(guide,encoding='utf-8')
    (out/'教学文案.txt').write_text('\n'.join(sections),encoding='utf-8')
    manifest={'schema_version':1,'language':'zh-CN','audio_generated':False,'license':'CC-BY-SA-4.0','exercise_count':len(lessons),'clip_count':len(clips),'clips':clips}
    (out/'voice-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    with (out/'教学文案.csv').open('w',encoding='utf-8-sig',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=list(clips[0]));writer.writeheader();writer.writerows(clips)
    shutil.copyfile(ROOT/'resources/teaching/sources.json',out/'sources.json')
    shutil.copyfile(ROOT/'THIRD_PARTY_NOTICES.md',out/'THIRD_PARTY_NOTICES.txt')
    public=ROOT/'public/exercises';public.mkdir(parents=True,exist_ok=True)
    with zipfile.ZipFile(public/'voice-script-pack.zh-CN.zip','w',zipfile.ZIP_DEFLATED) as z:
        for p in sorted(out.iterdir()):
            if p.is_file():z.write(p,p.name)
    shutil.copyfile(ROOT/'THIRD_PARTY_NOTICES.md',public/'THIRD_PARTY_NOTICES.txt')
    print(f'VOICE_EXPORT_PASS {len(lessons)} exercises, {len(clips)} clips; no audio generated')
if __name__=='__main__':export()
