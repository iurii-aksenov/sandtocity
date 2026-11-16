# Архитектура в схемах

Шаг 2 из трёх. Простая схема и список «чужое / наше» — в [pipeline.md](pipeline.md). Схемы ниже сверены с кодом 15 ноября 2026. Английского оригинала нет.

## 1. Общая картина

```mermaid
flowchart LR
  subgraph cloud["Открытые каталоги (без ключей)"]
    ES["Earth Search (AWS)<br/>Sentinel-2 C1"]
    PC["Planetary Computer<br/>Landsat, S2, S1, WorldCover"]
    DLR["DLR<br/>WSF Evolution"]
    OSM["OSM / Nominatim<br/>граница эмирата"]
    CDSE["Copernicus Data Space<br/>(запасной, нужен ключ)"]
  end

  subgraph laptop["Ноутбук: pipeline/ (Python, make)"]
    PIPE["sandtocity CLI"]
    DATA[("data/&lt;area&gt;/<br/>COG GeoTIFF, PNG, JSON, GIF")]
  end

  subgraph cf["Cloudflare"]
    R2[("R2 + PMTiles<br/>позже, мозаика страны")]
    WK["Workers<br/>Next.js через OpenNext<br/>кадры, ролики MP4, фото, /api/geocode"]
  end

  GEO["Nominatim и Makani<br/>поиск адреса"]
  ESRI["Esri World Imagery<br/>«Сейчас» и режим фото<br/>ключ — до публичного запуска"]
  U["🌐 Браузер<br/>MapLibre"]

  ES & PC & DLR & OSM & CDSE --> PIPE
  PIPE --> DATA
  DATA -->|"make web-samples"| WK
  DATA -.->|"позже: мозаика страны"| R2
  WK -->|HTML/JS и кадры| U
  U -->|/api/geocode| WK
  WK --> GEO
  ESRI -->|тайлы вживую| U
```

Ключевая идея: **тяжёлые расчёты один раз на ноутбуке**. На сайт уходят кадры (JPEG и WebP), ролики MP4 и архивные фото внутри Worker. Живой снимок «Сейчас» браузер берёт у Esri и на диск не кладёт. Единственный свой API — поиск адреса. Мозаика всей страны в R2 ещё не собрана.

## 2. Конвейер: зависимости шагов `make`

```mermaid
flowchart TB
  areas["make areas<br/>areas/*.geojson"]
  cov["make coverage<br/>docs/coverage-&lt;area&gt;.md"]
  ls["make landsat<br/>landsat_&lt;year&gt;.tif"]
  s2["make s2<br/>s2_&lt;year&gt;.tif"]
  s1["make s1<br/>s1_&lt;year&gt;.tif"]
  mss["make mss<br/>mss_&lt;year&gt;.tif (не входит в all)"]
  ref["make reference<br/>WorldCover, WSF"]
  lbl[/"labels/manual_points.geojson"/]
  tr["make train<br/>report_landsat.json"]
  tr2["make train-s2<br/>report_s2.json"]
  by["make built-year<br/>built_year_landsat.tif"]
  gif["make gif<br/>timelapse.gif"]

  cfg[/"config.py: AREAS<br/>bbox районов"/]
  cfg --> areas & cov & ls & s2 & s1 & ref & mss
  ls --> tr
  ref --> tr & tr2
  lbl --> tr & tr2
  s2 --> tr2
  s1 --> tr2
  tr --> by
  ref --> by
  ls & s2 & mss --> gif
```

Границы районов шаги берут из `config.AREAS`, а не из `areas/*.geojson`: `make areas` только записывает их в GeoJSON (для QGIS и сайта) и скачивает границу эмирата. В `make gif` на год с несколькими сенсорами берётся самый резкий: MSS → Landsat → Sentinel-2. Если для какого-то года нет S1, `train-s2` выбрасывает радарные признаки во всех годах, чтобы набор признаков совпадал.

Годы по умолчанию (`pipeline/Makefile`): `LANDSAT_YEARS=1990,2000,2005,2010,2015,2026`, `S2_YEARS=2017,2021,2026`, `MSS_YEARS=1975,1980`. Переопределяются: `make landsat LANDSAT_YEARS=2004,2006`.

