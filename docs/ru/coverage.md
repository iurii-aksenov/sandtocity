# Покрытие снимками: как читать таблицы

Таблицы генерирует `make coverage` — это машинный вывод, поэтому здесь объяснён формат, а сами таблицы остаются в оригиналах:

- [Dubai Marina + Palm Jumeirah](../coverage-marina_palm.md)
- [Dubai South](../coverage-dubai_south.md)
- [Downtown Dubai](../coverage-downtown.md)
- [Dubai Hills](../coverage-dubai_hills.md)
- [Palm Jebel Ali](../coverage-palm_jebel_ali.md)

Перевод шапки: *Зимние сезоны (ноябрь–март). Ячейка = всего снимков / снимков с облачностью < 20 %. У Landsat 7 после мая 2003 полосы SLC-off.*

| Колонка | Что это |
|---|---|
| Season | год сезона (сезон 2017 = ноябрь 2016 – март 2017) |
| MSS | Landsat 1–5 MSS, 60 м, 1970-е |
| L4, L5 | Landsat 4/5 TM, 30 м |
| L7 | Landsat 7 ETM+ (после 2003 — с полосами) |
| L8, L9 | Landsat 8/9 OLI |
| S2 (earthsearch) / S2 (planetary) | Sentinel-2 из двух каталогов |

## Главное по Marina/Palm

```mermaid
xychart-beta
  title "Ясные снимки Landsat за сезон, Marina/Palm (L4+L5+L7+L8+L9)"
  x-axis [1990, 1994, 1998, 2000, 2002, 2004, 2006, 2009, 2012, 2014, 2016, 2018, 2020, 2022, 2024, 2026]
  y-axis "снимков с облачностью < 20 %" 0 --> 25
  bar [3, 8, 6, 10, 7, 2, 1, 5, 2, 16, 13, 15, 12, 19, 20, 14]
```

- **2003, 2005, 2007, 2008, 2010 — пусто.** Это ровно годы, когда строились Palm Jumeirah и Marina. Главная дыра данных проекта.
- **2004, 2006, 2011–2013** — 1–2 снимка, и только Landsat 7 с полосами.
- **С 2014** снимков много (Landsat 7 + 8, потом 9).
- **Sentinel-2:** planetary даёт данные с 2016, earthsearch — с 2018.
