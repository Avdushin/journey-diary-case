.PHONY: db-up db-down db-logs backend-run backend-build backend-test frontend-install frontend-dev clean

db-up:
	docker compose up -d

db-down:
	docker compose down

db-logs:
	docker compose logs -f postgres

backend-run:
	cd backend && $(MAKE) run

backend-build:
	cd backend && $(MAKE) build

backend-test:
	cd backend && $(MAKE) test

frontend-install:
	cd frontend && pnpm install

frontend-dev:
	cd frontend && pnpm dev

clean:
	rm -rf backend/bin frontend/dist
