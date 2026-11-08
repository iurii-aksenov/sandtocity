# Деплой

Перевод [../deploy.md](../deploy.md).

Сайт — Next.js на Cloudflare Workers через OpenNext. Своей базы и своего тайл-сервера нет. Зимние JPEG, GIF-ролики и 27 архивных фото едут внутри ассетов Worker (`apps/web/public/samples`, `apps/web/public/archive`, около 175 МБ). В git их **нет**: они лежат на ноутбуке и в Google Drive. Резкая картинка «Сейчас» и подложка режима фото — тайлы Esri, их грузит браузер. Поиск адреса ходит в Nominatim с Worker (`/api/geocode`).

Нужен Node **22 или новее**. Конфиг Wrangler — `apps/web/wrangler.jsonc` (имя `sandtocity`). Там специально нет account id и нет секретов.

## Что нужно перед первой публикацией

1. Аккаунт Cloudflare. Это единственный вход, без которого сайт не попадёт в интернет.
2. Репозиторий и зависимости: из корня `pnpm install`.
3. Медиа на диске. В свежем клоне есть только JSON-каталоги, кадров и фото нет. Вернуть их из Google Drive: `scripts/media.sh restore`, или пересобрать кадры: `cd pipeline && uv sync && make web-samples` (нужен `data/`; ключ не нужен, Planetary Computer и Earth Search анонимные). Архивные фото берутся только из Drive или `originals/`.
4. После нового `make web-samples` запустить `scripts/media.sh backup`, чтобы в Drive были те же кадры, что на сайте.

Для этого деплоя **не** нужны ключи Sentinel, Landsat, Esri или Nominatim. Необязательные ключи — в [data-sources.md](data-sources.md) и [TODO.md](TODO.md).

## Публикация

Из корня репозитория:

```bash
pnpm --filter web exec wrangler login
```

В первый раз откроется браузер, OAuth-токен сохранится вне репозитория. Для деплоя из CI вместо этого положите `CLOUDFLARE_API_TOKEN` в shell или в секреты CI, не в файл, который коммитится.

```bash
pnpm --filter web deploy
```

Команда собирает OpenNext и заливает Worker. Адрес будет вида `https://sandtocity.<account>.workers.dev`, пока не привязан свой домен.

Проверка: сравнение открывается, справа живой спутник, слева зимний JPEG выбранного года, в режиме фото есть пины, адрес внутри ОАЭ переносит карту к точке.

## sandtocity.com

1. Добавьте домен в тот же аккаунт Cloudflare (неймсерверы зоны должны быть неймсерверами Cloudflare).
2. Workers → `sandtocity` → Settings → Domains & Routes → добавьте `sandtocity.com` (и `www`, если нужен).
3. Публичный адрес сайта, чтобы ссылки «поделиться» и OG-теги смотрели на него. В `apps/web/.env.local` (git его не видит) или в переменных сборки Worker:

```bash
NEXT_PUBLIC_SITE_URL=https://sandtocity.com
```

Это публичное значение, не секрет. `NEXT_PUBLIC_TILES_URL` оставьте пустым, пока нет мозаики PMTiles.

После смены передеплойте: `pnpm --filter web deploy`.

## Локальная проверка сборки Workers

```bash
pnpm --filter web preview
```

Обычная разработка — `pnpm dev` (http://localhost:3000).

## Чего этот деплой не делает

- Растр на всю страну. Только сюжетные прямоугольники. Национальная мозаика — отдельная задача R2 + PMTiles, и токен записи в R2 понадобится тогда, не сейчас.
- Пиксели Esri/Maxar на нашем диске. Если Esri закроет URL тайлов, правая сторона «Сейчас» погаснет; зимние JPEG останутся.
- Секретов внутри Worker. Если секрет когда-нибудь понадобится: `pnpm --filter web exec wrangler secret put NAME`, локальная копия в `apps/web/.dev.vars` (git его не видит).
