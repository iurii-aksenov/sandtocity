"""Areas, seasons and settings.

Secrets are read from the environment (optionally from pipeline/.env) and wrapped in
`Secret`, whose repr/str never reveal the value, so they cannot leak into logs by accident.
"""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from datetime import date
from pathlib import Path

PIPELINE_DIR = Path(__file__).resolve().parent.parent
REPO_DIR = PIPELINE_DIR.parent

# UTM zone 40N covers Dubai; all rasters are produced on this CRS.
CRS = "EPSG:32640"

DOMAIN = "sandtocity.com"  # watermark on GIFs / images


@dataclass(frozen=True)
class Area:
    name: str
    title: str
    bbox: tuple[float, float, float, float]  # lon_min, lat_min, lon_max, lat_max (EPSG:4326)
    note: str = ""


# Small test areas for week 1. Chosen so that each epoch has a known story:
#   marina_palm  – Palm Jumeirah (reclaimed 2001–2006) + Dubai Marina (2000s): Landsat era
#   dubai_south  – Al Maktoum airport / Expo 2020 area: 2010s–2020s, sand vs concrete test
#   dubai_hills  – greenfield development 2014–2022: Sentinel-2 era
#   palm_jebel_ali – reclaimed 2002–2008, dormant, works restarted 2023: water→land class
#   downtown     – Burj Khalifa / Downtown, built 2004–2010
AREAS: dict[str, Area] = {
    a.name: a
    for a in [
        Area("marina_palm", "Dubai Marina + Palm Jumeirah", (55.10, 25.05, 55.17, 25.14)),
        Area("dubai_south", "Dubai South", (55.08, 24.83, 55.25, 24.97)),
        Area("dubai_hills", "Dubai Hills", (55.22, 25.08, 55.27, 25.13)),
        Area("palm_jebel_ali", "Palm Jebel Ali", (54.96, 24.96, 55.05, 25.03)),
        Area("downtown", "Downtown Dubai", (55.26, 25.18, 55.30, 25.21)),
    ]
}


def get_area(name: str) -> Area:
    try:
        return AREAS[name]
    except KeyError:
        raise SystemExit(f"Unknown area {name!r}. Known: {', '.join(AREAS)}") from None


# Winter season: dust and haze are lowest Nov–Mar. "Season 2017" = 1 Nov 2016 … 31 Mar 2017.
SEASON_START_MONTH = 11
SEASON_END_MONTH = 3


def season_dates(year: int) -> tuple[date, date]:
    return date(year - 1, SEASON_START_MONTH, 1), date(year, SEASON_END_MONTH, 31)


def season_range(year: int) -> str:
    start, end = season_dates(year)
    return f"{start.isoformat()}/{end.isoformat()}"


class Secret:
    """A string that refuses to print itself."""

    __slots__ = ("_value",)

    def __init__(self, value: str | None):
        self._value = value or None

    def get(self) -> str:
        if not self._value:
            raise RuntimeError("secret is not set (see pipeline/.env.example)")
        return self._value

    def __bool__(self) -> bool:
        return bool(self._value)

    def __repr__(self) -> str:
        return "Secret(****)" if self._value else "Secret(<unset>)"

    __str__ = __repr__


def _load_dotenv() -> None:
    env_file = PIPELINE_DIR / ".env"
    if env_file.exists():
        from dotenv import load_dotenv

        load_dotenv(env_file, override=False)


@dataclass(frozen=True)
class Settings:
    backend: str = "earthsearch"
    data_dir: Path = REPO_DIR / "data"
    cdse_access_key: Secret = field(default_factory=lambda: Secret(None))
    cdse_secret_key: Secret = field(default_factory=lambda: Secret(None))

    @classmethod
    def from_env(cls) -> Settings:
        _load_dotenv()
        data_dir = os.environ.get("SANDTOCITY_DATA_DIR") or str(REPO_DIR / "data")
        return cls(
            backend=os.environ.get("SANDTOCITY_BACKEND") or "earthsearch",
            data_dir=Path(data_dir).expanduser(),
            cdse_access_key=Secret(os.environ.get("CDSE_S3_ACCESS_KEY")),
            cdse_secret_key=Secret(os.environ.get("CDSE_S3_SECRET_KEY")),
        )

    def out(self, *parts: str) -> Path:
        p = self.data_dir.joinpath(*parts)
        p.parent.mkdir(parents=True, exist_ok=True)
        return p
