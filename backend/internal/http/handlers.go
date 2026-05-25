package http

import (
	"database/sql"
	"errors"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/Avdushin/journey-diary-case/internal/auth"
	"github.com/Avdushin/journey-diary-case/internal/config"
	"github.com/Avdushin/journey-diary-case/internal/models"
	"github.com/gin-gonic/gin"
	"github.com/lib/pq"
)

type Handler struct {
	db  *sql.DB
	cfg config.Config
}

func NewHandler(database *sql.DB, cfg config.Config) *Handler {
	return &Handler{db: database, cfg: cfg}
}

func (h *Handler) Health(c *gin.Context) {
	if err := h.db.PingContext(c.Request.Context()); err != nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{"status": "error", "database": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "ok"})
}

func (h *Handler) Register(c *gin.Context) {
	var req models.RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		badRequest(c, err)
		return
	}

	hash, err := auth.HashPassword(req.Password)
	if err != nil {
		serverError(c, err)
		return
	}

	var user models.User
	err = h.db.QueryRowContext(
		c.Request.Context(),
		`INSERT INTO users (name, email, password_hash)
		 VALUES ($1, LOWER($2), $3)
		 RETURNING id, name, email, bio, avatar_url, created_at`,
		strings.TrimSpace(req.Name), strings.TrimSpace(req.Email), hash,
	).Scan(&user.ID, &user.Name, &user.Email, &user.Bio, &user.AvatarURL, &user.CreatedAt)
	if err != nil {
		var pqErr *pq.Error
		if errors.As(err, &pqErr) && pqErr.Code == "23505" {
			c.JSON(http.StatusConflict, gin.H{"error": "user with this email already exists"})
			return
		}
		serverError(c, err)
		return
	}

	token, err := auth.GenerateToken(user.ID, h.cfg.JWTSecret)
	if err != nil {
		serverError(c, err)
		return
	}

	c.JSON(http.StatusCreated, models.AuthResponse{Token: token, User: user})
}

func (h *Handler) Login(c *gin.Context) {
	var req models.LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		badRequest(c, err)
		return
	}

	var user models.User
	var passwordHash string
	err := h.db.QueryRowContext(
		c.Request.Context(),
		`SELECT id, name, email, password_hash, bio, avatar_url, created_at
		 FROM users
		 WHERE email = LOWER($1)`,
		strings.TrimSpace(req.Email),
	).Scan(&user.ID, &user.Name, &user.Email, &passwordHash, &user.Bio, &user.AvatarURL, &user.CreatedAt)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid email or password"})
			return
		}
		serverError(c, err)
		return
	}

	if !auth.CheckPassword(passwordHash, req.Password) {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid email or password"})
		return
	}

	token, err := auth.GenerateToken(user.ID, h.cfg.JWTSecret)
	if err != nil {
		serverError(c, err)
		return
	}

	c.JSON(http.StatusOK, models.AuthResponse{Token: token, User: user})
}

func (h *Handler) Me(c *gin.Context) {
	userID, _ := currentUserID(c)
	user, err := h.getUser(c, userID)
	if err != nil {
		serverError(c, err)
		return
	}
	c.JSON(http.StatusOK, user)
}

func (h *Handler) CreateJourney(c *gin.Context) {
	userID, _ := currentUserID(c)
	var input models.JourneyInput
	if err := c.ShouldBindJSON(&input); err != nil {
		badRequest(c, err)
		return
	}
	if err := normalizeJourneyInput(&input); err != nil {
		badRequest(c, err)
		return
	}

	startDate, endDate, err := parseDates(input.StartDate, input.EndDate)
	if err != nil {
		badRequest(c, err)
		return
	}

	var id int64
	err = h.db.QueryRowContext(
		c.Request.Context(),
		`INSERT INTO journeys (
			user_id, title, description, country, city, latitude, longitude,
			start_date, end_date, cost, currency, images, heritage_sites, places_to_visit,
			transport_rating, safety_rating, crowd_rating, nature_rating, is_public
		 ) VALUES (
			$1, $2, $3, $4, $5, $6, $7,
			$8, $9, $10, $11, $12, $13, $14,
			$15, $16, $17, $18, $19
		 ) RETURNING id`,
		userID,
		input.Title,
		input.Description,
		input.Country,
		input.City,
		nullFloat(input.Latitude),
		nullFloat(input.Longitude),
		nullTime(startDate),
		nullTime(endDate),
		input.Cost,
		input.Currency,
		pq.Array(input.Images),
		pq.Array(input.HeritageSites),
		pq.Array(input.PlacesToVisit),
		input.TransportRating,
		input.SafetyRating,
		input.CrowdRating,
		input.NatureRating,
		input.IsPublic,
	).Scan(&id)
	if err != nil {
		serverError(c, err)
		return
	}

	journey, err := h.getJourneyByID(c, id)
	if err != nil {
		serverError(c, err)
		return
	}
	c.JSON(http.StatusCreated, journey)
}

