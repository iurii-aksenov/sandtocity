# Деплой

Перевод [../deploy.md](../deploy.md).

> Пошаговая инструкция для владельца, без сокращений и с проверкой каждого шага, — в [launch.md](launch.md). Этот документ — технический справочник к ней.

Сайт — Next.js на Cloudflare Workers через OpenNext. Своей базы и своего тайл-сервера нет. Зимние кадры (JPEG и WebP), ролики MP4 и 27 архивных фото едут внутри ассетов Worker (`apps/web/public/samples`, `apps/web/public/archive`, около 175 МБ). В git их **нет**: они лежат на ноутбуке и в Google Drive. Резкая картинка «Сейчас» и подложка режима фото — тайлы Esri, их грузит браузер. Поиск адреса ходит в Nominatim с Worker (`/api/geocode`).

Нужен Node **22 или новее**: это программа, которая собирает сайт на ноутбуке. Wrangler — программа Cloudflare, которая загружает собранный сайт на её серверы. Она уже лежит в зависимостях сайта, отдельно её не ставят. Её настройки — `apps/web/wrangler.jsonc` (имя `sandtocity`). Там специально нет account id и нет секретов. `pnpm --filter web` значит «запусти команду только в папке сайта». Остальные имена программ — в [glossary.md](glossary.md).

## Что нужно перед первой публикацией

1. Аккаунт Cloudflare. Это единственный вход, без которого сайт не попадёт в интернет.
2. Репозиторий и зависимости: из корня `pnpm install`.
3. Медиа на диске. В свежем клоне есть только JSON-каталоги, кадров и фото нет. Вернуть их из Google Drive: `scripts/media.sh restore`, или пересобрать кадры: `cd pipeline && uv sync && make web-samples` (нужен `data/`; ключ не нужен, Planetary Computer и Earth Search анонимные). Архивные фото берутся только из Drive или `originals/`.
4. После нового `make web-samples` запустить `scripts/media.sh backup`, чтобы в Drive были те же кадры, что на сайте.

Чтобы выложить текущую сборку, **не** нужны ключи Sentinel, Landsat или Nominatim. Ключ Esri для этой сборки тоже не требуется: снимок «Сейчас» пока берётся с открытого адреса. До публичного запуска его надо заменить на ключ ArcGIS Location Platform. Список — в [data-sources.md](data-sources.md) и [TODO.md](TODO.md).

## Публикация

Из корня репозитория:

Запушьте в `main`. Job `deploy` в `.github/workflows/ci.yml` запускается после проверок: убеждается, что все фото из `public/archive/manifest.json` (оригинал, миниатюра, обложка) и оба портрета автора лежат в R2, собирает OpenNext и заливает Worker. Фото архива и автора Worker отдаёт из R2 по адресам `/archive/*` и `/about/*` (`worker.mjs`, binding `MEDIA`), поэтому сборке медиа с ноутбука не нужны. Деплои идут по одному, новый пуш ждёт текущий. Передеплоить текущий `main` без коммита: `gh workflow run ci`.

Новые фото или перерисованная обложка сайта: сначала `scripts/media.sh r2`, потом пуш. Скрипт пишет `apps/web/og-site.version` (`?v=` обложки), закоммитьте его, если он поменялся. Пуш раньше загрузки остановит деплой со списком недостающих файлов, сайт останется прежним.

Секреты GitHub для деплоя (Settings → Secrets and variables → Actions): `CLOUDFLARE_API_TOKEN` (шаблон **Edit Cloudflare Workers**, только этот аккаунт), `CLOUDFLARE_ACCOUNT_ID` и значения сборки из `apps/web/.env.production.local` / `.env.local`: `NEXT_PUBLIC_MEDIA_URL` (обязательно), `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SATELLITE_PROVIDER`, `NEXT_PUBLIC_TILES_URL`, `NEXT_PUBLIC_ARCGIS_KEY`, `NEXT_PUBLIC_MAPBOX_TOKEN`, `NEXT_PUBLIC_CF_BEACON_TOKEN`.

С ноутбука тот же деплой без CI: `scripts/media.sh r2` (медиа) и `scripts/deploy.sh` (сайт). Скрипт публикует ровно запушенный `origin/main` из worktree `../_worktrees/deploy`, а не рабочую папку, и делает ту же проверку R2. Один раз нужен `wrangler login`.

