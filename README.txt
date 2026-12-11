跃动 STRIDE · AI 自适应体能训练系统 · 基础演示版

这是可运行的应用代码，使用 Vue 3 + Element Plus、Python、本地 MySQL、DeepSeek 和浏览器内 MediaPipe Pose。
访问 http://127.0.0.1:8765/ 。只监听本机，不发布到互联网。

启动
开发机已完成验证。首次克隆请先按 README.md 配置 MySQL、邮件和 AI 凭据，再执行 setup.ps1；之后在本目录运行：
  powershell -ExecutionPolicy Bypass -File .\start.ps1
服务运行后保持窗口开启；Ctrl+C 停止。
新环境：Python 3.12、Node.js 24、MySQL 8，然后运行 setup.ps1 安装依赖、下载校验模型、构建前端并初始化库。
修改前端后运行 npm.cmd run build --prefix frontend；修改后端后重启 Python 服务。

数据库
运行时只使用 MySQL，数据库 stride_fitness。不会回退 SQLite。
mysql.local.json 仅供后端读取，包含本机连接信息，已加入忽略清单，不通过 HTTP 提供。
可参考 mysql.example.json 使用单独密码文件；也支持 MYSQL_HOST、MYSQL_PORT、MYSQL_USER、MYSQL_DATABASE、MYSQL_PASSWORD / MYSQL_PASSWORD_FILE。
首次迁移：python migrate_mysql.py。迁移记录幂等，源 data/stride.sqlite3 保留，不会删除。
旧账号、验证码摘要、会话摘要与账号原始 state 已迁入 MySQL。旧原型 state 留作存档，不将其中的演示次数转为真实训练记录。
迁移后需要核对新版个人档案；未知字段不会默认为无伤病、无忌口。
表结构定义在 database.py；schema.sql 提供同一份建表语句，便于论文查看。
账号表 users / challenges / sessions；业务表 fitness_profiles / profile_history / fitness_plans / training_sessions / plan_updates / fitness_tests / meal_logs / coach_messages / user_preferences。
备份请使用本地 MySQL 工具导出 stride_fitness，并单独妥善保管后端配置文件。

已完成的真实流程
1. QQ SMTP 邮箱验证码登录，首次验证自动注册。随机 6 位、5 分钟有效、60 秒重发间隔、5 次错误上限、频率限制、单次使用。Cookie 为 HttpOnly / SameSite=Strict。
2. 个人档案记录年龄、身高体重、目标、时间、运动频率、场地、限制、基线来源、预算、偏好和多项忌口。缺失、不适或未覆盖限制、菜品无法匹配时拦截生成，并显示具体原因。
3. DeepSeek 真实对话；AI 提取资料仅作为待确认建议，不直接覆盖档案。资料不齐时服务端限制聊天为资料收集。确认后生成训练与三餐草案，用户确认应用。
4. 服务端校验动作白名单、组数和剂量、总时长、室内外场地、预算、多忌口、训练量上限。AI 输出不合格时不应用，也不把示例计划当成成功结果。
5. 多动作训练包含热身、主训练、组间休息、放松。固定本次计划快照，支持暂停、离开页面自动暂停、检查点恢复、明确记录中断原因。
6. 浏览器本地摄像头、MediaPipe Lite 模型、CPU 推理、Worker 线程、骨骼叠加。深蹲使用可见侧面关节与阶段状态计数；平板支撑累计可识别的稳定姿态时间。遮挡、多人、低置信度不增加完成量。
7. 语音指导、动作提示与激励；音乐为 Web Audio 合成节奏，显示实际频谱。语音播放时音乐降低音量。按热身、训练、恢复切换节奏，支持关闭动效。
8. 其他动作使用真实计时或明确标注的手动记录。没有模拟摄像头计数、虚构心率或自动成绩。
9. 全部训练段与放松结束后才显示整次反馈，记录 RPE、疲劳、睡眠、饮食和不适。保存后后台汇总档案、训练、体测与饮食记录，更新下一次训练和三餐版本。
10. 疲劳、恢复不足、完成率低或漏餐时减少主训练量并延长恢复；连续稳定完成后最多小幅增加。疼痛 / 不适暂停更新。中途因疲劳停止后须重新讨论生成与恢复。工程阈值不是医疗评估。
11. 更新任务持久化、失败可重试、服务重启可恢复、同一训练不会重复生成版本。完成训练后有建议恢复时间门槛。
12. 官方体测 / 自测手工录入、CSV 模板与预览导入、同项目趋势、三餐执行打卡、训练日志、计划版本历史、CSV 导出。所有数据按账号隔离存储。

