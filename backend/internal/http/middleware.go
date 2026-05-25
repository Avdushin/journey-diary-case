package http

import (
	"net/http"
	"strings"

	"github.com/Avdushin/journey-diary-case/internal/auth"
	"github.com/gin-gonic/gin"
)

const userIDKey = "userID"

func AuthMiddleware(jwtSecret string) gin.HandlerFunc {
	return func(c *gin.Context) {
		userID, ok := userIDFromHeader(c.GetHeader("Authorization"), jwtSecret)
		if !ok {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "authorization token is missing or invalid"})
			return
		}

		c.Set(userIDKey, userID)
		c.Next()
	}
}

func currentUserID(c *gin.Context) (int64, bool) {
	value, exists := c.Get(userIDKey)
	if !exists {
		return 0, false
	}
	userID, ok := value.(int64)
	return userID, ok
}

func userIDFromHeader(header string, jwtSecret string) (int64, bool) {
	parts := strings.Fields(header)
	if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") {
		return 0, false
	}
	userID, err := auth.ParseToken(parts[1], jwtSecret)
	if err != nil {
		return 0, false
	}
	return userID, true
}
