# Источники данных

Перевод [../data-sources.md](../data-sources.md).

Всё анонимно, если не указано иное. «Проверить» — сверить при первом реальном запуске: имена эндпоинтов и ассетов меняются.

| Слой | Годы | Разрешение | Где | Ключ? | Лицензия |
|---|---|---|---|---|---|
| Sentinel-2 L2A (Collection 1) | 2015–сейчас | 10 м | Earth Search `sentinel-2-c1-l2a` (AWS, Element 84) | нет | Copernicus: бесплатно, в т. ч. коммерчески; нужна атрибуция |
| Sentinel-2 L2A | 2017–сейчас (раньше — через перепроцессинг) | 10 м | Planetary Computer `sentinel-2-l2a` | нет (SAS-токен подписывается автоматически) | то же |
| Sentinel-2 L2A (запасной) | 2015–сейчас | 10 м | Copernicus Data Space STAC + S3 | **да**, S3-ключи в `.env` | то же |
| Landsat C2 L2 (TM, ETM+, OLI) | 1984–сейчас | 30 м (тепловой 100–120 м, передискретизирован) | Planetary Computer `landsat-c2-l2` | нет | USGS: общественное достояние; упоминание приветствуется |
| Landsat C2 L1 MSS | 1972–2013 | 60 м | Planetary Computer `landsat-c2-l1` | нет | общественное достояние |
| Sentinel-1 RTC | 2014–сейчас | 10 м | Planetary Computer `sentinel-1-rtc` | нет (проверить) | Copernicus |
| ESA WorldCover | 2020, 2021 | 10 м | Planetary Computer `esa-worldcover` | нет | CC BY 4.0 |
| WSF Evolution | 1985–2015 | 30 м | DLR `download.geoservice.dlr.de/WSF_EVO/` (проверить именование тайлов) | нет | CC BY 4.0 (проверить) |
| GHSL built-up (необязательно) | 1975–2030, раз в 5 лет | 10/100 м | JRC `ghsl.jrc.ec.europa.eu` | нет | CC BY 4.0 |
| Граница эмирата | — | — | OpenStreetMap через Nominatim | нет | ODbL |
| Подложка карты | — | — | OpenFreeMap | нет | OSM / ODbL |

## Хронология сенсоров

💡 Добавлено при переводе: какие спутники покрывают какие годы.

```mermaid
gantt
  title Спутники и эталоны по годам
  dateFormat YYYY
  axisFormat %Y
  section Landsat
  MSS (60 м)              :1972, 2013
  Landsat 4 TM (30 м)     :1982, 1993
  Landsat 5 TM (30 м)     :1984, 2011
  Landsat 7 ETM+          :1999, 2003
  Landsat 7 SLC-off (полосы) :crit, 2003, 2024
  Landsat 8 OLI           :2013, 2026
  Landsat 9 OLI-2         :2021, 2026
  section Copernicus
  Sentinel-1 радар (10 м) :2014, 2026
  Sentinel-2 оптика (10 м):2015, 2026
  section Эталоны
  WSF Evolution           :1985, 2015
  WorldCover              :milestone, 2021, 0d
  section Сайт
  кадры Landsat           :active, 1985, 2015
  кадры Sentinel-2        :active, 2016, 2026
```

## Подводные камни

- **S2 processing baseline 04.00 (25 января 2022)** прибавляет +1000 к значениям L2A. В Earth Search C1 это уже убрано; для Planetary/CDSE конвейер вычитает сдвиг для каждой сцены (`rasterops.s2_to_reflectance`).
- **Landsat 7 SLC-off** (после 31 мая 2003): снимки с полосами. Конвейер использует их, только если в сезоне меньше 3 снимков с других спутников (`composites.select_landsat`).
- **2012 год** покрыт только Landsat 7 SLC-off (Landsat 5 закончил работу в ноябре 2011, Landsat 8 начал в апреле 2013). Ждите пропусков; в таймлапсе пометьте кадр как «частичный».
- **TM/ETM+ против OLI**: приводятся друг к другу коэффициентами OLS из Roy et al. 2016, иначе в 2013 году цвета скачут.
- **До 2014 радара нет.** Модель Landsat вместо него использует тепловой канал (бетон и песок нагреваются по-разному).
- **Летняя пыль**: композиты берут только ноябрь–март.
