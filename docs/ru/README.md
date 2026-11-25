# sandtocity — документация на русском

> Это **рабочий перевод для разбора проекта**. Оригиналы на английском остаются главными (проект будет публичным на английском/арабском). Если оригинал поменялся, этот перевод может отставать.

**Как ОАЭ выросли из песка в город, вид из космоса, 1985–2026.**
Сравнение «тогда и сейчас», ролик и архивные фото. Свободные Landsat (30 м) и Copernicus Sentinel-2 (10 м).

Цель продукта — **все семь эмиратов** отдельными прямоугольниками, не один огромный растр.

> Статус: **неделя 1 закрыта, решение NARROW.** Таймлапс и сравнение работают. Клик «год постройки» выключен: `sand_fp` выше 5 %. Итоги — в [week1-results.md](week1-results.md).

## С чего начать

**Если вы владелец и хотите запустить сайт:** сразу открывайте [launch.md](launch.md). Там по шагам, без сокращений: аккаунт Cloudflare, домен, публикация, перенос картинок в хранилище, ключ для снимка «Сейчас», аналитика и как её читать. Что осталось сделать вам и что остаётся в коде — [TODO.md](TODO.md).

Если непонятно, почему проект вообще работает, сначала одна картинка: [pipeline.md](pipeline.md). Там же список, какие библиотеки чужие, а какой код наш.

Если разбираетесь дальше — три страницы, по порядку. Эта — первая. Хватит текста до раздела «Установка».

1. **Эта страница** — что за сайт и какие папки за что отвечают.
2. [architecture.md](architecture.md) — общая картина и раздел «Сайт»: ноутбук собирает зимние кадры, браузер отдельно берёт снимок «Сейчас».
3. [stack.md](stack.md) — где лежат файлы и какой риск остался до запуска.

Дальше только по задаче, не подряд. [TODO.md](TODO.md) — что ещё сделать. [data-sources.md](data-sources.md) — откуда кадры и какие ключи нужны. Незнакомое слово — [glossary.md](glossary.md). Как человек видит сайт и как получается зимняя картинка — [how-it-works.md](how-it-works.md), сначала папка `how/now`. Выключенные «здесь дом» и год постройки — там же, папка `how/off`, её можно не открывать. [week1-results.md](week1-results.md), [coverage.md](coverage.md) и [labels.md](labels.md) открывать, когда пойдёте пересобирать кадры или смотреть, почему модель не пошла на сайт. [deploy.md](deploy.md) — когда будете публиковать. [security.md](security.md) — перед первым коммитом секрета.

Код после этих трёх страниц: сайт начинается в `apps/web/src/components/explorer.tsx`, подготовка снимков — в `pipeline/Makefile`.

## Оглавление

| Документ | Когда открывать | Оригинал |
|---|---|---|
| [pipeline.md](pipeline.md) | Сначала это: одна схема и что чужое, а что наше | — (новый) |
| [architecture.md](architecture.md) | Шаг 2. Схемы подробнее: поток данных, модули, сайт | — (новый) |
| [stack.md](stack.md) | Шаг 3. Где что хранится, риски, мобильные, порядок Share | [../stack.md](../stack.md) |
| [TODO.md](TODO.md) | Что осталось сделать и какие ключи для этого нужны | [../TODO.md](../TODO.md) |
| [data-sources.md](data-sources.md) | Источники, что уже скачано, что показывается вживую | [../data-sources.md](../data-sources.md) |
| [launch.md](launch.md) | Запуск сайта руками: аккаунт, домен, публикация, ключ снимка | — (новый) |
| [glossary.md](glossary.md) | Словарь: спутники, модель, сайт и программы (Wrangler, pnpm, uv) | — (новый) |
| [deploy.md](deploy.md) | Как опубликовать сайт на Cloudflare | [../deploy.md](../deploy.md) |
| [security.md](security.md) | Секреты и что делать при утечке | [../../SECURITY.md](../../SECURITY.md) |
| [how-it-works.md](how-it-works.md) | Сначала что видно на сайте (`how/now`), потом выключенная модель (`how/off`) | [../how-it-works.md](../how-it-works.md) |
| [week1-results.md](week1-results.md) | Итоги недели 1 и решение go / no-go | [../week1-results.md](../week1-results.md) |
| [coverage.md](coverage.md) | Как читать таблицы покрытия снимками | [../coverage-marina_palm.md](../coverage-marina_palm.md) |
| [labels.md](labels.md) | Ручная разметка точек в QGIS | [../../labels/README.md](../../labels/README.md) |

**Не переведено намеренно:** `apps/web/README.md` и `pipeline/README.md` (одна строка со ссылкой на корневой README), `apps/web/AGENTS.md` (служебный блок, его заново создаёт `next dev`), `LICENSE` (юридический текст MIT действует только в оригинале), сами таблицы `docs/coverage-*.md` (машинный вывод, формат объяснён в [coverage.md](coverage.md)).

## Структура репозитория