Сезон `Y` — это **1 ноября (Y−1) … 31 марта Y**. Кадр «2026» — зима, которая закончилась в марте 2026, а не календарный снимок «сегодня». Зима 2027 (с 1 ноября 2026) ещё не собрана: в ноябре слишком мало ясных сцен для медианы.

## 3. Модули Python (`pipeline/sandtocity/`)

```mermaid
flowchart TB
  cli["cli.py<br/>точка входа, подкоманды"]
  config["config.py<br/>районы, сезоны, Secret, Settings"]
  areas["areas.py<br/>bbox → GeoJSON, граница из OSM"]
  coverage["coverage.py<br/>подсчёт снимков"]
  sources["sources.py<br/>STAC-каталоги, загрузка odc-stac"]
  composites["composites.py<br/>s2_season, landsat_season,<br/>s1_year, mss_season"]
  rasterops["rasterops.py<br/>маски облаков, коррекции,<br/>built_year"]
  reference["reference.py<br/>WorldCover, WSF"]
  model["model.py<br/>признаки, LightGBM, метрики,<br/>превью, карта года"]
  gif["gif.py<br/>кадры + подписи → GIF"]
  io["io.py<br/>запись/чтение COG"]

  cli --> areas & coverage & composites & reference & model & gif
  composites --> sources & rasterops & io
  coverage --> sources
  reference --> io
  model --> rasterops & io
  gif --> io
  config -.-> cli & sources & composites & model
```

| Модуль | Главное |
|---|---|
| `config.py` | `AREAS`: сюжетные прямоугольники и мозаики эмиратов, CRS `EPSG:32640`, `season_dates(year)`, класс `Secret`, который не печатает своё значение |
| `sources.py` | `open_catalog`, `search`, `load` поверх odc-stac; `configure_cdse` для запасного источника |
| `composites.py` | сборка медианных композитов; `select_landsat` отбрасывает Landsat 7 с полосами, если есть ≥ 3 других снимков |
| `rasterops.py` | `s2_clear_mask`, `s2_to_reflectance` (сдвиг −1000), `built_year` |
| `model.py` | `landsat_features`/`s2_features`, `block_split` 32×32, `train_model` (LightGBM), `metrics` с `sand_fp` |
| `reference.py` | ESA WorldCover и DLR WSF Evolution, перепроецированные на сетку района |
| `gif.py` | таймлапс с годом и сенсором на кадре, водяной знак `sandtocity.ae` |

## 4. Тестовые районы

```mermaid
flowchart LR
  subgraph landsat_era["Эпоха Landsat"]
    mp["marina_palm<br/>Palm Jumeirah 2001–2006<br/>Dubai Marina 2000-е"]
    dt["downtown<br/>Burj Khalifa 2004–2010"]
  end
  subgraph both["Песок против бетона"]
    ds["dubai_south<br/>аэропорт Al Maktoum, Expo 2020<br/>2010-е – 2020-е"]
  end
  subgraph s2_era["Эпоха Sentinel-2"]
    dh["dubai_hills<br/>застройка 2014–2022"]
    pja["palm_jebel_ali<br/>намыв 2002–2008, стройка снова с 2023<br/>вода → суша"]
  end
```

Каждый из этих пяти выбран так, чтобы история застройки была известна: на них проверяли модель. На сайте сейчас 25 мест: эти пять в Дубае, по одному в остальных эмиратах (`abu_dhabi_corniche`, `sharjah_creek`, `ajman_corniche`, `uaq_creek`, `rak_old_town`, `fujairah_port`) и 14 знаковых районов, добавленных позже: `dubai_creek` (Дейра, старый Дубай и Крик-Харбор), `sobha_hartland`, `jumeirah_world`, `jvc`, `intl_city`, `arabian_ranches`, `saadiyat`, `yas_island`, `al_ain`, `masdar_city`, `sharjah_aljada`, `al_zorah`, `rak_marjan`, `mina_al_arab`. Полный список — `STORY` в `pipeline/scripts/export_web_samples.py`. Мозаики эмиратов (`dubai`, `uae`, …) на ноутбуке целиком не собирать.

