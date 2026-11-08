# Технологии и где что хранить

Обновлено 8 ноября 2026. Английская версия: [../stack.md](../stack.md).

Коротко: **код и описания — в git, картинки — на ноутбуке и в Google Drive, публикует сайт Cloudflare.** Свежий снимок «Сейчас» грузится у Esri напрямую в браузер и у нас не хранится. Пока это работает бесплатно; ниже — когда и что менять.

## Как устроено

```
 ноутбук                                    интернет
 ───────                                    ────────
 pipeline/ (Python)                         Planetary Computer, Earth Search
   │ make landsat / s2  ◀── скачивает ────  (Landsat, Sentinel-2, без ключей)
   ▼
 data/  GeoTIFF, 2,5 ГБ
   │ make web-samples
   ▼
 apps/web/public/  JPEG + GIF + фото, 179 МБ
   │ pnpm --filter web deploy
   ▼
 Cloudflare Worker (сайт + картинки) ───────▶ браузер посетителя
                                               ▲  ▲
            Esri World Imagery (снимок «Сейчас») ┘  └ Nominatim (поиск адреса, через Worker)

 scripts/media.sh backup ──▶ Google Drive (копия картинок, originals/, data/)
 git push                ──▶ GitHub (код, документы, JSON-каталоги)
```

## Где что лежит

| Что | Размер | Где живёт | Копия | Если потерять |
|---|---|---|---|---|
| Код, документы, `catalog.json`, `manifest.json` | < 1 МБ | GitHub | клоны | — |
| `data/` — зимние GeoTIFF | 2,5 ГБ | ноутбук | Google Drive | пересобрать `make landsat s2`: часы скачивания |
| `originals/` — исходники архивных фото | 48 МБ | ноутбук | Google Drive | **трудно**: отбор и лицензии делались руками |
| `public/samples` — кадры JPEG (185 шт.) | 50 МБ | ноутбук → Cloudflare | Google Drive | `make web-samples` за минуту, если есть `data/` |
| `public/samples` — ролики GIF (11 шт.) | 88 МБ | ноутбук → Cloudflare | Google Drive | там же |
| `public/archive` — фото на сайте | 40 МБ | ноутбук → Cloudflare | Google Drive | из `originals/` |
| Секреты (`.env`, токены) | — | только ноутбук | **нет**, и не нужно | выпустить заново |
| Снимок Esri «Сейчас» | — | у Esri | — | хранить запрещено |

Медиа не в git: история git хранит каждую версию картинки навсегда, и репозиторий разрастается до гигабайтов. Git LFS на GitHub бесплатно даёт около 1 ГБ — этого не хватит уже на `data/`. Google Drive здесь — **резервная копия**, а не хостинг: отдавать картинки посетителям с Drive нельзя.

Команды:

```bash
scripts/media.sh backup    # ноутбук → Google Drive
scripts/media.sh restore   # Google Drive → новый ноутбук / свежий клон
scripts/media.sh status    # сравнить размеры
```

По умолчанию папка — `Google Drive (you@example.com)/My Drive/sandtocity-media`. Другая — через `SANDTOCITY_MEDIA_DIR=...`.

## Как обновить кадры

1. `cd pipeline && make landsat s2 AREA=...` — если нужны новые годы или места.
2. `make web-samples` — пересобрать JPEG и GIF.
3. `scripts/media.sh backup` — положить копию в Drive.
4. `pnpm --filter web deploy` — опубликовать.
5. `git commit` — только если поменялся код или `catalog.json`.

## Стек: что оставить, что поменять

| Часть | Сейчас | Решение |
|---|---|---|
| Сайт | Next.js 16 на Cloudflare Workers (OpenNext) | **Оставить.** Бесплатный тариф, свой домен, один деплой. |
| Карта | MapLibre | **Оставить.** Открытая, без ключа. |
| Снимок «Сейчас» | Esri World Imagery напрямую, без ключа | **Риск №1, решить до публичного запуска.** См. ниже. |
| Кадры | JPEG в ассетах Worker | Перевести в **WebP**: кадры Sentinel-2 по 1,3–1,6 МБ, WebP примерно на треть меньше. Важно для мобильного интернета. |
| Ролики | GIF 8–13 МБ | Заменить на **MP4/WebM** (≈1 МБ): GIF — самый тяжёлый формат для 24 кадров. |
| Хранение картинок на сайте | внутри Worker | Перенести в **Cloudflare R2**, когда картинок станет больше ~300 МБ, появится мозаика страны или захочется обновлять кадры без деплоя. |
| Поиск адреса | публичный Nominatim через Worker | До заметного трафика — свой или платный геокодер: публичный сервер разрешает примерно 1 запрос в секунду и не для продакшена. |
| Аналитика | нет | Добавить **Cloudflare Web Analytics** (бесплатно, без cookie): увидим, с каких устройств и стран заходят, а значит, верен ли порядок соцсетей в Share. |

