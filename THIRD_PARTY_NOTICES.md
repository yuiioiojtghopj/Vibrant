# 动作教学资料与素材许可

## workout-motion / FebruarySea-Design-Assets

源仓库：https://github.com/februarysea/FebruarySea-Design-Assets/tree/workout-motion

固定版本：d9df00ea1eb6f87633001673272222ee6a5e0736。

Required Notice: Copyright (c) 2026 februarysea and workout-motion contributors (https://github.com/februarysea/workout-motion)

下载的原始源码、动作定义与生成的 SVG/GIF 示意适用 **PolyForm Noncommercial 1.0.0**。
完整许可见 third_party/workout-motion/LICENSE；原始声明见 NOTICE。
许可原文：https://polyformproject.org/licenses/noncommercial/1.0.0
本项目按个人非商业毕业设计使用；商业用途需要另行取得相应许可，不能把这些动画当成 MIT 素材。
生成图片中加入 STRIDE 标签、背景和来源署名，不修改上游动作轨迹。原始 src 保留未修改。

上游提供 500 项连续 SVG 动作定义。本项目仅对照现有动作目录接入 8 项；其中平板支撑及站姿小腿伸展为静态保持示意，放松示意只覆盖组合放松中的小腿伸展。
热身、原地踏步、快走和轻松慢跑没有直接匹配素材，采用文字及语音教学。未以负重步行、高抬腿跑等不同动作冒充。
示意素材为社区制作，不能视为经过专业评审的运动处方或动作判定标准。

## wger exercise data

项目：https://github.com/wger-project/wger
公共数据接口：https://wger.de/api/v2/exerciseinfo/
API 文档：https://wger.readthedocs.io/en/latest/api/api.html

只使用动作数据，不复制 wger 应用源码。动作、翻译和媒体各自的许可与署名以源记录为准。
resources/teaching/wger-selected.json 保存选用动作的完整源记录，包括作者历史、翻译许可、外部来源与媒体元数据；sources.json 是英文参考描述与基础动作作者的索引。
记录中的媒体 URL 仅作来源元数据，本项目没有下载或渲染这些媒体；界面不渲染社区 HTML。
CC BY-SA 3.0：https://creativecommons.org/licenses/by-sa/3.0/
CC BY-SA 4.0：https://creativecommons.org/licenses/by-sa/4.0/

## 中文教学与配音文案

resources/teaching/lessons.zh-CN.json 为 STRIDE 项目的中文教学改写与场景文案，采用 **CC BY-SA 4.0**。
这份内容许可也覆盖导出的 TXT、CSV、JSON 文案；它不会改变其他应用代码或动画素材的许可。
请保留本项目名称、对应 wger 原作者与来源、许可链接，并标明后续修改。文案不是原始英文逐字翻译；已按本项目徒手、低冲击和分场景语音需求重写。
未调用任何配音 API，未生成声音文件。未来音色素材还须遵守所选语音服务或录音作者的许可。

## 未采用的素材

部分 exercise-dataset / ExerciseDB 镜像的代码或文字虽有开源许可，GIF 来自 GymVisual，另有商业授权要求。本次未下载或使用这些 GIF。
