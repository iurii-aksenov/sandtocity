"""How many usable scenes does every winter season have, per sensor? → docs/coverage-<area>.md

Answers the week-1 questions: "is there Sentinel-2 L2A for 2016?", "which Landsat years are thin?".
"""

from __future__ import annotations

import logging
from collections import defaultdict
from pathlib import Path

from . import sources as src
from .config import REPO_DIR, SEASON_START_MONTH, Area

log = logging.getLogger(__name__)

CLEAR = 20  # % cloud cover considered "clear"


def season_of(item) -> int | None:
    """Winter season year (Nov–Mar → year of March), or None for Apr–Oct scenes."""
    d = item.datetime
    if d.month >= SEASON_START_MONTH:
        return d.year + 1
    if d.month <= 3:
        return d.year
    return None


def _tally(items, key) -> dict[tuple[int, str], list[int]]:
    out: dict[tuple[int, str], list[int]] = defaultdict(lambda: [0, 0])
    for it in items:
        s = season_of(it)
        if s is None:
            continue
        k = (s, key(it))
        out[k][0] += 1
        if (it.properties.get("eo:cloud_cover") or 100) < CLEAR:
            out[k][1] += 1
    return out


def coverage(area: Area, first: int = 1973, last: int = 2026) -> Path:
    span = f"{first - 1}-11-01/{last}-03-31"
    columns: dict[str, dict[int, list[int]]] = defaultdict(dict)

    log.info("searching Landsat MSS …")
    mss = src.search("planetary", src.LANDSAT_L1, area, span, limit=20000)
    for (s, _), v in _tally(mss, lambda it: "mss").items():
        columns["MSS"][s] = v

    log.info("searching Landsat TM/ETM+/OLI …")
    l2 = src.search("planetary", src.LANDSAT_L2, area, span, limit=20000)
    for (s, plat), v in _tally(l2, lambda it: it.properties.get("platform", "?")).items():
        columns[plat.replace("landsat-", "L")][s] = v

    for backend in ("earthsearch", "planetary"):
        log.info("searching Sentinel-2 on %s …", backend)
        s2 = src.search(
            backend, src.S2_COLLECTION[backend], area, f"2015-06-01/{last}-03-31", limit=20000
        )
        for (s, _), v in _tally(s2, lambda it: "s2").items():
            columns[f"S2 ({backend})"][s] = v

    order = ["MSS", "L4", "L5", "L7", "L8", "L9", "S2 (earthsearch)", "S2 (planetary)"]
    cols = [c for c in order if c in columns] + sorted(set(columns) - set(order))
    lines = [
        f"# Scene coverage: {area.title}",
        "",
        f"Winter seasons (Nov–Mar). Cell = scenes total / scenes with cloud < {CLEAR}%. "
        "Landsat 7 after May 2003 has SLC-off stripes.",
        "",
        "| Season | " + " | ".join(cols) + " |",
        "|---|" + "---|" * len(cols),
    ]
    for year in range(first, last + 1):
        cells = []
        for c in cols:
            v = columns[c].get(year)
            cells.append(f"{v[0]} / {v[1]}" if v else "")
        if any(cells):
            lines.append(f"| {year} | " + " | ".join(cells) + " |")
    path = REPO_DIR / "docs" / f"coverage-{area.name}.md"
    path.write_text("\n".join(lines) + "\n")
    log.info("→ %s", path)
    return path
