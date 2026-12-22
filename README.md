# chat-40-ros2-task-state-sim

任务状态回放台：100 组原创模拟的 ROS 2 任务状态事件序列（种子 20261217），逐步回放服务端真实状态、常见错误写法和稳健写法，自动标出错误完成提示、状态覆盖、重复操作、缺少恢复入口。

- 在线：https://wulinjun007.github.io/chat-40-ros2-task-state-sim/
- 报告：report.md（网页 #report）
- 纯软件模拟，没有连接任何设备，不构成整机安全验证。
- 需求来源：用户 Grok 对话，未独立核验。对话的 Excel 附件不在导出里，数据集为重新生成。

## 测试

~~~bash
node tests/sim.test.cjs
node tests/ui.cjs http://127.0.0.1:8740/
~~~

试跑见 trials/TRIALS.md。许可：MIT。samples/ 里的 GoalStatus.msg 与 goal_state_machine.c 摘录来自 ROS 2 仓库，遵循其 Apache-2.0 许可。