### Риск №1: лицензия снимка «Сейчас»

Тайлы Esri World Imagery открываются без ключа, но это не разрешение. Сотрудники Esri пишут, что сервис используется только с лицензией ArcGIS Online / Enterprise и не для коммерческого использования ([форум Esri](https://community.esri.com/t5/arcgis-location-platform-developers-ques/inquiry-about-world-imagery/m-p/1569266)). Для личного некоммерческого сайта это серая зона, для сайта с рекламой или спонсором — нарушение.

Что сделать до запуска (выбрать одно, условия проверить на сайте поставщика):

- **ArcGIS Location Platform** — аккаунт разработчика Esri с ключом API и бесплатной квотой; тот же снимок, легально.
- **Mapbox Satellite** или **MapTiler Satellite** — ключ API и бесплатная квота, похожая детализация.
- **EOX Sentinel-2 cloudless** — бесплатно, но 10 м, а не 0,5 м; для новых лет — некоммерческая лицензия.

### Когда переходить на R2

Сейчас 240 файлов и 179 МБ. Лимиты бесплатного Worker: 20 000 файлов, до 25 МиБ на файл ([Cloudflare](https://developers.cloudflare.com/workers/platform/limits)) — запас большой. R2 даёт бесплатно 10 ГБ хранения, 10 млн чтений в месяц и не берёт за трафик ([Cloudflare R2](https://developers.cloudflare.com/r2/pricing)). Переход: бакет `sandtocity-media`, домен `media.sandtocity.com`, загрузка `rclone` (уже стоит на ноутбуке), в приложении — переменная `NEXT_PUBLIC_MEDIA_URL` вместо `/samples`. После этого Drive остаётся копией только для `originals/` и `data/`.

## Мобильные устройства

Проверено 8 ноября 2026:

| Что | iPhone (Safari, симулятор iPhone 17 Pro) | Android (эмуляция Chromium) |
|---|---|---|
| Сравнение: тянуть линию пальцем | ✓ | ✓ |
| Поиск: клавиатура без автоприближения страницы | ✓ (шрифт 16 px) | ✓ |
| Share: системное меню с кадром и ссылкой | ✓ «1 Link and 1 Image» | не проверено (в эмуляции нет `navigator.share`) |
| Ролик: пуск, пауза, шкала пальцем | ✓ | ✓ |
| Фото, ссылка на конкретное фото | ✓ | ✓ |
| Альбомная ориентация | ✓ панель в одну строку | ✓ |
| Вырез экрана и полоска «домой» | ✓ `viewport-fit=cover` + отступы | ✓ |
| Иконка «На экран Домой» | ✓ `apple-icon` | ✓ `manifest.webmanifest` |

Осталось проверить руками на **живом** Android (Chrome, Samsung Internet) и iPhone: системное меню Share, «Скопировать», Instagram через меню, скачивание кадра.

## Share: почему такой порядок

Ссылками в основном делятся в личных переписках, поэтому первыми идут мессенджеры. Порядок зависит от языка сайта:

| Язык | Порядок | Почему |
|---|---|---|
| EN (ОАЭ) | WhatsApp, Instagram, Facebook, Snapchat, LinkedIn, Telegram, X, почта | ОАЭ, январь 2025, охват рекламы: Facebook 9,7 млн, Instagram 7,6 млн, Snapchat 5,1 млн, X 3,0 млн ([DataReportal](https://datareportal.com/reports/digital-2025-united-arab-emirates)); WhatsApp — основной мессенджер страны |
| AR | WhatsApp, Snapchat, X, Instagram, Facebook, Telegram, LinkedIn, почта | арабоязычная аудитория Залива сильнее остальных сидит в Snapchat и X |
| RU | Telegram, WhatsApp, ВКонтакте, Instagram, Facebook, X, LinkedIn, почта | в России WhatsApp ~97 млн и Telegram ~91 млн в месяц, в 2026 Telegram вышел на первое место ([Газета.ru / Mediascope](https://www.gazeta.ru/tech/news/2025/09/22/26785136.shtml), [3DNews](https://3dnews.ru/1137826/telegram-oboshyol-whatsapp-i-stal-samim-populyarnim-messendgerom-v-rossii/print)) |

TikTok самый большой в ОАЭ по охвату (11,3 млн), но, как iMessage и AirDrop, не принимает ссылку с веб-страницы. Их открывает кнопка **«Отправить через…»** — на телефоне она главная и отправляет кадр вместе со ссылкой. Instagram тоже получает картинку через это меню; на компьютере вместо этого копируется подпись.

Порядок — гипотеза по открытой статистике. После запуска сверить с аналитикой.
