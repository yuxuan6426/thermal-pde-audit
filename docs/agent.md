# thermal-pde-audit · 检索与复用

[English](agent.en.md) · [README](../README.md) · [Pages](https://yuxuan6426.github.io/thermal-pde-audit/) · [JSON](../agent.json)

浏览器按项目的显式差分格式计算。两条预设取自 examples。设备对照读取 results/skill_entry_gpu_validation 中的 32 个内部点。

在仓库根目录运行以下命令。检索只读取任务元数据和选中的文件，不执行示例中的命令。 Python 3.10+

```sh
python scripts/reuse.py list
python scripts/reuse.py search baseline
python scripts/reuse.py show baseline
```

成功时返回一行 JSON，退出码 0。空搜索结果有效。未知任务或空查询返回 2，文件缺失或来源变化返回 1。错误写入标准错误流。用 `source.path` 和 `source.line` 标注本地出处。

## baseline · 复算 0.1 秒的温度场

用 baseline 复核短时算例，返回边界、内部点数和相对 L₂ 误差。

```sh
python scripts/reuse.py show baseline
```

在仓库根目录安装项目后运行。用同一网格的解析解作为参考。 [`src/thermal_pde_audit/cli.py`](https://github.com/yuxuan6426/thermal-pde-audit/blob/main/src/thermal_pde_audit/cli.py#L170)

32 个内部点加两个端点。相对 L₂ 误差约 6.47904 × 10⁻⁶。

在根目录复核

```sh
python -m thermal_pde_audit.cli baseline --input examples/minimal_heat.json
```


## stability · 加密网格后要走多少步？

从标准算例推导 32 个内部点的步数下限，再算 64 点，保留原始文件。

```sh
python scripts/reuse.py show stability
```

空间步长是棒长除以内部点数加一。显式格式要求 r ≤ 0.5。 [`src/thermal_pde_audit/classical_solver.py`](https://github.com/yuxuan6426/thermal-pde-audit/blob/main/src/thermal_pde_audit/classical_solver.py#L89)

32 点至少 131 步，64 点至少 507 步。标准 200 步只满足前者。

在根目录复核

```sh
python -m thermal_pde_audit.cli baseline --input examples/standard_heat.json
```


## plan · 把中文实验条件换成 SI 单位

把 10 毫米、0.1 秒的任务解析为计划，区分显式输入和默认值。

```sh
python scripts/reuse.py show plan
```

只解析白名单参数，检查默认值来源。 [`src/thermal_pde_audit/parser.py`](https://github.com/yuxuan6426/thermal-pde-audit/blob/main/src/thermal_pde_audit/parser.py#L150)

计划为 ready，长度 0.01 m，热扩散率 10⁻⁶ m²/s，时间步为 50。

在根目录复核

```sh
python -m thermal_pde_audit.cli plan-text --text "长度10毫米，热扩散率1e-6平方米每秒，初始温升100K，计算0.1秒，使用32个空间点和50个时间步"
```


## device · 核对壁仞 GPU 与 CPU 结果

验证归档并独立重算 32 个点中的 CPU/GPU 最大温差。报告实测记录路径和单位。

```sh
python scripts/reuse.py show device
```

验证归档文件中的设备路由、双 SUPA 和误差分层。 [`src/thermal_pde_audit/evidence_validation.py`](https://github.com/yuxuan6426/thermal-pde-audit/blob/main/src/thermal_pde_audit/evidence_validation.py#L34)

12 项核验通过，最大场差约为 0.00011325 K。

在根目录复核

```sh
python -m thermal_pde_audit.cli validate-result --result-dir results/skill_entry_gpu_validation --require-gpu --require-supa --require-custom-supa --require-error-decomposition --require-natural-language
```


## profiles · 哪些参数有实验证据？

核对参数档案与原始扫描。说明哪些输入需要重新验证。

```sh
python scripts/reuse.py show profiles
```

按傅里叶数和空间网格精确匹配公开扫描记录。 [`src/thermal_pde_audit/profile_evidence.py`](https://github.com/yuxuan6426/thermal-pde-audit/blob/main/src/thermal_pde_audit/profile_evidence.py#L33)

14 个参数档案对应 14 组实测证据，不能外推到未验证的网格。

在根目录复核

```sh
python -m thermal_pde_audit.cli validate-profiles
```


## evidence · 核对复现记录

列出交互记录数和核验项，指出如何回查原始文件。

```sh
python scripts/reuse.py show evidence
```

把 Agent 交互记录和引用的验证文件逐一对应。 [`src/thermal_pde_audit/interaction_validation.py`](https://github.com/yuxuan6426/thermal-pde-audit/blob/main/src/thermal_pde_audit/interaction_validation.py#L55)

7 条交互记录通过 4 项文件核验。

在根目录复核

```sh
python -m thermal_pde_audit.cli validate-interactions
```

## 使用范围与维护

区分本次 CPU 计算与归档设备数据。未经授权不启动远程作业。 仅适用于一维均匀材料、零温升边界和第一正弦模态。运行完整线路和双 SUPA 审计需匹配的 UnitaryLab 与壁仞环境。

修改求解器后运行 pytest、CPU 检查和档案验证。保留既有实验记录。

MIT · 复用时保留版权与许可声明。