func (h *Handler) ListPublicJourneys(c *gin.Context) {
	limit := parseLimit(c.Query("limit"), 30)
	q := strings.TrimSpace(c.Query("q"))

	base := selectJourneySQL() + ` WHERE j.is_public = true`
	args := []any{}
	if q != "" {
		args = append(args, "%"+q+"%")
		base += fmt.Sprintf(` AND (j.title ILIKE $%d OR j.description ILIKE $%d OR j.country ILIKE $%d OR j.city ILIKE $%d)`, len(args), len(args), len(args), len(args))
	}
	args = append(args, limit)
	base += fmt.Sprintf(` ORDER BY j.created_at DESC LIMIT $%d`, len(args))

	journeys, err := h.queryJourneys(c, base, args...)
	if err != nil {
		serverError(c, err)
		return
	}
	c.JSON(http.StatusOK, journeys)
}

func (h *Handler) ListMyJourneys(c *gin.Context) {
	userID, _ := currentUserID(c)
	limit := parseLimit(c.Query("limit"), 50)

	query := selectJourneySQL() + ` WHERE j.user_id = $1 ORDER BY j.created_at DESC LIMIT $2`
	journeys, err := h.queryJourneys(c, query, userID, limit)
	if err != nil {
		serverError(c, err)
		return
	}
	c.JSON(http.StatusOK, journeys)
}

func (h *Handler) GetJourney(c *gin.Context) {
	id, ok := parseIDParam(c, "id")
	if !ok {
		return
	}

	journey, err := h.getJourneyByID(c, id)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			notFound(c, "journey not found")
			return
		}
		serverError(c, err)
		return
	}

	viewerID, authorized := userIDFromHeader(c.GetHeader("Authorization"), h.cfg.JWTSecret)
	if !journey.IsPublic && (!authorized || journey.UserID != viewerID) {
		c.JSON(http.StatusForbidden, gin.H{"error": "this journey is private"})
		return
	}

	c.JSON(http.StatusOK, journey)
}

func (h *Handler) UpdateJourney(c *gin.Context) {
	userID, _ := currentUserID(c)
	id, ok := parseIDParam(c, "id")
	if !ok {
		return
	}

	if ok := h.ensureJourneyOwner(c, id, userID); !ok {
		return
	}

	var input models.JourneyInput
	if err := c.ShouldBindJSON(&input); err != nil {
		badRequest(c, err)
		return
	}
	if err := normalizeJourneyInput(&input); err != nil {
		badRequest(c, err)
		return
	}

	startDate, endDate, err := parseDates(input.StartDate, input.EndDate)
	if err != nil {
		badRequest(c, err)
		return
	}

	_, err = h.db.ExecContext(
		c.Request.Context(),
		`UPDATE journeys SET
			title = $1,
			description = $2,
			country = $3,
			city = $4,
			latitude = $5,
			longitude = $6,
			start_date = $7,
			end_date = $8,
			cost = $9,
			currency = $10,
			images = $11,
			heritage_sites = $12,
			places_to_visit = $13,
			transport_rating = $14,
			safety_rating = $15,
			crowd_rating = $16,
			nature_rating = $17,
			is_public = $18,
			updated_at = NOW()
		 WHERE id = $19`,
		input.Title,
		input.Description,
		input.Country,
		input.City,
		nullFloat(input.Latitude),
		nullFloat(input.Longitude),
		nullTime(startDate),
		nullTime(endDate),
		input.Cost,
		input.Currency,
		pq.Array(input.Images),
		pq.Array(input.HeritageSites),
		pq.Array(input.PlacesToVisit),
		input.TransportRating,
		input.SafetyRating,
		input.CrowdRating,
		input.NatureRating,
		input.IsPublic,
		id,
	)
	if err != nil {
		serverError(c, err)
		return
	}

	journey, err := h.getJourneyByID(c, id)
	if err != nil {
		serverError(c, err)
		return
	}
	c.JSON(http.StatusOK, journey)
}

