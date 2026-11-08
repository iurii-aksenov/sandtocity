# Архитектура в схемах

Новый документ, в английских оригиналах его нет. Схемы составлены по коду репозитория на 8 ноября 2026 (ветка `docs/ru-translation`).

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
    R2[("R2<br/>PMTiles (неделя 3)")]
    WK["Workers<br/>Next.js через OpenNext"]
  end

  ESRI["Esri World Imagery<br/>«Сейчас» и режим фото, без ключа, не скачиваем"]
  U["🌐 Браузер<br/>MapLibre"]

  ES & PC & DLR & OSM & CDSE --> PIPE
  PIPE --> DATA
  DATA -.->|"неделя 3: загрузка тайлов"| R2
  WK -->|HTML/JS| U
  R2 -->|"HTTP Range-запросы"| U
  ESRI -->|тайлы вживую| U
```

Ключевая идея: **нет своего бэкенда и тайл-сервера**. Тяжёлые расчёты идут один раз на ноутбуке, результат — статичные файлы в R2, а сайт — статичная страница на Workers.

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
| `config.py` | `AREAS` (5 районов с bbox), CRS `EPSG:32640`, `season_dates(year)`, класс `Secret`, который не печатает своё значение |
| `sources.py` | `open_catalog`, `search`, `load` поверх odc-stac; `configure_cdse` для запасного источника |
| `composites.py` | сборка медианных композитов; `select_landsat` отбрасывает Landsat 7 с полосами, если есть ≥ 3 других снимков |
| `rasterops.py` | `s2_clear_mask`, `s2_to_reflectance` (сдвиг −1000), `built_year` |
| `model.py` | `landsat_features`/`s2_features`, `block_split` 32×32, `train_model` (LightGBM), `metrics` с `sand_fp` |
| `reference.py` | ESA WorldCover и DLR WSF Evolution, перепроецированные на сетку района |
| `gif.py` | таймлапс с годом и сенсором на кадре, водяной знак `sandtocity.com` |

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

Каждый район выбран так, чтобы история его застройки была известна: на нём модель можно проверить «на глаз».

## 5. Веб и доставка тайлов

```mermaid
sequenceDiagram
  actor U as Пользователь
  participant B as Браузер (Explorer)
  participant W as Cloudflare Workers
  participant O as OpenFreeMap
  participant R as R2 (PMTiles)

  U->>W: GET sandtocity.com
  W-->>B: HTML + JS (Next.js)
  B->>O: стиль и векторная подложка
  Note over B: MapView грузится только на клиенте (ssr: false)
  U->>B: двигает ползунок → year = 2006
  B->>R: Range-запрос frames/2006.pmtiles (заголовок файла)
  R-->>B: индекс тайлов
  B->>R: Range-запрос нужных тайлов z/x/y
  R-->>B: растровые тайлы
  U->>B: клик по карте
  B-->>U: координаты + «год застройки — после первого релиза данных»
```

Состояние на сейчас (`apps/web/src/`):

- `lib/site.ts`: шкала 1985–2026; до 2015 — Landsat 30 м, с 2016 — Sentinel-2 10 м; `TILES_URL` пуст до недели 3.
- `components/explorer.tsx`: ползунок, кнопка «▶» (шаг 600 мс), поиск отключён («coming soon»), попап по клику.
- `components/map-view.tsx`: MapLibre + протокол `pmtiles://`, слой `frames/${year}.pmtiles`.

```mermaid
flowchart TB
  page["app/page.tsx"] --> ex["Explorer<br/>state: year, playing, picked"]
  ex -->|"year, onPick"| mv["MapView<br/>MapLibre + pmtiles"]
  ex --> slider["ползунок + ▶"]
  ex --> search["поиск адреса<br/>(отключён)"]
  ex --> popup["попап клика"]
  site["lib/site.ts<br/>FIRST/LAST_YEAR, sensorFor,<br/>TILES_URL, BASEMAP_STYLE"] -.-> ex & mv
  how["app/how-it-works/page.tsx"]
  og["app/opengraph-image.tsx"]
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
           : решение — таймлапс + тогда/сейчас
  Неделя 2 : (не описана в репозитории)
  Неделя 3 : PMTiles для каждого кадра и года застройки
           : загрузка в R2, ползунок показывает снимки
  Дальше : поиск адреса
         : английский / арабский интерфейс (по словам автора)
```