Не запускайте `pnpm --filter web run deploy` на ноутбуке: он выкладывает всё, что лежит на диске, вместе с недоделанными правками. Откатить неудачную версию: `pnpm --filter web exec wrangler rollback`.

Проверка: сравнение открывается, справа живой спутник, слева зимний JPEG выбранного года, в режиме фото есть пины, адрес внутри ОАЭ переносит карту к точке.

## sandtocity.ae

1. Добавьте домен в тот же аккаунт Cloudflare (неймсерверы зоны должны быть неймсерверами Cloudflare).
2. Workers → `sandtocity` → Settings → Domains & Routes → добавьте `sandtocity.ae` (и `www`, если нужен).
3. Публичный адрес сайта, чтобы ссылки «поделиться» и OG-теги смотрели на него. В `apps/web/.env.local` (git его не видит) или в переменных сборки Worker:

```bash
NEXT_PUBLIC_SITE_URL=https://sandtocity.ae
```

Это публичное значение, не секрет. `NEXT_PUBLIC_TILES_URL` оставьте пустым, пока нет мозаики PMTiles.

После смены обновите секрет `NEXT_PUBLIC_SITE_URL` в GitHub и запустите `gh workflow run ci`.

4. Закройте адрес `workers.dev`: добавьте `"workers_dev": false` в `apps/web/wrangler.jsonc` и передеплойте. Только после того, как сайт открывается по домену, иначе у сайта не останется адреса.

## Защита от ботов и выжигания квот

На тарифе **Workers Free** деньги не под угрозой: после 100 000 запросов в сутки сайт до полуночи UTC отвечает ошибкой 1027, счёт не приходит. Файлы из `public/` (кадры, ролики, фото) — статические ассеты, в лимит не входят. Если когда-нибудь перейдёте на Workers Paid, сначала включите уведомление о расходах в Billing.

Уже в коде:

- `/api/geocode` пропускает 20 запросов в минуту с одного IP (`ratelimits` → `GEOCODE_LIMITER` в `wrangler.jsonc`) и сутки хранит ответы в кеше Cloudflare: один и тот же адрес не уходит в Nominatim или Makani дважды. Кеш работает только на своём домене, не на `workers.dev`. На Worker, если лимитера или IP посетителя нет, ответ 429 и до Nominatim запрос не доходит. Запрос из браузера, который помечен как чужой сайт, получает 403. В `next dev` привязки нет, локальный поиск работает.
- `preview_urls: false`: у версий нет публичных копий сайта.
- `robots.txt` закрывает `/api/` для всех. Остальной сайт открыт поисковикам и ИИ-краулерам намеренно (GEO): цитаты в ответах ChatGPT, Claude, Perplexity и Google AI Overviews дают охват. Слушаются его только вежливые боты.

В панели Cloudflare, когда `sandtocity.ae` подключён к аккаунту (бесплатный план):

1. **Security → Bots**: включить **Bot Fight Mode**. **Block AI bots** не включать: он спрячет сайт из ответов ИИ, вопреки `robots.txt`.
2. **Security → WAF → Rate limiting rules**: одно правило, путь начинается с `/api/`, 30 запросов за 10 секунд с IP → Block. Второй слой перед Worker'ом.
3. **Scrape Shield → Hotlink Protection**: включить, чтобы чужие сайты не встраивали кадры и ролики напрямую.
4. Во время атаки: **Overview → Under Attack Mode**, один переключатель, потом выключить.

Аккаунты: двухфакторный вход (приложение или ключ, не SMS) в Cloudflare, GitHub и Google (на Drive лежит `originals/`). Токен для деплоя из CI: только **Edit Cloudflare Workers** на этот аккаунт, никогда Global API Key.

## Локальная проверка сборки Workers

```bash
pnpm --filter web preview
```

Обычная разработка — `pnpm dev` (http://localhost:3000).

## Чего этот деплой не делает

- Растр на всю страну. Только сюжетные прямоугольники. Национальная мозаика — отдельная задача R2 + PMTiles, и токен записи в R2 понадобится тогда, не сейчас.
- Пиксели Esri/Maxar на нашем диске. Если Esri закроет URL тайлов, правая сторона «Сейчас» погаснет; зимние JPEG останутся.
- Секретов внутри Worker. Если секрет когда-нибудь понадобится: `pnpm --filter web exec wrangler secret put NAME`, локальная копия в `apps/web/.dev.vars` (git его не видит).
