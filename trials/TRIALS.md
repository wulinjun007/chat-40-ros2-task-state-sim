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