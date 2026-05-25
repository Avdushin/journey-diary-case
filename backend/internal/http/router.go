package http

import (
	"database/sql"
	"time"

	"github.com/Avdushin/journey-diary-case/internal/config"
	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func NewRouter(database *sql.DB, cfg config.Config) *gin.Engine {
	router := gin.Default()

	corsConfig := cors.Config{
		AllowOrigins:     cfg.CORSOrigins,
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Accept", "Authorization"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}
	if len(cfg.CORSOrigins) == 1 && cfg.CORSOrigins[0] == "*" {
		corsConfig.AllowAllOrigins = true
		corsConfig.AllowCredentials = false
	}
	router.Use(cors.New(corsConfig))

	h := NewHandler(database, cfg)

	router.GET("/health", h.Health)

	api := router.Group("/api")
	{
		api.POST("/auth/register", h.Register)
		api.POST("/auth/login", h.Login)
		api.GET("/journeys", h.ListPublicJourneys)
		api.GET("/journeys/:id", h.GetJourney)

		protected := api.Group("")
		protected.Use(AuthMiddleware(cfg.JWTSecret))
		{
			protected.GET("/me", h.Me)
			protected.GET("/me/journeys", h.ListMyJourneys)
			protected.POST("/journeys", h.CreateJourney)
			protected.PUT("/journeys/:id", h.UpdateJourney)
			protected.DELETE("/journeys/:id", h.DeleteJourney)
		}
	}

	return router
}
