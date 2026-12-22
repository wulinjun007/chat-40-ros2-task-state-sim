更新于 2026-12-22 17:46 上海时间。本节只放验证结果，命令都可复制重跑。

| 项 | 结果 | 命令 / 证据 |
|---|---|---|
| 引擎单测 | 17 / 17 通过 | node tests/*.test.cjs → tests/unit_result.json |
| 交互测试（本地） | 24 / 24 通过 | node tests/ui.cjs http://localhost:PORT/ → tests/ui_result.json |
| 交互测试（线上） | 部署后补 | node tests/ui.cjs https://wulinjun007.github.io/chat-40-ros2-task-state-sim/ |
| 试跑 t1（transitions 0.9.3） | 实测通过 | trials/t1_result.json |
| 试跑 t2（fast-check 5.0.1） | 实测通过 | trials/t2_result.json |
| 试跑 t3（xstate 5.33.5） | 实测通过 | trials/t3_result.json |
| 部署 | 部署后补 | GitHub 连接器 pushFiles（整批一次提交，未逐文件上传） |

### curl HEAD

```
（部署后补）
```

### 说明

- 插图为二进制 JPEG，连接器只能推送文本，所以把压缩后的图以 data URI 包进 media/hero-ai.svg、media/sketch-ai.svg（仍是同一张 AI 生成图）；原图与截图保留在本地 /workspace/chat-sites/40-ros2-task-state-sim/，没有上传。
- GitHub 读取（仓库核验）走连接器，无法直接套 shell 的 flock，改为同一单元内串行、每次间隔 ≥1.1 秒；推送期间由后台进程持有 /tmp/sidebiz-github.lock 与 /tmp/sidebiz-push.lock，浏览器测试套 /tmp/sidebiz-browser.lock。
- trials/node_modules 未推送；重跑请先 npm i。
