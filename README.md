# Vibrant · 跃动 STRIDE

面向大学生的 AI 自适应体能训练系统，适用于个人开发与毕业设计基础演示。

**资料采集与校验 → DeepSeek 训练及食堂方案 → 本地姿态辅助与语音陪练 → 整次训练反馈 → 档案更新与下一轮调整。**

## 功能

- QQ 邮箱验证码登录，账号数据隔离。
- 个人档案、运动限制、预算和多项忌口校验；资料不足或方案校验不通过时阻止应用。
- DeepSeek 聊天、资料收集、训练与三餐草案、计划版本历史。
- 热身、多个主训练动作、组间休息与放松；暂停及进度恢复。
- 摄像头本地姿态推理、骨骼叠加、语音指导及纠错、训练音乐和实际频谱。
- 动作教学库：12 项中文教学、8 项本地 SVG/GIF 姿态示意，计划与训练中可随时查看；查看教学先暂停并保存进度。
- 91 条自然口吻配音文案，按动作、场景导出 TXT / CSV / JSON，支持系统语音试听。
- 全部训练段结束后统一反馈，结合完成情况、身体状态、体测与饮食记录更新下一次计划。
- 体测手工录入及 CSV 导入、食堂打卡、训练日志、报告及 CSV 导出。

## 技术与边界

| 模块 | 实现 |
| --- | --- |
| 前端 | Vue 3、Element Plus、Vite |
| 后端 | Python 3.12、本地 HTTP 服务 |
| 数据库 | MySQL 8、PyMySQL |
| AI | DeepSeek API，默认 `deepseek-flash`，可用环境变量调整 |
| 姿态 | MediaPipe Pose Landmarker Lite，CPU + Web Worker，本地模型与 WASM |
| 音频 | Web Speech API、Web Audio API |
| 登录 | QQ SMTP over TLS、限频与单次使用验证码、HttpOnly Cookie |

摄像头辅助目前覆盖**徒手深蹲和平板支撑**。其他动作采用计时或手动记录。单目姿态不用于估算发力、跳远距离、医疗疲劳或官方体测分数；真实动作准确率仍需要人工标注视频评测。

食堂搭配与价格是参考库，实际原料及过敏原需现场确认。语音依赖系统中文音色。摄像头画面不上传；生成和讨论方案时，档案与最近训练摘要会发送给 DeepSeek。运行不依赖专业体测设备、校园私有接口或付费云端姿态识别。

## 本地启动（Windows）

需要 Python 3.12、Node.js 24、MySQL 8，以及可访问 DeepSeek / QQ 邮件服务的网络。推荐在 Edge 或 Chrome 使用摄像头。

```powershell
git clone https://github.com/yuiioiojtghopj/Vibrant.git
cd Vibrant
Copy-Item mysql.example.json mysql.local.json
Copy-Item mail.example.json mail.local.json
```

1. 编辑 `mysql.local.json`：填写本机连接账号、端口与密码文件路径。密码文件只放 MySQL 密码，不提交到 Git。默认库名为 `stride_fitness`，首次启动会创建该库及表。
2. 编辑 `mail.local.json`：填写开启了 SMTP 的 QQ 发件邮箱。
3. 配置 DeepSeek 密钥与 QQ SMTP 授权码。可以为当前 PowerShell 设置环境变量：

```powershell
$env:DEEPSEEK_KEY_FILE = 'C:\private\deepseek-key.txt'
$env:QQ_SMTP_AUTH_FILE = 'C:\private\qq-smtp-code.txt'
```

DeepSeek 文件包含一枚 `sk-` 开头的密钥；QQ 文件单独一行放 16 位邮箱授权码。也支持 `DEEPSEEK_API_KEY`、`QQ_SMTP_AUTH_CODE` 等环境变量。程序不自动加载 `.env`。默认兼容桌面 `111.txt`，但建议使用上述独立文件。

```powershell
powershell -ExecutionPolicy Bypass -File .\setup.ps1
powershell -ExecutionPolicy Bypass -File .\start.ps1
```

打开 <http://127.0.0.1:8765/>。`setup.ps1` 安装依赖、下载并校验姿态模型、构建前端和初始化数据库；`start.ps1` 启动本机服务。新账号请先完成档案，再与 AI 生成方案。

本项目只监听 `127.0.0.1`，没有配置公网部署。更换电脑后需要重新配置凭据，仓库不包含用户数据或本机密码。

## 数据与迁移

运行时只使用 MySQL。表结构见 [schema.sql](schema.sql)。若已有旧版 `data/stride.sqlite3`，运行 `python migrate_mysql.py` 会幂等迁移账号、会话及旧 state 存档，保留源文件；旧演示次数不转换为真实训练记录。