func (h *Handler) DeleteJourney(c *gin.Context) {
	userID, _ := currentUserID(c)
	id, ok := parseIDParam(c, "id")
	if !ok {
		return
	}

	if ok := h.ensureJourneyOwner(c, id, userID); !ok {
		return
	}

	_, err := h.db.ExecContext(c.Request.Context(), `DELETE FROM journeys WHERE id = $1`, id)
	if err != nil {
		serverError(c, err)
		return
	}
	c.Status(http.StatusNoContent)
}

func (h *Handler) getUser(c *gin.Context, userID int64) (models.User, error) {
	var user models.User
	err := h.db.QueryRowContext(
		c.Request.Context(),
		`SELECT id, name, email, bio, avatar_url, created_at FROM users WHERE id = $1`,
		userID,
	).Scan(&user.ID, &user.Name, &user.Email, &user.Bio, &user.AvatarURL, &user.CreatedAt)
	return user, err
}

func (h *Handler) ensureJourneyOwner(c *gin.Context, journeyID int64, userID int64) bool {
	var ownerID int64
	err := h.db.QueryRowContext(c.Request.Context(), `SELECT user_id FROM journeys WHERE id = $1`, journeyID).Scan(&ownerID)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			notFound(c, "journey not found")
			return false
		}
		serverError(c, err)
		return false
	}
	if ownerID != userID {
		c.JSON(http.StatusForbidden, gin.H{"error": "you can edit only your own journeys"})
		return false
	}
	return true
}

func (h *Handler) getJourneyByID(c *gin.Context, id int64) (models.Journey, error) {
	query := selectJourneySQL() + ` WHERE j.id = $1`
	row := h.db.QueryRowContext(c.Request.Context(), query, id)
	return scanJourney(row)
}

