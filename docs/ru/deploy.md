# Деплой

Перевод [../deploy.md](../deploy.md).

> Пошаговая инструкция для владельца, без сокращений и с проверкой каждого шага, — в [launch.md](launch.md). Этот документ — технический справочник к ней.

Сайт — Next.js на Cloudflare Workers через OpenNext. Своей базы и своего тайл-сервера нет. Зимние кадры (JPEG и WebP), ролики MP4 и 27 архивных фото едут внутри ассетов Worker (`apps/web/public/samples`, `apps/web/public/archive`, около 175 МБ). В git их **нет**: они лежат на ноутбуке и в Google Drive. Резкая картинка «Сейчас» и подложка режима фото — тайлы Esri, их грузит браузер. Поиск адреса ходит в Nominatim с Worker (`/api/geocode`).

Нужен Node **22 или новее**. Конфиг Wrangler — `apps/web/wrangler.jsonc` (имя `sandtocity`). Там специально нет account id и нет секретов.

## Что нужно перед первой публикацией

1. Аккаунт Cloudflare. Это единственный вход, без которого сайт не попадёт в интернет.
2. Репозиторий и зависимости: из корня `pnpm install`.
3. Медиа на диске. В свежем клоне есть только JSON-каталоги, кадров и фото нет. Вернуть их из Google Drive: `scripts/media.sh restore`, или пересобрать кадры: `cd pipeline && uv sync && make web-samples` (нужен `data/`; ключ не нужен, Planetary Computer и Earth Search анонимные). Архивные фото берутся только из Drive или `originals/`.
4. После нового `make web-samples` запустить `scripts/media.sh backup`, чтобы в Drive были те же кадры, что на сайте.

Чтобы выложить текущую сборку, **не** нужны ключи Sentinel, Landsat или Nominatim. Ключ Esri для этой сборки тоже не требуется: снимок «Сейчас» пока берётся с открытого адреса. До публичного запуска его надо заменить на ключ ArcGIS Location Platform. Список — в [data-sources.md](data-sources.md) и [TODO.md](TODO.md).

## Публикация

Из корня репозитория:

```bash
pnpm --filter web exec wrangler login
```

В первый раз откроется браузер, OAuth-токен сохранится вне репозитория. Для деплоя из CI вместо этого положите `CLOUDFLARE_API_TOKEN` в shell или в секреты CI, не в файл, который коммитится.

```bash
pnpm --filter web run deploy
```

Команда собирает OpenNext и заливает Worker. Адрес будет вида `https://sandtocity.<account>.workers.dev`, пока не привязан свой домен.

Проверка: сравнение открывается, справа живой спутник, слева зимний JPEG выбранного года, в режиме фото есть пины, адрес внутри ОАЭ переносит карту к точке.

## sandtocity.ae

1. Добавьте домен в тот же аккаунт Cloudflare (неймсерверы зоны должны быть неймсерверами Cloudflare).
2. Workers → `sandtocity` → Settings → Domains & Routes → добавьте `sandtocity.ae` (и `www`, если нужен).
3. Публичный адрес сайта, чтобы ссылки «поделиться» и OG-теги смотрели на него. В `apps/web/.env.local` (git его не видит) или в переменных сборки Worker:

```bash
NEXT_PUBLIC_SITE_URL=https://sandtocity.ae
```

Это публичное значение, не секрет. `NEXT_PUBLIC_TILES_URL` оставьте пустым, пока нет мозаики PMTiles.

После смены передеплойте: `pnpm --filter web run deploy`.

4. Закройте адрес `workers.dev`: добавьте `"workers_dev": false` в `apps/web/wrangler.jsonc` и передеплойте. Только после того, как сайт открывается по домену, иначе у сайта не останется адреса.

## Защита от ботов и выжигания квот

На тарифе **Workers Free** деньги не под угрозой: после 100 000 запросов в сутки сайт до полуночи UTC отвечает ошибкой 1027, счёт не приходит. Файлы из `public/` (кадры, ролики, фото) — статические ассеты, в лимит не входят. Если когда-нибудь перейдёте на Workers Paid, сначала включите уведомление о расходах в Billing.

Уже в коде:

- `/api/geocode` пропускает 20 запросов в минуту с одного IP (`ratelimits` → `GEOCODE_LIMITER` в `wrangler.jsonc`) и сутки хранит ответы в кеше Cloudflare: один и тот же адрес не уходит в Nominatim или Makani дважды. Кеш работает только на своём домене, не на `workers.dev`.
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
