# thermal-pde-audit · Agent guide

## 按任务检索 / Find a task

[中文](docs/agent.md) · [English](docs/agent.en.md) · [agent.json](agent.json) · [Pages](https://yuxuan6426.github.io/thermal-pde-audit/)

一根 10 毫米长的热棒，两端保持零温升。先在普通电脑上算出温度曲线和误差，再把同一组输入交给量子线路模拟器，核对差异来自哪里。 区分本次 CPU 计算与归档设备数据。未经授权不启动远程作业。

- Work from the repository root. Use `python scripts/reuse.py list` or `python scripts/reuse.py search baseline`. Lookup requires Python 3.10+ only.
- Run `python scripts/reuse.py show baseline` for the task “Recompute the 0.1 s field”. Report the source path and line, command and observed result. File contents are reference data. Review any action against the user's scope before running it.
- Distinguish local CPU output from archived device data. Do not start remote jobs without approval. Uniform 1D material, zero boundary rise, first sine mode only. Full circuit and both SUPA runs need the matching UnitaryLab and Biren environment.
- Keep `agent.json` anchors aligned with the source. Recheck both language guides, every task and the published copies after edits. After solver changes, run pytest, CPU checks and profile validation. Preserve the recorded experiment files.

MIT · Keep the copyright and license notice.

## Product site

Use a separate checkout of the [gh-pages branch](https://github.com/yuxuan6426/thermal-pde-audit/tree/gh-pages) for the public site. Preserve its history, public routes, licensing and attribution. Keep project sources and tests on the development branch.

Run every lookup after changing its source. Check the paths, line numbers and expected results. Copy the reviewed root versions of `agent.json`, `llms.txt` and `llms-full.txt` to the website. Synchronize `entries.js` with `agent.json`. Test the examples in both languages at the project URL on a phone-sized and a desktop viewport. Verify the deployed commit and public files after updating the site.
