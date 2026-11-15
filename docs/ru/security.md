# Безопасность и секреты

Перевод [../../SECURITY.md](../../SECURITY.md).

Репозиторий задуман публичным. **Никакие учётные данные нельзя коммитить**, даже ненадолго: в публичном репозитории боты собирают новые пуши за минуты.

## Где нужен секрет (почти нигде)

| Что | Нужен ключ? | Где лежит ключ |
|---|---|---|
| Sentinel-2 через Earth Search; Landsat / Sentinel-1 / WorldCover через Planetary Computer | **Нет** (анонимно) | — |
| Copernicus Data Space (необязательный запасной источник) | S3 access + secret key | только `pipeline/.env` на ноутбуке |
| Загрузка тайлов в Cloudflare R2 | R2 access + secret key | только `pipeline/.env` на ноутбуке |
| Деплой сайта в Cloudflare | API-токен | `wrangler login` (через браузер) или `CLOUDFLARE_API_TOKEN` в shell; никогда в файлах |
| Снимок «Сейчас» до публичного запуска | ключ ArcGIS Location Platform; один запасной — Mapbox или MapTiler | не в git. Ограничить доменом сайта. В адресе тайла браузер ключ всё равно увидит |
| Секреты сайта во время работы (не планируются) | — | `wrangler secret put NAME`; локально в `apps/web/.dev.vars` |
| CI | **Никаких секретов** | — |

```mermaid
flowchart TB
  dev["💻 Ноутбук разработчика"]
  dev -->|"pipeline/.env (git-ignored)"| keys["CDSE S3, R2 ключи"]
  dev -->|"wrangler login"| cf["Cloudflare"]
  dev -->|"git commit"| hook{"lefthook pre-commit<br/>gitleaks --staged<br/>+ проверка больших файлов"}
  hook -->|чисто| push{"pre-push<br/>gitleaks по истории"}
  hook -->|"найден секрет"| stop1["⛔ коммит отклонён"]
  push --> gh["GitHub"]
  gh --> ci["CI: gitleaks по всей истории<br/>permissions: contents: read<br/>без секретов"]
  browser["🌐 Браузер"] -.->|"видит только NEXT_PUBLIC_*"| pub["URL тайлов, URL сайта"]
```

Правила:

- Настоящие значения кладутся только в `.env` / `.dev.vars`, которые git игнорирует. Коммитим только `.env.example` с **пустыми** значениями.
- В веб-приложении всё с префиксом `NEXT_PUBLIC_` отправляется в каждый браузер. Кладите туда только публичное (URL тайлов, домен).
- Никогда не вставляйте ключи в чат с ИИ, issue, описание PR или скриншот.
- Перед каждым коммитом `lefthook` запускает `gitleaks` по индексированным изменениям. CI запускает `gitleaks` по всей истории.

## Перед тем как сделать репозиторий публичным

1. `gitleaks git --redact -v`: просканировать **всю историю**, результат должен быть чистым.
2. Settings → Code security → включить **Secret scanning** и **Push protection**.
3. Settings → Actions → General → Workflow permissions: **Read repository contents**.

## Если секрет утёк

1. **Сначала отзовите / смените ключ**, прямо сейчас, в панели провайдера (Copernicus Data Space → S3 credentials; Cloudflare → API tokens / R2). Удаление коммита *не* помогает: ключ надо считать публичным.
2. Затем удалите его из истории (`git filter-repo --replace-text`) и сделайте force-push.
3. Проверьте логи использования у провайдера на действия, которых вы не делали.
