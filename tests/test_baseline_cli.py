"""A local baseline must stay usable without device runtimes."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from thermal_pde_audit.cli import main
from thermal_pde_audit.schema import ThermalExperimentSpec, ThermalSpecValidationError


ROOT = Path(__file__).resolve().parents[1]


def test_baseline_reproduces_published_classical_result(capsys):
    saved = json.loads(
        (ROOT / "results/skill_entry_gpu_validation/result.json").read_text("utf-8")
    )
    source = ROOT / "examples/minimal_heat.json"
    assert main(["baseline", "--input", str(source)]) == 0
    value = json.loads(capsys.readouterr().out)
    assert value["execution"] == "classical_cpu_only"
    assert value["quantum_executed"] is False
    assert value["input"] == saved["input"]
    assert value["classical_vs_analytic"] == pytest.approx(
        saved["metrics"]["classical_vs_analytic"], rel=1e-8
    )
    for key in ("analytic", "classical"):
        assert len(value[key]["state_or_field_k"]) == 34
        assert value[key]["state_or_field_k"] == pytest.approx(
            saved[key]["state_or_field_k"]
        )


def test_unstable_input_rejects_without_changing_the_case(tmp_path, capsys):
    raw = json.loads((ROOT / "examples/standard_heat.json").read_text("utf-8"))
    source = tmp_path / "case.json"
    raw["time_steps"] = 100
    source.write_text(json.dumps(raw), encoding="utf-8-sig")
    assert main(["baseline", "--input", str(source)]) == 2
    payload = json.loads(capsys.readouterr().out)
    assert payload["status"] == "rejected"
    diagnostic = payload["error"]
    assert diagnostic["stability_ratio"] == pytest.approx(0.6534)
    assert diagnostic["recommended_min_time_steps"] == 131
    assert diagnostic["input_modified"] is False
    assert json.loads(source.read_text("utf-8-sig")) == raw


@pytest.mark.parametrize(
    "key, value",
    [
        ("initial_amplitude_k", True),
        ("thermal_diffusivity_m2_s", False),
        ("duration_s", "NaN"),
        ("length_m", 10**350),
        ("time_steps", float("inf")),
    ],
)
def test_non_physical_input_is_rejected_cleanly(key, value):
    raw = json.loads((ROOT / "examples/minimal_heat.json").read_text("utf-8"))
    with pytest.raises(ThermalSpecValidationError) as exc:
        ThermalExperimentSpec.from_dict({**raw, key: value})
    assert exc.value.issues[0].field == key
    assert exc.value.issues[0].code == "TYPE_ERROR"


@pytest.mark.parametrize("source", [b"[]", b'{"t":1e800}', b'{"t":NaN}', bytes([255])])
def test_run_validates_before_overriding_device(source, tmp_path, capsys):
    path = tmp_path / "case.json"
    path.write_bytes(source)
    assert main(
        ["run", "--input", str(path), "--device", "cpu", "--output", str(tmp_path / "out")]
    ) == 2
    rejection = json.loads(capsys.readouterr().out)
    json.dumps(rejection, allow_nan=False)
    assert rejection["error"]["code"] in {"INVALID_EXPERIMENT_SPEC", "INPUT_READ_ERROR"}
    assert not (tmp_path / "out").exists()