| Папка | Что внутри |
|---|---|
| `pipeline/` | Python: композиты, классификатор застройки, карта года застройки, ролики. Запускается на ноутбуке. |
| `apps/web/` | Next.js 16 + MapLibre, деплой в Cloudflare Workers (через OpenNext). Кадры сейчас JPEG. PMTiles — позже, для мозаики страны. |
| `areas/` | GeoJSON тестовых районов (и граница эмирата после `make areas`). |
| `labels/` | Размеченные вручную точки для обучения ([как размечать](labels.md)). |
| `docs/` | Как это работает, источники данных, таблицы покрытия, итоги по неделям. |
| `data/` | Все растры. **В git не попадают**, пересобираются через `make`. |
| `scripts/media.sh` | Кадры, фото и растры не в git: `backup` и `restore` кладут их в Google Drive. |

```mermaid
flowchart LR
  subgraph repo["Репозиторий sandtocity"]
    P["pipeline/<br/>Python, make"]
    W["apps/web/<br/>Next.js + MapLibre"]
    A["areas/<br/>GeoJSON районов"]
    L["labels/<br/>ручные точки"]
    D["data/<br/>растры (git-ignored)"]
    DOC["docs/"]
  end
  A --> P
  L --> P
  P --> D
  P -->|отчёты coverage| DOC
  D -->|make web-samples: кадры и ролики MP4| W
  D -.->|позже: PMTiles в R2| W
```

## Секреты: прочитать первым делом

