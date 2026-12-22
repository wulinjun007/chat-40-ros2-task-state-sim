# 对话 40｜ROS 2 任务状态模拟数据集：「工业示教器·警示黄黑」— 完整报告

在线页面：https://wulinjun007.github.io/chat-40-ros2-task-state-sim/  
仓库：https://github.com/wulinjun007/chat-40-ros2-task-state-sim  
来源对话：用户 Grok 对话「ROS 2任务状态模拟数据集生成」（导出于 /workspace/grok_chats/40.md）

> **只是软件模拟**：没有连接任何机器人或真实设备。这里的结果只能说明界面逻辑对不对，**不能当作整机安全验证**。
>
> **数据来源说明**：需求来自这段 Grok 对话（来源：用户 Grok 对话，未独立核验）。对话说生成了 Excel 附件《ROS2_机器人任务状态模拟数据集_100序列.xlsx》，附件不在导出里，无法打开核对。本站的 100 组序列是我按 ROS 2 公开定义重新生成的（种子 20261217，可重复），和对话里的数据集不是同一份。状态编号来自 ros2/rcl_interfaces 的 action_msgs/msg/GoalStatus，转移规则来自 ros2/rcl 的 goal_state_machine.c，两份原文摘录在 samples/。阈值标「建议值」，判断标「推断」。时间均为上海时间。

## 01 需求重写

### 专家 4 问

| 问题 | 回答 |
|---|---|
| 这份数据集给谁用？ | 设计机器人或自动化设备任务界面的交互设计师和前端，用来测试“状态显示对不对”（推断）。 |
| 要覆盖哪些情境？ | 用户列出：待执行、执行中、取消中、已取消、失败、断线、重连、重复反馈、过期。本站另外加了正常完成、取消晚了一步、两个任务并行，共 10 种，每种 10 组。 |
| 检查什么？ | 用户列出四类：错误完成提示、状态覆盖、重复操作、缺少恢复入口。本站对每条事件分别给出常见错误写法和稳健写法的界面，再自动判定。 |
| 每条事件要有什么？ | 用户要求：事件编号、任务编号、时间顺序、界面预期反馈、用户可执行操作、错误判定依据。导出的 CSV 都有这些列。 |

### 重写后的需求（①–⑤）

① 目标：一套纯软件模拟的机器人任务状态事件序列，能逐步回放，并能自动检查四类界面问题。  
② 范围：100 组、654 条事件；10 种场景各 10 组。  
③ 交付物：网页「任务状态回放台」（回放、自己编排、统计、导出）、本报告、transitions / fast-check / xstate 试跑。  
④ 验收：同种子生成结果相同；稳健写法四类问题为 0；错误写法在对应场景能被检出；转移判定与 transitions、xstate 一致；页面 HTTP 200。  
⑤ 约束：不连接实体设备；不把界面测试结果说成整机安全验证。

### 和 HMI 主线的关系

较强。座舱里的自动泊车、远程召唤、OTA 升级，都是“下发任务 → 执行 → 可能取消或失败”的过程，界面同样会遇到取消中、断线、旧消息晚到的问题（推断）。本站的四类检查可以直接改写成座舱任务状态的走查清单。

## 02 年薪分层 AI 思维（全部为推断）

| 层级 | 怎么用 AI 做这件事 | 评估闭环 | 对抗检查 | 目标函数 |
|---|---|---|---|---|
| 30–80w | 让 AI 生成一份状态表格（就是这段对话） | 看行数 | 没有 | 条数 |
| 100–300w | 按公开状态机生成序列 + 两种界面写法对照 + 自动判定（本站） | 四类问题计数、属性测试 | 随机序列找反例 | 漏检数 |
| 500w–千万 | 机器人或座舱任务界面的状态一致性测试平台 | 线上状态显示错误率 | 故障注入：断线、乱序、重复 | 状态显示错误率 |
| 上亿 | 自动驾驶与机器人系统的人机交互安全评估体系 | 真实事故与接管数据 | 独立安全审查 | 安全事件率 |

注：层级只是思维方式对照，不代表做这件事能挣到对应收入。

## 03 GitHub 仓库核验

