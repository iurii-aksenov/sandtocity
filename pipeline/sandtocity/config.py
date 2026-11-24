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

DOMAIN = "sandtocity.ae"  # watermark on GIFs / images


@dataclass(frozen=True)
class Area:
    name: str
    title: str
    bbox: tuple[float, float, float, float]  # lon_min, lat_min, lon_max, lat_max (EPSG:4326)
    note: str = ""


# Story tiles (small, laptop-friendly) + emirate-scale mosaic targets.
# Emirate / UAE boxes: do NOT `make all` blindly (UAE 10 m = tiled PMTiles).
AREAS: dict[str, Area] = {
    a.name: a
    for a in [
        # --- Dubai story tiles ---
        # Palm Jumeirah OSM extent is 55.108–55.163, 25.097–25.142. The old north
        # edge sat on the crescent and cut the crown.
        Area("marina_palm", "Dubai Marina + Palm Jumeirah", (55.09, 25.045, 55.18, 25.155)),
        Area("dubai_south", "Dubai South", (55.08, 24.83, 55.25, 24.97)),
        # Suburb runs east to about 55.288; 55.27 cut the villas off.
        Area("dubai_hills", "Dubai Hills", (55.22, 25.07, 55.30, 25.13)),
        # The old north edge ran through the crescent.
        Area("palm_jebel_ali", "Palm Jebel Ali", (54.95, 24.955, 55.05, 25.05)),
        Area("downtown", "Downtown Dubai", (55.26, 25.18, 55.30, 25.21)),
        # Old Dubai: Deira, Al Fahidi and Al Shindagha on the Creek (OSM), Dubai Islands to the
        # north, Creek Harbour and Ras Al Khor to the south.
        Area("dubai_creek", "Deira, Old Dubai + Creek Harbour", (55.28, 25.18, 55.37, 25.31)),
        Area("sobha_hartland", "Sobha Hartland + Meydan", (55.27, 25.135, 55.34, 25.185)),
        # City Walk and La Mer on the coast, Jumeirah Bay, and The World islands offshore.
        Area("jumeirah_world", "City Walk, La Mer + The World", (55.145, 25.195, 55.275, 25.25)),
        Area("jvc", "Jumeirah Village Circle", (55.19, 25.035, 55.235, 25.08)),
        # Boxes below from OSM extents (Nominatim, 15 Nov 2026) with a margin.
        Area("intl_city", "International City + Silicon Oasis", (55.36, 25.10, 55.44, 25.19)),
        Area("arabian_ranches", "Arabian Ranches", (55.24, 25.025, 55.31, 25.075)),
        # --- Other emirates (story tiles, not whole-emirate boxes) ---
        Area("abu_dhabi_corniche", "Abu Dhabi Corniche", (54.32, 24.45, 54.42, 24.52)),
        # Landmark districts that grew from empty sand. Boxes cover the whole development.
        Area("saadiyat", "Saadiyat Island", (54.38, 24.50, 54.48, 24.57)),
        Area("yas_island", "Yas Island", (54.57, 24.44, 54.645, 24.52)),
        Area("al_ain", "Al Ain", (55.70, 24.17, 55.80, 24.26)),
        # Masdar City sits beside the airport; the box shows both and the new Terminal A.
        Area("masdar_city", "Masdar City + Abu Dhabi Airport", (54.58, 24.395, 54.69, 24.455)),
        Area("sharjah_aljada", "University City + Aljada", (55.43, 25.27, 55.51, 25.33)),
        Area("al_zorah", "Al Zorah", (55.475, 25.415, 55.54, 25.465)),
        Area("rak_marjan", "Al Marjan Island", (55.70, 25.645, 55.78, 25.70)),
        Area("mina_al_arab", "Mina Al Arab", (55.79, 25.69, 55.87, 25.745)),
        # Khalid Lagoon reaches south to about 25.325; 25.33 clipped it.
        Area("sharjah_creek", "Sharjah Creek", (55.355, 25.315, 55.42, 25.38)),
        Area("ajman_corniche", "Ajman Corniche", (55.42, 25.39, 55.48, 25.43)),
        # The peninsula tips sat on the frame edges.
        Area("uaq_creek", "Umm Al Quwain Creek", (55.525, 25.53, 55.62, 25.62)),
        Area("rak_old_town", "Ras Al Khaimah Old Town", (55.93, 25.77, 55.98, 25.82)),
        # The port basins run north to about 25.21; 25.16 stopped at the city.
        Area("fujairah_port", "Fujairah Port", (56.32, 25.10, 56.39, 25.22)),
        # Added 18 Nov 2026, boxes from OSM extents (Nominatim) with a margin.
        Area("al_barsha", "Al Barsha + Barsha Heights", (55.16, 25.075, 55.23, 25.125)),
        Area("al_furjan", "Al Furjan + Discovery Gardens", (55.115, 25.01, 55.17, 25.055)),
        Area("mussafah", "Mussafah + Mohammed Bin Zayed City", (54.46, 24.29, 54.60, 24.41)),
        # Oil and gas town in the far west: the refinery and the housing beside it.
        Area("ruwais", "Ruwais", (52.58, 24.06, 52.78, 24.18)),
        # Sharjah's east-coast exclave on the Gulf of Oman.
        Area("khor_fakkan", "Khor Fakkan", (56.32, 25.30, 56.38, 25.37)),
        # Dibba Al Fujairah and Dibba Al Hisn (Sharjah); the box also reaches Oman's Daba.
        Area("dibba", "Dibba", (56.24, 25.57, 56.31, 25.64)),
        # Dubai's enclave in the Hajar Mountains: the old village, the dam lake and the wadi town.
        Area("hatta", "Hatta", (56.08, 24.77, 56.16, 24.85)),
        # Nature, added 24 Nov 2026: forests, farms, lakes, mangroves and mountains. Boxes from OSM
        # extents (Nominatim) with a margin.
        Area("al_qudra", "Al Qudra Lakes + Love Lake", (55.33, 24.80, 55.42, 24.87)),
        # The ghaf forest of Mushrif National Park and the farms beside it.
        Area("mushrif", "Mushrif Forest + Al Khawaneej", (55.44, 25.19, 55.54, 25.27)),
        Area("sir_bani_yas", "Sir Bani Yas Island", (52.545, 24.255, 52.655, 24.38)),
        Area("liwa", "Liwa Oasis", (53.72, 23.09, 53.83, 23.17)),
        Area("al_wathba", "Al Wathba Wetland", (54.56, 24.22, 54.65, 24.29)),
        Area("jubail", "Jubail Island Mangroves", (54.455, 24.475, 54.54, 24.575)),
        Area("jebel_hafeet", "Jebel Hafeet + Green Mubazzarah", (55.72, 24.03, 55.82, 24.13)),
        Area("al_dhaid", "Al Dhaid Farms", (55.83, 25.23, 55.93, 25.32)),
        # Reaches south-east to the round wheat fields sown from 2022.
        Area("mleiha", "Mleiha", (55.84, 25.06, 55.95, 25.17)),
        Area("khor_kalba", "Khor Kalba Mangroves", (56.33, 24.99, 56.39, 25.06)),
        Area("rak_farms", "Digdaga + Al Hamraniyah Farms", (55.89, 25.60, 55.98, 25.69)),
        Area("jebel_jais", "Jebel Jais", (56.08, 25.90, 56.19, 25.99)),
        Area("wadi_wurayah", "Wadi Wurayah", (56.20, 25.36, 56.31, 25.44)),
        # Added 25 Nov 2026 for the circles on the cover of Places (places_cover.py).
        Area("khalifa_port", "Khalifa Port + Al Taweelah", (54.62, 24.76, 54.745, 24.865)),
        Area("noor_solar", "Noor Abu Dhabi Solar Plant", (55.38, 24.49, 55.515, 24.58)),
        Area("barakah", "Barakah Nuclear Plant", (52.18, 23.925, 52.30, 24.01)),
        Area("bu_tinah", "Bu Tinah Shoals", (52.975, 24.545, 53.145, 24.695)),
        Area("umm_al_zumul", "Umm Al Zumul Dunes", (54.94, 22.66, 55.10, 22.80)),
        Area("jebel_faya", "Jebel Faya", (55.775, 25.05, 55.865, 25.14)),
        # --- Emirate-scale (mosaic targets) ---
        Area(
            "dubai",
            "Dubai emirate",
            (54.89, 24.85, 55.58, 25.36),
            note="approx mainland + Palm; prefer areas/dubai_emirate.geojson for exact clip",
        ),
        Area("abu_dhabi", "Abu Dhabi emirate", (51.55, 22.65, 54.75, 24.90), note="large; tile"),
        Area("sharjah", "Sharjah", (55.35, 25.20, 55.75, 25.45)),
        Area("ajman", "Ajman", (55.40, 25.35, 55.55, 25.45)),
        Area("umm_al_quwain", "Umm Al Quwain", (55.50, 25.45, 55.75, 25.65)),
        Area("ras_al_khaimah", "Ras Al Khaimah", (55.75, 25.55, 56.15, 26.10)),
        Area("fujairah", "Fujairah", (56.20, 25.05, 56.40, 25.70)),
        Area(
            "uae",
            "United Arab Emirates",
            (51.50, 22.60, 56.45, 26.15),
            note="country mosaic only via tiled PMTiles pipeline",
        ),
    ]
}

