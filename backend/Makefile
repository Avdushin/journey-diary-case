.PHONY: run build test fmt tidy

ifneq (,$(wildcard .env))
include .env
export
endif

run:
	go run ./cmd/api

build:
	mkdir -p bin
	go build -o bin/api ./cmd/api

test:
	go test ./...

fmt:
	gofmt -w .

tidy:
	go mod tidy
