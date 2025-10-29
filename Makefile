PNPM=pnpm

install:
$(PNPM) install

web:
$(PNPM) --filter @fluxcast/web dev

web-build:
$(PNPM) --filter @fluxcast/web build

worker:
$(PNPM) --filter @fluxcast/etl-worker dev

.PHONY: install web web-build worker