Конвейеру по умолчанию **ключи не нужны вообще**: все источники данных анонимные. Необязательные ключи (Copernicus Data Space, Cloudflare R2) хранятся только в `.env`-файлах на вашей машине, которые git игнорирует. Хук pre-commit и CI запускают [gitleaks](https://github.com/gitleaks/gitleaks). Правила и порядок действий при утечке — в [security.md](security.md).

## Установка (macOS)

```bash
brew install uv pnpm gitleaks
```

`brew` ставит программы на Mac. `uv` — библиотеки Python для снимков, `pnpm` — команды сайта, `gitleaks` ищет пароли в git. Что делает каждая — в [glossary.md](glossary.md).

```bash
git clone git@github.com:iurii-aksenov/sandtocity.git && cd sandtocity
```

```bash
pnpm install
```

`pnpm install` ставит веб-зависимости и git-хуки (lefthook).

```bash
cd pipeline && uv sync
```

`uv sync` ставит Python-зависимости (rasterio, odc-stac, lightgbm и т. д.).

## Переменные окружения

Перевод комментариев из `.env.example`. Копии с реальными значениями (`pipeline/.env`, `apps/web/.env.local`) git игнорирует.

**`pipeline/.env`** — для конвейера по умолчанию ничего не обязательно.

| Переменная | Смысл |
|---|---|
| `SANDTOCITY_BACKEND` | откуда брать Sentinel-2: `earthsearch` (по умолчанию, без ключа), `planetary` (без ключа), `cdse` (нужны ключи) |
| `SANDTOCITY_DATA_DIR` | куда писать растры; по умолчанию `<repo>/data` |
| `CDSE_S3_ACCESS_KEY`, `CDSE_S3_SECRET_KEY` | необязательные S3-ключи Copernicus Data Space |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` | позже (неделя 3+): загрузка тайлов в Cloudflare R2; токен только на запись и только на один бакет |

**`apps/web/.env.local`** — ВСЁ с префиксом `NEXT_PUBLIC_` уходит в каждый браузер, секреты туда не класть.

| Переменная | Смысл |
|---|---|
| `NEXT_PUBLIC_TILES_URL` | публичный адрес бакета с PMTiles (R2 или свой домен), неделя 3+ |
| `NEXT_PUBLIC_SITE_URL` | канонический адрес сайта для OG-картинок и ссылок; по умолчанию `https://sandtocity.ae` |

## Конвейер

Все команды запускаются из `pipeline/`. На сайте 25 мест, хотя бы одно в каждом эмирате: `marina_palm` (по умолчанию), `dubai_south`, `dubai_hills`, `palm_jebel_ali`, `downtown`, `abu_dhabi_corniche`, `sharjah_creek`, `ajman_corniche`, `uaq_creek`, `rak_old_town`, `fujairah_port` и знаковые районы `dubai_creek` (Дейра, старый Дубай и Крик-Харбор), `sobha_hartland`, `jumeirah_world`, `jvc`, `intl_city`, `arabian_ranches`, `saadiyat`, `yas_island`, `al_ain`, `masdar_city`, `sharjah_aljada`, `al_zorah`, `rak_marjan`, `mina_al_arab`. Новое место: добавить в `config.AREAS` и `export_web_samples.STORY`, `make fetch-missing NEW_TILES=...` (качает только недостающее, можно прервать и запустить снова), потом `make web-samples`. Имена мозаик (`dubai`, `abu_dhabi`, … `uae`) на ноутбуке целиком не собирать: `make all AREA=uae` не запускать.

```bash
make help
```

```bash
make coverage AREA=marina_palm
```

```bash
make all AREA=marina_palm
```

`make coverage` считает снимки по сезонам и сенсорам и пишет `docs/coverage-<area>.md`. `make all` делает все шаги из таблицы ниже подряд.

| Шаг | Что делает | Результат (`data/<area>/…`) |
|---|---|---|
| `make areas` | прямоугольники тестовых районов + граница эмирата (OSM) | `areas/*.geojson` |
| `make coverage` | число снимков 1973–2026 по сенсорам; отвечает на вопрос «есть ли S2 L2A за 2016?» | `docs/coverage-<area>.md` |
| `make landsat` | зимние композиты Landsat 5/7/8/9, облака замаскированы, приведены к OLI | `landsat/landsat_<year>.tif` |
| `make s2` | зимние композиты Sentinel-2 L2A, маска облаков по SCL | `s2/s2_<year>.tif` |
| `make s1` | годовые медианы Sentinel-1 RTC, VV/VH (дБ) | `s1/s1_<year>.tif` |
| `make mss` | вступительные кадры 1970-х с Landsat MSS (60 м) | `mss/mss_<year>.tif` |
| `make reference` | эталоны: ESA WorldCover 2021 + DLR WSF Evolution (1985–2015) | `reference/*.tif` |
| `make train` | LightGBM на Landsat, метрики на пространственном отложенном наборе, превью | `pred/landsat_<year>_{prob.tif,preview.png}`, `report_landsat.json` |
| `make train-s2` | LightGBM на Sentinel-2 + Sentinel-1 | `pred/s2_*`, `report_s2.json` |
| `make built-year` | первый год, с которого пиксель остаётся застроенным ≥2 эпохи; сравнение с WSF | `pred/built_year_landsat.{tif,png}`, `report_built_year.json` |
| `make gif` | таймлапс всех композитов, на каждом кадре год и сенсор | `timelapse_<first>_<last>.gif` |
| `make test` | юнит-тесты и синтетический сквозной тест, без сети | |

Сезон `Y` — это **1 ноября (Y-1) – 31 марта Y**: самые ясные и наименее пыльные месяцы.

**Go / no-go** после недели 1: `report_*.json → test.sand_fp`, доля пикселей голого песка, ошибочно названных «застроенными», должна быть **< 5 %**, а превью для Marina/Palm и Dubai South должны выглядеть правильно на глаз.

## Веб

```bash
scripts/media.sh restore
```

Свежий клон: кадры, архивные фото, `originals/` и `data/` из Google Drive.

```bash
cd pipeline && make web-samples
```

Или пересобрать кадры (JPEG, WebP) и ролики MP4 в `apps/web/public/samples`.

```bash
scripts/media.sh backup
```

После пересборки скопировать медиа обратно в Google Drive.

```bash
pnpm dev
```

Откроется на http://localhost:3000. Режимы: **сравнение**, **ролик**, **фото**. Языки интерфейса: английский, арабский (справа налево), хинди, урду (справа налево), русский, китайский, испанский, французский. У английского нет префикса в адресе, остальные живут под `/ar`, `/hi`, `/ur`, `/ru`, `/zh`, `/es`, `/fr`; на адресе без префикса язык берётся из браузера, меняется на заставке или в меню в углу, выбор хранится в cookie. Поиск принимает башню, район, номер Makani или координаты и ставит пин. Год кадра **Y** — зима, которая заканчивается в марте Y, поэтому последний полный кадр — **2026** (ноябрь 2025 – март 2026). Клик «в каком году построен дом» выключен.

```bash
pnpm --filter web preview
```

Запускает сборку под Cloudflare Workers локально.

```bash
pnpm --filter web exec wrangler login
git push   # CI публикует main в Cloudflare
```

`wrangler` — программа Cloudflare для публикации. `wrangler login` один раз открывает браузер, ключ входа остаётся на ноутбуке. Публикует CI: каждый пуш в `main` после проверок уходит на сайт. Шаги, домен и какие ключи для этого не нужны: [deploy.md](deploy.md). Пошагово для владельца: [launch.md](launch.md). Открытые задачи: [TODO.md](TODO.md).

Переменные `NEXT_PUBLIC_*` попадают в браузерный бандл: туда кладём только публичное (URL тайлов, URL сайта). См. `apps/web/.env.example`.

## Данные и атрибуция

Содержит изменённые данные Copernicus Sentinel 2015–2026. Снимки Landsat предоставлены NASA / Геологической службой США. Живая картинка «Сейчас» — Esri World Imagery (в городах около 0,5 м, у нас на диске её нет). Эталонные слои: ESA WorldCover 2021 (CC BY 4.0), DLR World Settlement Footprint Evolution. Границы и поиск адреса © участники OpenStreetMap (ODbL). Что скачано, что показывается вживую и какие ключи ещё необязательны: [data-sources.md](data-sources.md).

Проект не связан ни с какими государственными органами.

## Лицензия

MIT © Iurii Aksenov
