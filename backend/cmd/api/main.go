package main

import (
	"log"

	"github.com/Avdushin/journey-diary-case/internal/config"
	"github.com/Avdushin/journey-diary-case/internal/db"
	httpserver "github.com/Avdushin/journey-diary-case/internal/http"
)

func main() {
	cfg := config.Load()

	database, err := db.Connect(cfg)
	if err != nil {
		log.Fatalf("failed to connect to database: %v", err)
	}
	defer database.Close()

	if err := db.Migrate(database); err != nil {
		log.Fatalf("failed to apply migrations: %v", err)
	}

	router := httpserver.NewRouter(database, cfg)

	addr := ":" + cfg.AppPort
	log.Printf("journey diary api started on %s", addr)
	if err := router.Run(addr); err != nil {
		log.Fatalf("server stopped: %v", err)
	}
}
