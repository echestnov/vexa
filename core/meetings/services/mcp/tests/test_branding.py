"""ALLOY: exact opt-in product identity for the independently deployed MCP package."""
from __future__ import annotations

import httpx
import pytest

from vexa_mcp import create_app
from vexa_mcp.brand import mcp_service_title, product_name
from vexa_mcp.prompts import PROMPTS, get_prompt_result, prompt_catalog


@pytest.mark.parametrize("raw", [None, "", "0", "true", "yes", "2"])
def test_non_exact_values_keep_vexa(raw, monkeypatch):
    monkeypatch.delenv("ALLOY_BRANDING", raising=False)
    assert product_name(raw) == "Vexa"
    assert mcp_service_title(raw) == "Vexa MCP Service (v0.12)"


def test_trimmed_exact_one_selects_alloy():
    assert product_name(" 1 ") == "Alloy.Meeting"
    assert mcp_service_title(" 1 ") == "Alloy.Meeting MCP Service (v0.12)"


def test_branded_prompts_preserve_technical_keys():
    catalog = prompt_catalog("1")
    assert set(catalog) == set(PROMPTS)
    assert set(catalog) == {
        "vexa.meeting_prep",
        "vexa.during_meeting",
        "vexa.post_meeting",
        "vexa.teams_link_help",
    }
    assert all(prompt.title.startswith("Alloy.Meeting:") for prompt in catalog.values())

    result = get_prompt_result("vexa.meeting_prep", {}, branding_raw="1")
    assert "Alloy.Meeting" in result.description
    assert "Alloy.Meeting" in result.messages[0].content.text


def test_app_title_follows_runtime_opt_in(monkeypatch):
    monkeypatch.setenv("ALLOY_BRANDING", "1")
    app = create_app(
        "http://gateway.test",
        transport=httpx.MockTransport(lambda request: httpx.Response(200, json={})),
    )
    assert app.title == "Alloy.Meeting MCP Service (v0.12)"
    request_bot = app.openapi()["paths"]["/request-meeting-bot"]["post"]
    assert "Request the Alloy.Meeting bot" in request_bot["description"]