明确边界
摄像头目前只对徒手深蹲、平板支撑做基础姿态辅助。跳远距离、引体向上借力、发力大小、爆发力和医疗疲劳不能由这个单目基础版可靠测量，不会伪造这类能力。
手动或计时记录不等同于动作合格。报告区分来源；姿态帧占比也不是临床或官方体测标准分。
镜头需要本人授权、侧面全身入镜、合适光线。实际人群动作准确率尚需建立人工标注视频集评测，不能把自动化测试当成真实动作准确率。
本版不采集专业设备、私有穿戴接口、HealthKit / Health Connect；BLE 心率、更多动作与临床评估属于展望。
饮食库是常见食堂组合和参考价格，非学校实时菜单。实际原料、调料和交叉接触须现场核对；不输出精确热量处方。
语音依赖系统中文音色，音乐首次需点击。离线可处理姿态，DeepSeek 和 QQ 邮件仍需要联网。

隐私与外部服务
DeepSeek 默认模型 deepseek-flash。后端从桌面 111.txt 匹配 sk- 格式密钥；QQ SMTP 只匹配单独一行的 16 字母授权码。文件中的其他文字不会作为程序指令执行。
配置也支持 DEEPSEEK_API_KEY / DEEPSEEK_KEY_FILE、QQ_SMTP_USER / QQ_SMTP_AUTH_CODE / QQ_SMTP_AUTH_FILE；发件人配置 mail.local.json。
密码、密钥、邮件授权码不发送给前端，不写日志。摄像头画面和逐帧骨骼只在本机处理；只保存次数、完成值和质量摘要。
AI 对话会发送已确认档案、最近训练摘要、体测与饮食记录给 DeepSeek，用于真实生成与讨论。
邮件使用 smtp.qq.com:465 TLS；服务器接受邮件不代表用户已在收件箱确认。

验证入口
  python -m unittest test_fitness -v
真实 MySQL 独立临时数据库，覆盖资料门槛、限制、计划校验、账号隔离、反馈时机、锁定版本、重复请求、恢复、降量、疼痛、体测版本、饮食、OTP。
  npm.cmd test --prefix frontend
姿态规则测试：完整深蹲、画面宽高比修正、遮挡、过快 / 多人、平板计时。
  python qa_server.py
  node qa_browser.cjs
浏览器测试需 Playwright 和 Edge，测试服务只监听 8766，单独 MySQL 测试库、内存邮件替身、固定测试验证码；不会影响正式 8765 服务，也不会向测试邮箱发信。退出测试服务时删除它创建的临时库。
  python qa_deepseek.py
单独测试库进行真实 DeepSeek 生成、训练后降量更新和对话，会消耗少量 API 额度。
浏览器测试的标准姿态图片来自 https://storage.googleapis.com/mediapipe-assets/pose.jpg ，仅供模型推理检查；不作为训练成绩。
截图与验证记录在 data/qa/，不会显示在用户报告中。
旧静态原型仅在原开发机留档，不包含在本仓库。正式入口为 server.py 与 frontend/src。

主要文件
frontend/src/App.vue：页面与导航；components/：档案、AI、计划、训练、饮食、体测与报告。
frontend/src/pose.worker.js / pose-rules.js：本地推理与可见姿态规则。
frontend/src/audio.js：音乐、频谱、语音与音量避让。
server.py：本地 HTTP 与认证入口；auth.py：邮箱登录；database.py：MySQL 连接与表结构。
fitness.py：账号业务、训练状态机、后台更新任务；fitness_rules.py：独立规则与校验。
ai_service.py：DeepSeek 调用与响应结构；catalog.json：动作与食堂库。
public/ui/：Vue 构建产物；public/models/：本地模型与 WASM；public/login.*：登录门面。

参考接口
https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker/web_js
https://api-docs.deepseek.com/api/create-chat-completion/
https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia
https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis
https://vuejs.org/guide/quick-start.html
https://element-plus.org/en-US/guide/installation.html
