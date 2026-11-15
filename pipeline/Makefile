# Week-1 pipeline. Usage:  make all AREA=marina_palm
# Areas: marina_palm dubai_south dubai_hills palm_jebel_ali downtown
AREA ?= marina_palm
RUN  := uv run sandtocity

LANDSAT_YEARS ?= 1990,2000,2005,2010,2015,2026
S2_YEARS      ?= 2017,2021,2026
MSS_YEARS     ?= 1975,1980

.PHONY: help all areas coverage landsat s2 s1 mss reference train train-s2 built-year gif fetch-missing web-samples test lint

help:
	@grep -E '^[a-z-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN{FS=":.*?## "}{printf "  %-12s %s\n", $$1, $$2}'

all: areas coverage landsat s2 s1 reference train train-s2 built-year gif ## everything for $(AREA)

areas: ## write areas/*.geojson (test bboxes + emirate boundary)
	$(RUN) areas --emirate

coverage: ## scenes per winter season and sensor → docs/coverage-$(AREA).md
	$(RUN) coverage --area $(AREA)

landsat: ## Landsat composites 1990–2025 (30 m)
	$(RUN) landsat --area $(AREA) --years $(LANDSAT_YEARS)

s2: ## Sentinel-2 composites (10 m)
	$(RUN) s2 --area $(AREA) --years $(S2_YEARS)

s1: ## Sentinel-1 annual medians (10 m)
	$(RUN) s1 --area $(AREA) --years $(S2_YEARS)

mss: ## Landsat MSS intro frames 1970s (60 m)
	$(RUN) mss --area $(AREA) --years $(MSS_YEARS)

reference: ## WorldCover + WSF Evolution for the area
	$(RUN) reference --area $(AREA)

train: ## Landsat model: probabilities, previews, metrics
	$(RUN) train --area $(AREA) --sensor landsat

train-s2: ## Sentinel-2 + Sentinel-1 model
	$(RUN) train --area $(AREA) --sensor s2

built-year: ## built-year map from the Landsat series
	$(RUN) built-year --area $(AREA) --sensor landsat

gif: ## timelapse GIF of all composites
	$(RUN) gif --area $(AREA)

# Tiles added after week 1. Override: make fetch-missing NEW_TILES="saadiyat yas_island"
NEW_TILES ?= dubai_creek sobha_hartland jumeirah_world jvc saadiyat yas_island al_ain sharjah_aljada al_zorah rak_marjan \
             intl_city arabian_ranches masdar_city mina_al_arab

fetch-missing: ## only the missing winters of the new tiles; resumable, retries dropped connections
	scripts/fetch_missing.sh $(NEW_TILES)

web-samples: ## RGB frames + GIFs → apps/web/public/samples (for before/after UI)
	uv run python scripts/export_web_samples.py

test: ## unit + synthetic end-to-end tests (no network)
	uv run pytest -q

lint:
	uv run ruff check . && uv run ruff format --check .