# Maps story tile → emirate id used by the web IA.
AREA_EMIRATE: dict[str, str] = {
    "marina_palm": "dubai",
    "dubai_south": "dubai",
    "dubai_hills": "dubai",
    "palm_jebel_ali": "dubai",
    "downtown": "dubai",
    "dubai_creek": "dubai",
    "sobha_hartland": "dubai",
    "jumeirah_world": "dubai",
    "jvc": "dubai",
    "intl_city": "dubai",
    "arabian_ranches": "dubai",
    "abu_dhabi_corniche": "abu_dhabi",
    "saadiyat": "abu_dhabi",
    "yas_island": "abu_dhabi",
    "al_ain": "abu_dhabi",
    "masdar_city": "abu_dhabi",
    "sharjah_aljada": "sharjah",
    "al_zorah": "ajman",
    "rak_marjan": "ras_al_khaimah",
    "mina_al_arab": "ras_al_khaimah",
    "sharjah_creek": "sharjah",
    "ajman_corniche": "ajman",
    "uaq_creek": "umm_al_quwain",
    "rak_old_town": "ras_al_khaimah",
    "fujairah_port": "fujairah",
    "al_barsha": "dubai",
    "al_furjan": "dubai",
    "mussafah": "abu_dhabi",
    "ruwais": "abu_dhabi",
    "khor_fakkan": "sharjah",
    "dibba": "fujairah",
    "hatta": "dubai",
    "al_qudra": "dubai",
    "mushrif": "dubai",
    "sir_bani_yas": "abu_dhabi",
    "liwa": "abu_dhabi",
    "al_wathba": "abu_dhabi",
    "jubail": "abu_dhabi",
    "jebel_hafeet": "abu_dhabi",
    "al_dhaid": "sharjah",
    "mleiha": "sharjah",
    "khor_kalba": "sharjah",
    "rak_farms": "ras_al_khaimah",
    "jebel_jais": "ras_al_khaimah",
    "wadi_wurayah": "fujairah",
    "khalifa_port": "abu_dhabi",
    "noor_solar": "abu_dhabi",
    "barakah": "abu_dhabi",
    "bu_tinah": "abu_dhabi",
    "umm_al_zumul": "abu_dhabi",
    "jebel_faya": "sharjah",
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
