package db

import (
	"database/sql"
	"fmt"
	"time"

	"github.com/Avdushin/journey-diary-case/internal/config"
	_ "github.com/lib/pq"
)

func Connect(cfg config.Config) (*sql.DB, error) {
	database, err := sql.Open("postgres", cfg.DSN())
	if err != nil {
		return nil, fmt.Errorf("open database: %w", err)
	}

	database.SetMaxOpenConns(25)
	database.SetMaxIdleConns(25)
	database.SetConnMaxLifetime(5 * time.Minute)

	var lastErr error
	for attempt := 1; attempt <= 10; attempt++ {
		if err := database.Ping(); err == nil {
			return database, nil
		} else {
			lastErr = err
			time.Sleep(time.Duration(attempt) * 500 * time.Millisecond)
		}
	}

	return nil, fmt.Errorf("ping database: %w", lastErr)
}

func Migrate(database *sql.DB) error {
	statements := []string{
		`CREATE TABLE IF NOT EXISTS users (
			id BIGSERIAL PRIMARY KEY,
			name VARCHAR(120) NOT NULL,
			email VARCHAR(255) NOT NULL UNIQUE,
			password_hash TEXT NOT NULL,
			bio TEXT NOT NULL DEFAULT '',
			avatar_url TEXT NOT NULL DEFAULT '',
			created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		);`,
		`CREATE TABLE IF NOT EXISTS journeys (
			id BIGSERIAL PRIMARY KEY,
			user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
			title VARCHAR(180) NOT NULL,
			description TEXT NOT NULL DEFAULT '',
			country VARCHAR(120) NOT NULL DEFAULT '',
			city VARCHAR(120) NOT NULL DEFAULT '',
			latitude NUMERIC(9,6),
			longitude NUMERIC(9,6),
			start_date DATE,
			end_date DATE,
			cost NUMERIC(12,2) NOT NULL DEFAULT 0,
			currency VARCHAR(8) NOT NULL DEFAULT 'RUB',
			images TEXT[] NOT NULL DEFAULT '{}',
			heritage_sites TEXT[] NOT NULL DEFAULT '{}',
			places_to_visit TEXT[] NOT NULL DEFAULT '{}',
			transport_rating SMALLINT NOT NULL DEFAULT 5 CHECK (transport_rating BETWEEN 1 AND 10),
			safety_rating SMALLINT NOT NULL DEFAULT 5 CHECK (safety_rating BETWEEN 1 AND 10),
			crowd_rating SMALLINT NOT NULL DEFAULT 5 CHECK (crowd_rating BETWEEN 1 AND 10),
			nature_rating SMALLINT NOT NULL DEFAULT 5 CHECK (nature_rating BETWEEN 1 AND 10),
			is_public BOOLEAN NOT NULL DEFAULT true,
			created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
			updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		);`,
		`CREATE INDEX IF NOT EXISTS idx_journeys_public_created_at ON journeys(is_public, created_at DESC);`,
		`CREATE INDEX IF NOT EXISTS idx_journeys_user_created_at ON journeys(user_id, created_at DESC);`,
	}

	for _, statement := range statements {
		if _, err := database.Exec(statement); err != nil {
			return err
		}
	}

	return nil
}