核验时间 2026-12-17 18:46 上海时间；通过 GitHub 连接器逐个读取仓库信息与最新提交。许可证为 NOASSERTION 的表示 GitHub 没能自动识别；为空的标“未标注（待核验）”。分数是我按本方向需要打的，属于推断。

权重：适配 40 / 协同 30 / 追踪恢复 20 / 维护许可 10。

| # | 仓库 | ★ | 许可证 | 最新提交（上海时间） | 适配/协同/追踪/维护 | 总分 | 标注 | 用途 | 说明 |
|---|---|---|---|---|---|---|---|---|---|
| 1 | [statelyai/xstate](https://github.com/statelyai/xstate) | 30661 | MIT | 3d47cfc · 2026-12-16 09:12 | 33 / 26 / 17 / 9 | **85** | 实测通过 | JS 状态机与状态图 | t3：110 个任务的最终状态与本站引擎 110/110 一致 |
| 2 | [pytransitions/transitions](https://github.com/pytransitions/transitions) | 6612 | MIT | bd42b38 · 2025-09-10 00:42 | 34 / 24 / 16 / 8 | **82** | 实测通过 | Python 有限状态机 | t1：369 条状态事件，359 条接受、10 条拒绝，与 rcl 转移表判定 369/369 一致；最新提交 2025-09 |
| 3 | [ros2/rcl_interfaces](https://github.com/ros2/rcl_interfaces) | 61 | Apache-2.0 | 56800da · 2026-10-23 18:46 | 36 / 22 / 14 / 9 | **81** | 源码或文档可见 | GoalStatus.msg 等接口定义 | 状态编号 0–6 的出处 |
| 4 | [ros2/rclcpp](https://github.com/ros2/rclcpp) | 832 | Apache-2.0 | b987383 · 2026-12-17 17:28 | 32 / 24 / 16 / 9 | **81** | 源码或文档可见 | C++ 客户端库 | 动作目标状态机在 rcl |
| 5 | [ros2/rclpy](https://github.com/ros2/rclpy) | 490 | Apache-2.0 | ae540e9 · 2026-12-12 00:09 | 30 / 22 / 15 / 9 | **76** | 源码或文档可见 | Python 客户端库 | 同上 |
| 6 | [BehaviorTree/BehaviorTree.CPP](https://github.com/BehaviorTree/BehaviorTree.CPP) | 4340 | MIT | 4a4d1ca · 2026-12-14 15:13 | 28 / 24 / 15 / 9 | **76** | 源码或文档可见 | 行为树 | 任务编排与恢复节点 |
| 7 | [RobotWebTools/rosbridge_suite](https://github.com/RobotWebTools/rosbridge_suite) | 1260 | BSD-3-Clause | 707bbb4 · 2026-12-04 20:16 | 28 / 24 / 16 / 8 | **76** | 源码或文档可见 | WebSocket 桥接 ROS | 网页界面接收状态的通道 |
| 8 | [ros-navigation/navigation2](https://github.com/ros-navigation/navigation2) | 5225 | NOASSERTION | 2944f81 · 2026-12-17 10:03 | 30 / 24 / 15 / 6 | **75** | 源码或文档可见 | 导航栈，大量使用动作 | 取消、失败、恢复的真实用法参考 |
| 9 | [RobotWebTools/roslibjs](https://github.com/RobotWebTools/roslibjs) | 833 | 未标注（待核验） | 4e74127 · 2026-12-13 18:27 | 26 / 24 / 15 / 6 | **71** | 源码或文档可见 | 浏览器端 ROS 客户端 | 许可证字段为空，待核验 |
| 10 | [RobotWebTools/rclnodejs](https://github.com/RobotWebTools/rclnodejs) | 455 | Apache-2.0 | efe08f3 · 2026-12-16 11:04 | 24 / 22 / 14 / 9 | **69** | 源码或文档可见 | Node.js 客户端库 |  |
| 11 | [ros2/rosbag2](https://github.com/ros2/rosbag2) | 453 | Apache-2.0 | de2c32d · 2026-12-17 16:27 | 24 / 18 / 18 / 9 | **69** | 源码或文档可见 | 录制与回放 | 可回放真实状态序列 |
| 12 | [HypothesisWorks/hypothesis](https://github.com/HypothesisWorks/hypothesis) | 9418 | NOASSERTION | 446ed4f · 2026-12-17 13:46 | 26 / 18 / 14 / 6 | **64** | 源码或文档可见 | Python 属性测试 | 与 fast-check 同类 |
| 13 | [PlotJuggler/PlotJuggler](https://github.com/PlotJuggler/PlotJuggler) | 6394 | MPL-2.0 | 6a66d7d · 2026-12-11 16:06 | 20 / 18 / 17 / 8 | **63** | 源码或文档可见 | 时间序列可视化 | 查看状态随时间变化 |
| 14 | [ros2/examples](https://github.com/ros2/examples) | 996 | Apache-2.0 | 74deefc · 2026-11-03 05:23 | 22 / 18 / 10 / 9 | **59** | 源码或文档可见 | 官方示例 | 动作客户端/服务端示例 |
| 15 | [AlexandreDecan/sismic](https://github.com/AlexandreDecan/sismic) | 175 | LGPL-3.0 | 5c930ca · 2026-12-15 18:47 | 20 / 16 / 14 / 7 | **57** | 源码或文档可见 | 状态图解释与检查 | Python |
| 16 | [ros2/ros2cli](https://github.com/ros2/ros2cli) | 276 | Apache-2.0 | e2870aa · 2026-12-17 17:10 | 18 / 16 / 10 / 9 | **53** | 源码或文档可见 | 命令行工具 | 查看动作状态 |
| 17 | [ros2/demos](https://github.com/ros2/demos) | 660 | Apache-2.0 | cdda909 · 2026-12-16 07:03 | 18 / 16 / 10 / 9 | **53** | 源码或文档可见 | 官方演示 | 包含动作示例 |

每仓一张图：media/repos/01.svg – 17.svg。三分支图：media/branches.svg。

![三分支图](media/branches.svg)

### Top3 试跑

按分数排名，前两名是 statelyai/xstate（85）和 pytransitions/transitions（82），第三名是 ros2/rcl_interfaces（81），它是 GoalStatus.msg 的出处，作为定义依据引用，不单独试跑。实际试跑的是 transitions、fast-check 和 xstate，结果在 trials/t*_result.json。fast-check 没有列入 17 个仓库的评分表，它是 JS 的属性测试库，和表里的 Hypothesis 同类。

| 试跑 | 工具 | 做了什么 | 结果 | 状态 |
|---|---|---|---|---|
| t1 | pytransitions/transitions 0.9.3 | 按 ros2/rcl 的 goal_state_machine.c 转移表建状态机，逐条重放 100 组序列里的 369 条状态事件 | 359 条被接受、10 条被拒绝；与本站引擎的判定 369/369 一致；被拒的 10 条都是过时或非法的转移 | 实测通过 |
| t2 | fast-check 5.0.1 | 随机生成事件序列 3000 次：检查稳健写法的四类问题是否恒为 0；再检查错误写法能否找到反例 | 稳健写法 3000 次没有失败；错误写法找到最小反例：只发生一次“断线”，就因为没有恢复入口而失败。另用 3000 次随机序列核对转移表，没有失败 | 实测通过 |
| t3 | statelyai/xstate 5.33.5 | 用 xstate 按同一张转移表建机器，比较 110 个任务的最终状态 | 110/110 与本站引擎一致 | 实测通过 |

复制运行：

~~~bash
npm i --prefix trials fast-check xstate
python3 -m venv venv && venv/bin/pip install transitions
node trials/export.cjs
venv/bin/python trials/t1_transitions.py
node trials/t2_fastcheck.cjs
node trials/t3_xstate.cjs
~~~

结论：状态转移本身用现成的状态机库就能核对清楚。界面出错主要不在转移表，而在“怎么显示”：把结果返回当成完成、让旧消息覆盖新状态、断线后不给恢复入口。这些要靠界面层的规则和测试来防。

### 最值得移植的机制

**rcl 的“显式转移表”**：哪些状态能变到哪些状态写成一张表，表外的转移一律拒绝。界面收到状态消息时先查表：不合法或时间戳更早的消息直接丢弃，并记日志，而不是照单显示。本站稳健写法就是这样做的，所以旧消息晚到时不会覆盖已经结束的状态。

## 04 第一性原理

| 问题 | 回答 |
|---|---|
| 1 用户看任务界面想知道什么？ | 现在在做什么、做完没有、出了问题我能做什么。 |
| 2 为什么会显示“完成”但其实没完成？ | 把“收到结果”当成“成功”，没有看结果里的状态。 |
| 3 状态为什么会被覆盖？ | 消息可能晚到或乱序，界面按到达顺序显示。 |
| 4 重复操作从哪来？ | 重复的反馈消息，或者取消中还能再按取消。 |
| 5 为什么恢复入口重要？ | 失败、取消、断线之后，用户需要知道下一步能做什么。 |
| 6 怎么证明界面逻辑对？ | 用带标准过程的序列回放，对比界面显示和服务端真实状态。 |
| 7 这能说明机器人安全吗？ | 不能。只说明界面逻辑，整机安全要另行验证。 |

**结论行动**：把四类检查写成一张座舱任务状态走查表，挑自动泊车或 OTA 的状态流程，用本站的编排功能手工走一遍，记录哪些状态缺少恢复入口。结果只作为界面设计参考。

## 05 建站说明

- 视觉风格：**工业示教器·警示黄黑**。示教器外壳安全黄、黑黄斜纹警示条、急停红、炭黑屏框、琥珀与绿色指示灯，粗体字和凸起按键。已登记在 STYLES_CLAIMED.md，没有紫蓝渐变。
- 交互工具：**任务状态回放台**，包括：
  - 逐步回放：选场景和序列，按下一步，三块屏幕分别显示服务端真实状态、常见错误写法、稳健写法，问题自动标出
  - 自己编排：按按钮追加状态和事件，实时比较两种写法
  - 统计：四类问题出现的序列数、按场景统计、对话数字复算，可导出 CSV / JSON
- 图片：黄色示教器、笔记本状态图 2 张，均为 AI 生成，已在页面标注。
- 部署：main 与 gh-pages 两个分支，Pages 只从 gh-pages 提供，含 .nojekyll。

### 交付物：本站 100 组的统计（按序列计数）

| 问题 | 常见错误写法 | 稳健写法 |
|---|---|---|
| 错误完成提示 | 43 | 0 |
| 状态覆盖 | 20 | 0 |
| 重复操作 | 50 | 0 |
| 缺少恢复入口 | 63 | 0 |

按场景（常见错误写法）：

| 场景 | 组 | 错误完成 | 覆盖 | 重复 | 无恢复 |
|---|---|---|---|---|---|
| 正常完成 | 10 | 0 | 0 | 0 | 0 |
| 执行中取消 | 10 | 10 | 0 | 10 | 10 |
| 取消晚了一步（仍成功） | 10 | 0 | 0 | 10 | 0 |
| 执行失败 | 10 | 10 | 0 | 0 | 10 |
| 断线后重连 | 10 | 0 | 0 | 0 | 10 |
| 重复反馈 | 10 | 0 | 0 | 10 | 0 |
| 过时消息晚到 | 10 | 3 | 10 | 10 | 3 |
| 结果过期 | 10 | 0 | 0 | 0 | 10 |
| 待执行时取消 | 10 | 10 | 0 | 10 | 10 |
| 两个任务并行 | 10 | 10 | 10 | 0 | 10 |

事件类型：status 369、feedback 112、result 90、user 33、net_down 20、net_up 20、expire 10。

### 交付物：对话数字复算

| 项目 | 对话原数（来源：用户 Grok 对话，未独立核验） | 复算 | 说明 |
|---|---|---|---|
| 事件总数 | 440 条 | 150 + 80 + 80 + 60 + 30 + 30 + 10 = 440 | 与状态计数之和一致 |
| 四类问题 | 60 / 40 / 20 / 50 组 | 合计 170 > 100 | 一组可以同时算进几类，对话没有说明 |
| 本站数据集 | — | 100 组、654 条事件 | 重新生成，不能与对话数字互相印证 |
| 本站四类问题（错误写法） | — | 43 / 20 / 50 / 63 组（按序列计数，共 100 组） | 稳健写法四类都是 0 |

## 06 100× 分析（只分析，不改代码）

| 放大 100 倍的是什么 | 会先坏掉什么 | 应对（分析） |
|---|---|---|
| 序列从 100 组到 1 万组 | 人工回放不过来 | 批量判定，只回放有问题的 |
| 任务并行从 2 个到几十个 | 任务编号串台更难发现 | 每条消息都带任务编号并校验 |
| 接入真实 rosbag | 时间戳和网络延迟更复杂 | 用真实录制数据回放 |
| 界面种类变多 | 每种界面写法不同 | 把四类判定做成通用规则 |
| 多人测试 | 结果无法汇总 | 导出 CSV 汇总 |
| 用于安全相关界面 | 被误当成安全验证 | 始终标注“软件模拟” |

## 07 20 个风险（对照 HMI 主线）

| # | 风险 | 对 HMI 主线影响 | 处置 |
|---|---|---|---|
| 1 | 占用转岗准备时间 | 中 | 每周上限 2 小时（建议值） |
| 2 | 被当成整机安全验证 | 高 | 页面和报告都写明只是软件模拟 |
| 3 | 状态定义理解错 | 中 | 引用 GoalStatus.msg 原文 |
| 4 | 转移表理解错 | 中 | 引用 goal_state_machine.c，并用两个库对照 |
| 5 | 错误写法设计得太夸张 | 低 | 按常见写法设计，正常场景不误报 |
| 6 | 对话数字无法核对 | 低 | 复算并说明附件不在导出里 |
| 7 | 随机种子变化 | 低 | 固定种子 |
| 8 | 断线与过期的定义不清 | 中 | 在判定依据里写明 |
| 9 | 多任务显示混乱 | 中 | 按任务编号分开显示 |
| 10 | 与 HMI 场景差异 | 低 | 只借用状态检查方法 |
| 11 | 自动播放太快看不清 | 低 | 可暂停、可单步 |
| 12 | 手机上表格过宽 | 低 | 已修复横向溢出 |
| 13 | 许可证不清 | 低 | 空值标注待核验 |
| 14 | 依赖库版本变化 | 低 | 记录版本号 |
| 15 | 误以为覆盖所有异常 | 中 | 说明只覆盖 10 种场景 |
| 16 | 导出文件过大 | 低 | 654 行 |
| 17 | 颜色对色弱不友好 | 低 | 问题同时用文字标出 |
| 18 | 把模拟数据当真实日志 | 低 | 标注“模拟” |
| 19 | 维护成本 | 低 | 纯前端 |
| 20 | 过度扩展到真实设备 | 中 | 明确不做设备连接 |

## 08 20 个心智模型 + 额外模型

| # | 模型 | 用法 |
|---|---|---|
| 1 | 状态机 | 状态和转移写成表 |
| 2 | 单一事实来源 | 以服务端状态为准 |
| 3 | 幂等 | 重复消息不重复提示 |
| 4 | 顺序保证 | 用时间戳判断新旧 |
| 5 | 失败可见 | 失败要说清楚并给出口 |
| 6 | 可恢复 | 每个异常状态都有恢复入口 |
| 7 | 防御式设计 | 表外转移一律拒绝 |
| 8 | 属性测试 | 随机序列验证不变式 |
| 9 | 最小反例 | fast-check 缩小反例 |
| 10 | 对照组 | 错误写法与稳健写法并排 |
| 11 | 故障注入 | 断线、乱序、重复 |
| 12 | 可重复 | 固定种子 |
| 13 | 边界条件 | 取消晚了一步 |
| 14 | 竞态 | 取消与成功同时发生 |
| 15 | 反馈及时 | 状态变化要及时显示 |
| 16 | 认知负荷 | 状态文案简短明确 |
| 17 | 预先验尸 | 先想“界面会怎么说错” |
| 18 | 可追溯 | 每条事件有判定依据 |
| 19 | 分层 | 状态机与界面显示分开 |
| 20 | 范围声明 | 软件模拟不等于安全验证 |
| 额外 | 任务编号隔离 | 并行任务互不串台 |
| 额外 | 结果与状态分开 | 收到结果不等于成功 |

## 09 五轮去 AI 味

详见 iterations/ROUND_LOG.md。

- **R1 手机上整页能左右拖动**：390px 宽的手机上页面宽 420px。原因是左侧示教器面板里的场景按钮没有收缩，把网格列撑宽了。
- **R2 编排区有一个空白长条**：“自己编排一组”还没加任何事件时，下面的事件列表仍显示成一个浅色空框，像是加载失败。
- **R3 修手机溢出时把表格改成了块级**：R1 时顺手给 .tbl 加了 display:block，统计表会按内容收缩，右边空出一块，和旁边的面板对不齐。
- **R4 复算说明里“654 条事件”位置容易误读**：报告复算表里本站四类问题一行写成“43 / 20 / 50 / 63 组，共 654 条事件里”，读起来像 654 是问题数。
- **R5 三分支图的脚注**：三分支图底部没有说明“纯软件模拟”，单独看图时容易被当成真实机器人测试。

<a id="verify"></a>
## 10 验证（#verify）

更新于 2026-12-22 17:50 上海时间。本节只放验证结果，命令都可复制重跑。

| 项 | 结果 | 命令 / 证据 |
|---|---|---|
| 引擎单测 | 17 / 17 通过 | node tests/*.test.cjs → tests/unit_result.json |
| 交互测试（本地） | 24 / 24 通过 | node tests/ui.cjs http://localhost:PORT/ → tests/ui_result.json |
| 交互测试（线上） | 24 / 24 通过 | node tests/ui.cjs https://wulinjun007.github.io/chat-40-ros2-task-state-sim/ |
| 试跑 t1（transitions 0.9.3） | 实测通过 | trials/t1_result.json |
| 试跑 t2（fast-check 5.0.1） | 实测通过 | trials/t2_result.json |
| 试跑 t3（xstate 5.33.5） | 实测通过 | trials/t3_result.json |
| 部署 | main 5d67d0e · gh-pages 5d67d0e（Pages 只从 gh-pages 提供，含 .nojekyll）。这是本次更新前的最终提交；更新本行会产生新提交，以仓库最新提交为准 | GitHub 连接器 pushFiles（整批一次提交，未逐文件上传） |

### curl HEAD

```
# curl -sI，2026-12-22 17:50 上海时间
200 https://wulinjun007.github.io/chat-40-ros2-task-state-sim/
200 https://wulinjun007.github.io/chat-40-ros2-task-state-sim/.nojekyll
200 https://wulinjun007.github.io/chat-40-ros2-task-state-sim/index.html
200 https://wulinjun007.github.io/chat-40-ros2-task-state-sim/app.js
200 https://wulinjun007.github.io/chat-40-ros2-task-state-sim/styles.css
200 https://wulinjun007.github.io/chat-40-ros2-task-state-sim/report.md
200 https://wulinjun007.github.io/chat-40-ros2-task-state-sim/README.md
200 https://wulinjun007.github.io/chat-40-ros2-task-state-sim/LICENSE
200 https://wulinjun007.github.io/chat-40-ros2-task-state-sim/iterations/ROUND_LOG.md
200 https://wulinjun007.github.io/chat-40-ros2-task-state-sim/media/branches.svg
200 https://wulinjun007.github.io/chat-40-ros2-task-state-sim/media/hero-ai.svg
200 https://wulinjun007.github.io/chat-40-ros2-task-state-sim/media/sketch-ai.svg
200 https://wulinjun007.github.io/chat-40-ros2-task-state-sim/media/repos/01.svg
200 https://wulinjun007.github.io/chat-40-ros2-task-state-sim/samples/verified-repos.json
200 https://wulinjun007.github.io/chat-40-ros2-task-state-sim/lib/sim.js
```

### 说明

- 插图为二进制 JPEG，连接器只能推送文本，所以把压缩后的图以 data URI 包进 media/hero-ai.svg、media/sketch-ai.svg（仍是同一张 AI 生成图）；原图与截图保留在本地 /workspace/chat-sites/40-ros2-task-state-sim/，没有上传。
- GitHub 读取（仓库核验）走连接器，无法直接套 shell 的 flock，改为同一单元内串行、每次间隔 ≥1.1 秒；推送期间由后台进程持有 /tmp/sidebiz-github.lock 与 /tmp/sidebiz-push.lock，浏览器测试套 /tmp/sidebiz-browser.lock。
- trials/node_modules 未推送；重跑请先 npm i。
