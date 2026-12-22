# pytransitions：用 ros2/rcl 的转移表建状态机，逐条重放 100 组序列的状态事件，与引擎判定对照
import json, time
from transitions import Machine, MachineError
d = json.load(open("trials/out/dataset.json", encoding="utf-8"))
STATES = ["NONE", "ACCEPTED", "EXECUTING", "CANCELING", "SUCCEEDED", "CANCELED", "ABORTED"]
T = [["send_goal", "NONE", "ACCEPTED"], ["execute", "ACCEPTED", "EXECUTING"], ["cancel_goal", "ACCEPTED", "CANCELING"], ["cancel_goal", "EXECUTING", "CANCELING"],
     ["succeed", "EXECUTING", "SUCCEEDED"], ["abort", "EXECUTING", "ABORTED"], ["succeed", "CANCELING", "SUCCEEDED"], ["abort", "CANCELING", "ABORTED"], ["canceled", "CANCELING", "CANCELED"]]
TRIG = {}
for tr, a, b in T: TRIG[(a, b)] = tr
class G: pass
t0 = time.time(); stats = {"status_events": 0, "accepted": 0, "rejected": 0, "agree": 0, "disagree": 0, "stale_rejected_by_table": 0, "stale_total": 0}
for seq, notes in zip(d["sequences"], d["notes"]):
    goals = {}
    for e, note in zip(seq["events"], notes):
        if e["kind"] != "status": continue
        stats["status_events"] += 1
        g = goals.get(e["goal"])
        if g is None:
            g = G(); Machine(model=g, states=STATES, transitions=T, initial="NONE", auto_transitions=False); goals[e["goal"]] = g
        target = STATES[e["status"]]
        if g.state == target: ok = True  # 同状态重复发布（GoalStatusArray 周期发布）不算转移
        else:
            tr = TRIG.get((g.state, target))
            try:
                if tr is None: raise MachineError("no transition")
                getattr(g, tr)(); ok = True
            except MachineError: ok = False
        stats["accepted" if ok else "rejected"] += 1
        eng_ok = note in ("ok", "dup")
        stats["agree" if ok == eng_ok else "disagree"] += 1
        if note == "stale":
            stats["stale_total"] += 1
            if not ok: stats["stale_rejected_by_table"] += 1
stats["ms"] = int((time.time() - t0) * 1000); stats["tool"] = "transitions 0.9.3"
stats["status"] = "实测通过" if stats["disagree"] == 0 else "实测受限"; stats["pass"] = stats["disagree"] == 0
json.dump(stats, open("trials/t1_result.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1); print(json.dumps(stats, ensure_ascii=False))
