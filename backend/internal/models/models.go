package models

import "time"

type User struct {
	ID        int64     `json:"id"`
	Name      string    `json:"name"`
	Email     string    `json:"email"`
	Bio       string    `json:"bio"`
	AvatarURL string    `json:"avatarUrl"`
	CreatedAt time.Time `json:"createdAt"`
}

type Journey struct {
	ID              int64      `json:"id"`
	UserID          int64      `json:"userId"`
	AuthorName      string     `json:"authorName"`
	Title           string     `json:"title"`
	Description     string     `json:"description"`
	Country         string     `json:"country"`
	City            string     `json:"city"`
	Latitude        *float64   `json:"latitude"`
	Longitude       *float64   `json:"longitude"`
	StartDate       *time.Time `json:"startDate"`
	EndDate         *time.Time `json:"endDate"`
	Cost            float64    `json:"cost"`
	Currency        string     `json:"currency"`
	Images          []string   `json:"images"`
	HeritageSites   []string   `json:"heritageSites"`
	PlacesToVisit   []string   `json:"placesToVisit"`
	TransportRating int        `json:"transportRating"`
	SafetyRating    int        `json:"safetyRating"`
	CrowdRating     int        `json:"crowdRating"`
	NatureRating    int        `json:"natureRating"`
	IsPublic        bool       `json:"isPublic"`
	CreatedAt       time.Time  `json:"createdAt"`
	UpdatedAt       time.Time  `json:"updatedAt"`
}

type RegisterRequest struct {
	Name     string `json:"name" binding:"required,min=2,max=120"`
	Email    string `json:"email" binding:"required,email,max=255"`
	Password string `json:"password" binding:"required,min=6,max=72"`
}

type LoginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

type AuthResponse struct {
	Token string `json:"token"`
	User  User   `json:"user"`
}

type JourneyInput struct {
	Title           string   `json:"title" binding:"required,min=3,max=180"`
	Description     string   `json:"description" binding:"max=5000"`
	Country         string   `json:"country" binding:"max=120"`
	City            string   `json:"city" binding:"max=120"`
	Latitude        *float64 `json:"latitude"`
	Longitude       *float64 `json:"longitude"`
	StartDate       string   `json:"startDate"`
	EndDate         string   `json:"endDate"`
	Cost            float64  `json:"cost"`
	Currency        string   `json:"currency" binding:"max=8"`
	Images          []string `json:"images"`
	HeritageSites   []string `json:"heritageSites"`
	PlacesToVisit   []string `json:"placesToVisit"`
	TransportRating int      `json:"transportRating"`
	SafetyRating    int      `json:"safetyRating"`
	CrowdRating     int      `json:"crowdRating"`
	NatureRating    int      `json:"natureRating"`
	IsPublic        bool     `json:"isPublic"`
}

type ErrorResponse struct {
	Error string `json:"error"`
}