## 5. Сайт

```mermaid
sequenceDiagram
  actor U as Пользователь
  participant B as Браузер
  participant W as Cloudflare Workers
  participant E as Esri World Imagery
  participant N as Nominatim или Makani

  U->>W: GET sandtocity.ae
  W-->>B: HTML, JS, JPEG зимы
  U->>B: двигает год или линию сравнения
  B->>W: JPEG выбранного года
  B->>E: тайлы снимка «Сейчас»
  U->>B: башня, район, Makani или координаты
  B->>W: GET /api/geocode
  W->>N: запрос, не чаще лимита
  N-->>W: точка
  W-->>B: широта, долгота, подпись
  B-->>U: пин и сравнение этого места
```

Состояние на сейчас (`apps/web/src/`):

- `lib/site.ts`: шкала 1985–2026; до 2015 — Landsat 30 м, с 2016 — Sentinel-2 10 м. `TILES_URL` пуст: мозаики PMTiles нет. Снимок «Сейчас» — живые тайлы Esri. До публичного запуска их надо перевести на ключ ArcGIS Location Platform.
- `components/explorer.tsx`: три режима. **Сравнение** — зимний JPEG слева и живой снимок или другая зима справа (`compare-map.tsx`). **Ролик** — наши JPEG по шкале (`satellite-stage.tsx`), не живой Esri. **Фото** — пины архива на живой подложке (`photo-map.tsx`).
- Поиск включён (`place-search.tsx` → `app/api/geocode`). Координаты внутри ОАЭ ставят пин сразу. Номер Makani спрашивает открытый сервис Makani. Название идёт в Nominatim, только ОАЭ. Абонентский ящик без здания не ищется. Если точка попала в сюжетный прямоугольник, открываются его зимы. Если нет — живой снимок остаётся, а зимних кадров здесь нет.
- Клик «в каком году построен дом» выключен: на неделе 1 `sand_fp` не опустился ниже 5 %.
- Языки интерфейса: английский, арабский, хинди, урду, русский, китайский, испанский, французский. Тексты — `lib/messages.ts` и `lib/photo-copy.ts`, переключатель — меню (`components/language.tsx`).

```mermaid
flowchart TB
  page["app/page.tsx"] --> ex["Explorer"]
  ex --> swipe["Сравнение<br/>compare-map"]
  ex --> anim["Ролик<br/>satellite-stage + JPEG"]
  ex --> photos["Фото<br/>photo-map"]
  ex --> search["Поиск<br/>place-search → /api/geocode"]
  ex --> share["Share"]
  site["lib/site.ts<br/>годы, Esri, TILES_URL пуст"] -.-> ex
  samples["public/samples<br/>JPEG, WebP, MP4"] --> swipe & anim
  esri["Esri, живые тайлы"] --> swipe & photos
```

## 6. Качество и CI

```mermaid
flowchart LR
  subgraph local["Локально (lefthook)"]
    pc["pre-commit:<br/>gitleaks --staged<br/>большие файлы<br/>ruff (pipeline)<br/>eslint (web)"]
    pp["pre-push:<br/>gitleaks по истории"]
  end
  subgraph gha["GitHub Actions (ci.yml)<br/>push в main и PR, без секретов"]
    j1["secrets:<br/>gitleaks, вся история"]
    j2["pipeline:<br/>uv sync --locked → ruff → pytest"]
    j3["web:<br/>pnpm install → lint → typecheck → build"]
  end
  pc --> pp --> gha
```

## 7. Дорожная карта (по документам)

```mermaid
timeline
  title Недели проекта
  Неделя 1 : проверка сигнала — песок против застройки
           : итог NARROW, лучший sand_fp 0.078 при цели 0.05
           : решение — таймлапс и сравнение, без года постройки
  Сейчас : сравнение, ролик, фото, поиск адреса
         : восемь языков, включая арабский и урду справа налево
         : 25 мест на сайте, из них 11 в Дубае
  До запуска : ключ Esri, один запасной Mapbox или MapTiler
  Дальше : мозаика страны в PMTiles и R2
         : клик «год постройки», если sand_fp станет ниже 5 %
```
