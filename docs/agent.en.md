# thermal-pde-audit · Lookup and reuse

[简体中文](agent.md) · [README](../README.en.md) · [Pages](https://yuxuan6426.github.io/thermal-pde-audit/?lang=en) · [JSON](../agent.json)

The browser uses the project’s explicit finite differences on the two inputs in examples. Device comparisons use the 32 interior points in results/skill_entry_gpu_validation.

Run these from the repository root. Lookup reads task metadata and the selected file. It does not run the example commands. Python 3.10+

```sh
python scripts/reuse.py list
python scripts/reuse.py search baseline
python scripts/reuse.py show baseline
```

Read one JSON object on success (exit 0). Empty search results are valid. Invalid input or unknown IDs return 2. Missing or stale sources return 1. Errors go to stderr. Cite `source.path` and `source.line` from your checkout.

## baseline · Recompute the 0.1 s field

Check the short baseline. Report the boundaries, interior point count and relative L₂ error.

```sh
python scripts/reuse.py show baseline
```

Run after installing the package from the checkout. Both fields use the same grid. [`src/thermal_pde_audit/cli.py`](https://github.com/yuxuan6426/thermal-pde-audit/blob/main/src/thermal_pde_audit/cli.py#L170)

32 interior points plus both ends. Relative L₂ error is about 6.47904 × 10⁻⁶.

Verify at the root

```sh
python -m thermal_pde_audit.cli baseline --input examples/minimal_heat.json
```


## stability · How many steps does a finer grid need?

Derive the minimum step count for 32 and then 64 interior points on the standard input. Keep the original files intact.

```sh
python scripts/reuse.py show stability
```

Divide rod length by the interior count plus one. Explicit steps require r ≤ 0.5. [`src/thermal_pde_audit/classical_solver.py`](https://github.com/yuxuan6426/thermal-pde-audit/blob/main/src/thermal_pde_audit/classical_solver.py#L89)

The minima are 131 and 507 respectively. The default 200 steps covers only the first grid.

Verify at the root

```sh
python -m thermal_pde_audit.cli baseline --input examples/standard_heat.json
```


## plan · Turn a request into SI units

Parse the 10 mm, 0.1 s request and distinguish explicit inputs from defaults.

```sh
python scripts/reuse.py show plan
```

Inspect the supported parameters and their defaults before solving. [`src/thermal_pde_audit/parser.py`](https://github.com/yuxuan6426/thermal-pde-audit/blob/main/src/thermal_pde_audit/parser.py#L150)

The ready plan sets length to 0.01 m, diffusivity to 10⁻⁶ m²/s and steps to 50.

Verify at the root

```sh
python -m thermal_pde_audit.cli plan-text --text "长度10毫米，热扩散率1e-6平方米每秒，初始温升100K，计算0.1秒，使用32个空间点和50个时间步"
```


## device · Check the Biren GPU and CPU record

Validate the archive and recompute the largest CPU/GPU field difference on its 32 points. Cite the record and units.

```sh
python scripts/reuse.py show device
```

Check device routing, both SUPA paths and the error decomposition in the saved record. [`src/thermal_pde_audit/evidence_validation.py`](https://github.com/yuxuan6426/thermal-pde-audit/blob/main/src/thermal_pde_audit/evidence_validation.py#L34)

All 12 checks pass. Maximum field difference is about 0.00011325 K.

Verify at the root

```sh
python -m thermal_pde_audit.cli validate-result --result-dir results/skill_entry_gpu_validation --require-gpu --require-supa --require-custom-supa --require-error-decomposition --require-natural-language
```


## profiles · Which parameters have evidence?

Compare the profiles with the original scan and identify when fresh validation is needed.

```sh
python scripts/reuse.py show profiles
```

Match the Fourier number and mesh to the recorded scan. [`src/thermal_pde_audit/profile_evidence.py`](https://github.com/yuxuan6426/thermal-pde-audit/blob/main/src/thermal_pde_audit/profile_evidence.py#L33)

14 profiles match 14 scans. Avoid extrapolating to unverified grids.

Verify at the root

```sh
python -m thermal_pde_audit.cli validate-profiles
```


## evidence · Trace a recorded request

Report the number of interactions and checks and how to find their sources.

```sh
python scripts/reuse.py show evidence
```

Match the saved agent interactions to their recorded evidence. [`src/thermal_pde_audit/interaction_validation.py`](https://github.com/yuxuan6426/thermal-pde-audit/blob/main/src/thermal_pde_audit/interaction_validation.py#L55)

Seven recorded interactions pass four checks.

Verify at the root

```sh
python -m thermal_pde_audit.cli validate-interactions
```

## Scope and maintenance

Distinguish local CPU output from archived device data. Do not start remote jobs without approval. Uniform 1D material, zero boundary rise, first sine mode only. Full circuit and both SUPA runs need the matching UnitaryLab and Biren environment.

After solver changes, run pytest, CPU checks and profile validation. Preserve the recorded experiment files.

MIT · Keep the copyright and license notice.