func (h *Handler) queryJourneys(c *gin.Context, query string, args ...any) ([]models.Journey, error) {
	rows, err := h.db.QueryContext(c.Request.Context(), query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	journeys := make([]models.Journey, 0)
	for rows.Next() {
		journey, err := scanJourney(rows)
		if err != nil {
			return nil, err
		}
		journeys = append(journeys, journey)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return journeys, nil
}

type scanner interface {
	Scan(dest ...any) error
}

func scanJourney(row scanner) (models.Journey, error) {
	var journey models.Journey
	var latitude sql.NullFloat64
	var longitude sql.NullFloat64
	var startDate sql.NullTime
	var endDate sql.NullTime
	var images pq.StringArray
	var heritageSites pq.StringArray
	var placesToVisit pq.StringArray

	err := row.Scan(
		&journey.ID,
		&journey.UserID,
		&journey.AuthorName,
		&journey.Title,
		&journey.Description,
		&journey.Country,
		&journey.City,
		&latitude,
		&longitude,
		&startDate,
		&endDate,
		&journey.Cost,
		&journey.Currency,
		&images,
		&heritageSites,
		&placesToVisit,
		&journey.TransportRating,
		&journey.SafetyRating,
		&journey.CrowdRating,
		&journey.NatureRating,
		&journey.IsPublic,
		&journey.CreatedAt,
		&journey.UpdatedAt,
	)
	if err != nil {
		return journey, err
	}

	if latitude.Valid {
		journey.Latitude = &latitude.Float64
	}
	if longitude.Valid {
		journey.Longitude = &longitude.Float64
	}
	if startDate.Valid {
		journey.StartDate = &startDate.Time
	}
	if endDate.Valid {
		journey.EndDate = &endDate.Time
	}
	journey.Images = []string(images)
	journey.HeritageSites = []string(heritageSites)
	journey.PlacesToVisit = []string(placesToVisit)

	return journey, nil
}

func selectJourneySQL() string {
	return `SELECT
		j.id,
		j.user_id,
		u.name AS author_name,
		j.title,
		j.description,
		j.country,
		j.city,
		j.latitude,
		j.longitude,
		j.start_date,
		j.end_date,
		j.cost,
		j.currency,
		j.images,
		j.heritage_sites,
		j.places_to_visit,
		j.transport_rating,
		j.safety_rating,
		j.crowd_rating,
		j.nature_rating,
		j.is_public,
		j.created_at,
		j.updated_at
	FROM journeys j
	JOIN users u ON u.id = j.user_id`
}

func normalizeJourneyInput(input *models.JourneyInput) error {
	input.Title = strings.TrimSpace(input.Title)
	input.Description = strings.TrimSpace(input.Description)
	input.Country = strings.TrimSpace(input.Country)
	input.City = strings.TrimSpace(input.City)
	input.Currency = strings.ToUpper(strings.TrimSpace(input.Currency))
	if input.Currency == "" {
		input.Currency = "RUB"
	}
	if input.Cost < 0 {
		return fmt.Errorf("cost cannot be negative")
	}
	if input.Latitude != nil && (*input.Latitude < -90 || *input.Latitude > 90) {
		return fmt.Errorf("latitude must be between -90 and 90")
	}
	if input.Longitude != nil && (*input.Longitude < -180 || *input.Longitude > 180) {
		return fmt.Errorf("longitude must be between -180 and 180")
	}

	input.Images = trimStringSlice(input.Images, 10)
	input.HeritageSites = trimStringSlice(input.HeritageSites, 20)
	input.PlacesToVisit = trimStringSlice(input.PlacesToVisit, 20)

	input.TransportRating = normalizeRating(input.TransportRating)
	input.SafetyRating = normalizeRating(input.SafetyRating)
	input.CrowdRating = normalizeRating(input.CrowdRating)
	input.NatureRating = normalizeRating(input.NatureRating)
	return nil
}

func trimStringSlice(values []string, max int) []string {
	result := make([]string, 0, len(values))
	seen := map[string]struct{}{}
	for _, value := range values {
		item := strings.TrimSpace(value)
		if item == "" {
			continue
		}
		if _, exists := seen[item]; exists {
			continue
		}
		seen[item] = struct{}{}
		result = append(result, item)
		if len(result) >= max {
			break
		}
	}
	return result
}

func normalizeRating(value int) int {
	if value < 1 {
		return 5
	}
	if value > 10 {
		return 10
	}
	return value
}

func parseDates(start string, end string) (*time.Time, *time.Time, error) {
	var startDate *time.Time
	var endDate *time.Time

	if strings.TrimSpace(start) != "" {
		parsed, err := time.Parse("2006-01-02", strings.TrimSpace(start))
		if err != nil {
			return nil, nil, fmt.Errorf("startDate must have YYYY-MM-DD format")
		}
		startDate = &parsed
	}
	if strings.TrimSpace(end) != "" {
		parsed, err := time.Parse("2006-01-02", strings.TrimSpace(end))
		if err != nil {
			return nil, nil, fmt.Errorf("endDate must have YYYY-MM-DD format")
		}
		endDate = &parsed
	}
	if startDate != nil && endDate != nil && endDate.Before(*startDate) {
		return nil, nil, fmt.Errorf("endDate cannot be earlier than startDate")
	}
	return startDate, endDate, nil
}

func nullFloat(value *float64) any {
	if value == nil {
		return nil
	}
	return *value
}

func nullTime(value *time.Time) any {
	if value == nil {
		return nil
	}
	return *value
}

func parseLimit(value string, fallback int) int {
	limit, err := strconv.Atoi(value)
	if err != nil || limit <= 0 {
		return fallback
	}
	if limit > 100 {
		return 100
	}
	return limit
}

func parseIDParam(c *gin.Context, name string) (int64, bool) {
	id, err := strconv.ParseInt(c.Param(name), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid id"})
		return 0, false
	}
	return id, true
}

func badRequest(c *gin.Context, err error) {
	c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
}

func notFound(c *gin.Context, message string) {
	c.JSON(http.StatusNotFound, gin.H{"error": message})
}

func serverError(c *gin.Context, err error) {
	c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
}