`*.local.json`、密钥、`data/`、数据库文件、依赖目录、模型下载与构建产物都在忽略清单内。模型和前端产物通过启动准备脚本重建。

## 开发和测试

修改前端后执行 `npm.cmd run build --prefix frontend`；修改 Python 后端后重启服务。

```powershell
# 真实 MySQL 集成测试，创建并清理独立临时测试库
python -m unittest test_fitness -v

# 姿态状态机测试
npm.cmd test --prefix frontend

# 浏览器测试：先在另一个终端启动隔离测试服务
python qa_server.py
node qa_browser.cjs

# 可选：真实 API 联调，会消耗少量 DeepSeek 额度
python qa_deepseek.py
```

浏览器测试使用 Edge 和随开发依赖安装的 Playwright。测试服务监听 `8766`，使用独立 MySQL 测试库、内存邮件替身和测试验证码，不发送真实测试邮件。首次运行会下载 MediaPipe 官方测试图片。正常按 Ctrl+C 退出测试服务后清理它创建的库。

当前验证覆盖 12 项数据库集成测试、5 项姿态规则测试、8 个页面的 4 种宽度、浏览器训练闭环，以及真实模型推理和 DeepSeek 生成 / 更新 / 对话。自动化验证不代表真人动作准确率。

## 目录

```text
frontend/src/       Vue 页面、训练交互、姿态 Worker、语音与音乐
public/            登录页面及本地图片资源
server.py          HTTP 服务与认证入口
auth.py            QQ 邮箱验证码与会话
database.py        MySQL 连接与表结构
fitness.py         业务状态、训练记录、计划更新任务
fitness_rules.py   档案和方案校验、自适应约束
ai_service.py      DeepSeek 接口与结构化输出
catalog.json       动作与食堂搭配库
setup.ps1          安装、模型下载、构建与数据库初始化
start.ps1          本地启动
```

更详细的行为说明见 [README.txt](README.txt)。历史静态原型与本机测试截图不包含在本仓库中。

## 动作资料、示意图与配音

资料参考 [wger](https://github.com/wger-project/wger)，选用记录及逐项作者、许可在 `resources/teaching/`。固定版本的 [workout-motion](https://github.com/februarysea/FebruarySea-Design-Assets/tree/workout-motion) 动画源码已下载至 `third_party/workout-motion/`；应用运行时无需请求外部动作服务。

当前 8 项匹配示意：深蹲、后撤弓步、臀桥、平板支撑、鸟狗式、死虫式、提踵，以及组合放松中的小腿伸展。平板与伸展为静态保持，GIF 只有一帧是正常表现。热身、踏步、快走和慢跑提供文字与语音教学，暂不使用不匹配的动画。动画不扩大摄像头识别范围，也不会改变 AI 可用动作白名单。

动画采用 **PolyForm Noncommercial 1.0.0**，适用于许可范围内的非商业毕业设计；不能直接用于商业产品。wger 数据有逐项 CC 许可，中文教学改写按 CC BY-SA 4.0 发布。完整出处与声明见 `THIRD_PARTY_NOTICES.md`。

- `resources/teaching/lessons.zh-CN.json`：教学和配音文案的唯一编辑源。
- `voice-pack/教学文案.txt`：按动作逐条阅读和录制。
- `voice-pack/教学文案.csv`：UTF-8 BOM，适合表格整理、批量生成语音。
- `voice-pack/voice-manifest.json`：91 条文案的稳定 ID、场景、触发说明及建议 MP3 文件名。
- `public/exercises/voice-script-pack.zh-CN.zip`：可直接下载的完整文案包。
- `public/exercises/`：本地示意图、GIF、来源声明与素材索引。

**尚未生成音频文件**。页面试听使用系统语音；训练已使用新的开组引导及现有摄像头规则的纠错文案。其他场景保留供后续录制、审核和接入，不能将文件复制进目录就视为已经启用。详细录音与触发建议见 `voice-pack/README.txt`。

修改文案后重建包及前端：

```powershell
python tools/export_voice_pack.py
npm.cmd run build --prefix frontend
```

重新生成全部 SVG/GIF（使用已安装的 Edge，不需要云端服务）：

```powershell
node tools/build_exercise_assets.mjs
```

新增教学交互回归：在单独终端运行 `python qa_server.py`，再执行 `node qa_teaching.cjs`。该服务器使用独立测试 MySQL 数据库和假邮件发送，不向真实邮箱发信。
