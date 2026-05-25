"""Publish destinations. MVP only supports `pkm` (local markdown)."""
from __future__ import annotations

import os
from datetime import datetime
from pathlib import Path


def _pkm_root() -> Path:
    return Path(os.path.expanduser(os.getenv("ALEPH_PKM_ROOT", "~/PKM/aleph")))


def publish_pkm(session_id: str, ticker: str, base_date: str, markdown: str) -> dict:
    root = _pkm_root()
    root.mkdir(parents=True, exist_ok=True)
    fname = f"{base_date}_{ticker}_{session_id[:8]}.md"
    fp = root / fname
    fp.write_text(markdown, encoding="utf-8")
    return {
        "destination": "pkm",
        "status": "done",
        "file_url": str(fp),
        "published_at": datetime.utcnow().isoformat() + "Z",
    }


SUPPORTED = {"pkm"}


def is_supported(dest: str) -> bool:
    return dest in SUPPORTED
