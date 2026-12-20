import json
import re
from typing import Any


def extract_json_payload(raw_text: str) -> Any:
    """Parse JSON safely, stripping markdown code fences if present."""
    text = (raw_text or "").strip()
    if not text:
        raise ValueError("Empty response received from AI.")

    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass

    fenced_match = re.search(r"```(?:json)?\s*([\s\S]*?)\s*```", text, re.IGNORECASE)
    if fenced_match:
        return json.loads(fenced_match.group(1).strip())

    first_brace = text.find("{")
    last_brace = text.rfind("}")
    if first_brace != -1 and last_brace != -1 and last_brace > first_brace:
        return json.loads(text[first_brace : last_brace + 1])

    raise ValueError("Response did not contain valid JSON.")
