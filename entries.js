window.ENTRIES = [
  {
    "id": "baseline",
    "title": "复算 0.1 秒的温度场",
    "en": "Recompute the 0.1 s field",
    "path": "src/thermal_pde_audit/cli.py",
    "anchor": "if args.command == \"baseline\"",
    "tags": [
      "热传导",
      "误差",
      "L2",
      "CPU",
      "基线",
      "temperature",
      "heat"
    ],
    "evidence": [
      "在仓库根目录安装项目后运行。用同一网格的解析解作为参考。",
      "Run after installing the package from the checkout. Both fields use the same grid."
    ],
    "request": [
      "用 baseline 复核短时算例，返回边界、内部点数和相对 L₂ 误差。",
      "Check the short baseline. Report the boundaries, interior point count and relative L₂ error."
    ],
    "expected": [
      "32 个内部点加两个端点。相对 L₂ 误差约 6.47904 × 10⁻⁶。",
      "32 interior points plus both ends. Relative L₂ error is about 6.47904 × 10⁻⁶."
    ],
    "command": "python -m thermal_pde_audit.cli baseline --input examples/minimal_heat.json",
    "url": "https://github.com/yuxuan6426/thermal-pde-audit/blob/main/src/thermal_pde_audit/cli.py#L170",
    "lookup": "python scripts/reuse.py show baseline"
  },
  {
    "id": "stability",
    "title": "加密网格后要走多少步？",
    "en": "How many steps does a finer grid need?",
    "path": "src/thermal_pde_audit/classical_solver.py",
    "anchor": "def stability_diagnostic",
    "tags": [
      "时间步",
      "有限差分",
      "稳定性",
      "stability",
      "mesh",
      "steps"
    ],
    "evidence": [
      "空间步长是棒长除以内部点数加一。显式格式要求 r ≤ 0.5。",
      "Divide rod length by the interior count plus one. Explicit steps require r ≤ 0.5."
    ],
    "request": [
      "从标准算例推导 32 个内部点的步数下限，再算 64 点，保留原始文件。",
      "Derive the minimum step count for 32 and then 64 interior points on the standard input. Keep the original files intact."
    ],
    "expected": [
      "32 点至少 131 步，64 点至少 507 步。标准 200 步只满足前者。",
      "The minima are 131 and 507 respectively. The default 200 steps covers only the first grid."
    ],
    "command": "python -m thermal_pde_audit.cli baseline --input examples/standard_heat.json",
    "url": "https://github.com/yuxuan6426/thermal-pde-audit/blob/main/src/thermal_pde_audit/classical_solver.py#L89",
    "lookup": "python scripts/reuse.py show stability"
  },
  {
    "id": "plan",
    "title": "把中文实验条件换成 SI 单位",
    "en": "Turn a request into SI units",
    "path": "src/thermal_pde_audit/parser.py",
    "anchor": "def plan_natural_language",
    "tags": [
      "自然语言",
      "单位",
      "输入",
      "SI",
      "protocol"
    ],
    "evidence": [
      "只解析白名单参数，检查默认值来源。",
      "Inspect the supported parameters and their defaults before solving."
    ],
    "request": [
      "把 10 毫米、0.1 秒的任务解析为计划，区分显式输入和默认值。",
      "Parse the 10 mm, 0.1 s request and distinguish explicit inputs from defaults."
    ],
    "expected": [
      "计划为 ready，长度 0.01 m，热扩散率 10⁻⁶ m²/s，时间步为 50。",
      "The ready plan sets length to 0.01 m, diffusivity to 10⁻⁶ m²/s and steps to 50."
    ],
    "command": "python -m thermal_pde_audit.cli plan-text --text \"长度10毫米，热扩散率1e-6平方米每秒，初始温升100K，计算0.1秒，使用32个空间点和50个时间步\"",
    "url": "https://github.com/yuxuan6426/thermal-pde-audit/blob/main/src/thermal_pde_audit/parser.py#L150",
    "lookup": "python scripts/reuse.py show plan"
  },
  {
    "id": "device",
    "title": "核对壁仞 GPU 与 CPU 结果",
    "en": "Check the Biren GPU and CPU record",
    "path": "src/thermal_pde_audit/evidence_validation.py",
    "anchor": "def validate_result_bundle",
    "tags": [
      "gpu",
      "壁仞",
      "线路",
      "量子",
      "supa",
      "证据",
      "audit"
    ],
    "evidence": [
      "验证归档文件中的设备路由、双 SUPA 和误差分层。",
      "Check device routing, both SUPA paths and the error decomposition in the saved record."
    ],
    "request": [
      "验证归档并独立重算 32 个点中的 CPU/GPU 最大温差。报告实测记录路径和单位。",
      "Validate the archive and recompute the largest CPU/GPU field difference on its 32 points. Cite the record and units."
    ],
    "expected": [
      "12 项核验通过，最大场差约为 0.00011325 K。",
      "All 12 checks pass. Maximum field difference is about 0.00011325 K."
    ],
    "command": "python -m thermal_pde_audit.cli validate-result --result-dir results/skill_entry_gpu_validation --require-gpu --require-supa --require-custom-supa --require-error-decomposition --require-natural-language",
    "url": "https://github.com/yuxuan6426/thermal-pde-audit/blob/main/src/thermal_pde_audit/evidence_validation.py#L34",
    "lookup": "python scripts/reuse.py show device"
  },
  {
    "id": "profiles",
    "title": "哪些参数有实验证据？",
    "en": "Which parameters have evidence?",
    "path": "src/thermal_pde_audit/profile_evidence.py",
    "anchor": "def validate_quantum_profile_evidence",
    "tags": [
      "傅里叶数",
      "量子",
      "参数",
      "Fourier",
      "Trotter"
    ],
    "evidence": [
      "按傅里叶数和空间网格精确匹配公开扫描记录。",
      "Match the Fourier number and mesh to the recorded scan."
    ],
    "request": [
      "核对参数档案与原始扫描。说明哪些输入需要重新验证。",
      "Compare the profiles with the original scan and identify when fresh validation is needed."
    ],
    "expected": [
      "14 个参数档案对应 14 组实测证据，不能外推到未验证的网格。",
      "14 profiles match 14 scans. Avoid extrapolating to unverified grids."
    ],
    "command": "python -m thermal_pde_audit.cli validate-profiles",
    "url": "https://github.com/yuxuan6426/thermal-pde-audit/blob/main/src/thermal_pde_audit/profile_evidence.py#L33",
    "lookup": "python scripts/reuse.py show profiles"
  },
  {
    "id": "evidence",
    "title": "核对复现记录",
    "en": "Trace a recorded request",
    "path": "src/thermal_pde_audit/interaction_validation.py",
    "anchor": "def validate_interaction_records",
    "tags": [
      "代理",
      "记录",
      "证据",
      "agent",
      "trace"
    ],
    "evidence": [
      "把 Agent 交互记录和引用的验证文件逐一对应。",
      "Match the saved agent interactions to their recorded evidence."
    ],
    "request": [
      "列出交互记录数和核验项，指出如何回查原始文件。",
      "Report the number of interactions and checks and how to find their sources."
    ],
    "expected": [
      "7 条交互记录通过 4 项文件核验。",
      "Seven recorded interactions pass four checks."
    ],
    "command": "python -m thermal_pde_audit.cli validate-interactions",
    "url": "https://github.com/yuxuan6426/thermal-pde-audit/blob/main/src/thermal_pde_audit/interaction_validation.py#L55",
    "lookup": "python scripts/reuse.py show evidence"
  }
];
