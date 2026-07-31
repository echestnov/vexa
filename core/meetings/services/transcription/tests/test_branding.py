"""ALLOY: exact opt-in product identity for the independently deployed STT package."""
from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

import pytest

from transcription.brand import product_name, transcription_service_name


@pytest.mark.parametrize("raw", [None, "", "0", "true", "yes", "2"])
def test_non_exact_values_keep_vexa(raw, monkeypatch):
    monkeypatch.delenv("ALLOY_BRANDING", raising=False)
    assert product_name(raw) == "Vexa"
    assert transcription_service_name(raw) == "Vexa Transcription Service"


def test_trimmed_exact_one_selects_alloy():
    assert product_name(" 1 ") == "Alloy.Meeting"
    assert transcription_service_name(" 1 ") == "Alloy.Meeting Transcription Service"


def test_branded_process_exposes_selected_service_identity():
    # ALLOY: a fresh interpreter models the real deployment boundary where env precedes import.
    service_root = Path(__file__).resolve().parents[1]
    python_path = str(service_root / "src")
    inherited_python_path = os.environ.get("PYTHONPATH")
    if inherited_python_path:
        python_path = os.pathsep.join((python_path, inherited_python_path))
    script = """
import asyncio
import json
from transcription import main
health = asyncio.run(main.health_check())
health_body = json.loads(health.body) if hasattr(health, "body") else health
print(json.dumps({
    "title": main.app.title,
    "root": asyncio.run(main.root())["service"],
    "health": health_body["service"],
}))
"""
    completed = subprocess.run(
        [sys.executable, "-c", script],
        check=True,
        capture_output=True,
        text=True,
        cwd=service_root,
        env={
            **os.environ,
            "ALLOY_BRANDING": "1",
            "PYTHONPATH": python_path,
        },
    )
    identity = json.loads(completed.stdout.strip().splitlines()[-1])
    assert identity == {
        "title": "Alloy.Meeting Transcription Service",
        "root": "Alloy.Meeting Transcription Service",
        "health": "Alloy.Meeting Transcription Service",
    }
