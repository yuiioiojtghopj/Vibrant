import lessons from '../../resources/teaching/lessons.zh-CN.json';
import motions from '../../resources/teaching/motion-map.json';
import sources from '../../resources/teaching/sources.json';
export {lessons, motions, sources};
export const sceneLabels={intro:'完整教学',start:'开组引导',rhythm:'节奏提醒',breath:'呼吸提醒',correction:'常见问题 · 自查',encourage:'途中鼓励',finish:'本组收尾'};
export const cameraLabels={visibility:'关节不清晰',torso:'上身前倾提示',range:'未识别到完整起落',speed:'起落过快',view:'机位调整',alignment:'身体连线提示'};
export function clipId(id,scene){return `zh-CN_${id}_${scene}_v1`;}
