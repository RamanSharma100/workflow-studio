package middleware

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"strings"

	"github.com/golang-jwt/jwt/v5"
	"github.com/jackc/pgx/v5"
)

type ContextKey string

func ValidateUserToken(db *pgx.Conn, h http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		authHeader := r.Header.Get("Authorization")

		if authHeader == "" {
			http.Error(w, "Unauthorized", http.StatusUnauthorized)
			return
		}

		tokenString := strings.TrimPrefix(authHeader, "Bearer ")

		parsedToken, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
			if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
				http.Error(w, "Unauthorized", http.StatusUnauthorized)
				return nil, fmt.Errorf("unexpected signing method: %v", token.Header["alg"])
			}

			secret := os.Getenv("SUPABSE_JWT_SECRET")

			return []byte(secret), nil
		})

		if err != nil || !parsedToken.Valid {
			http.Error(w, "Unauthorized", http.StatusUnauthorized)
			return
		}

		claims, ok := parsedToken.Claims.(jwt.MapClaims)
		if !ok || claims["sub"] == nil {
			http.Error(w, "Unauthorized", http.StatusUnauthorized)
			return
		}

		userID, ok := claims["sub"].(string)
		if !ok {
			http.Error(w, "Unauthorized", http.StatusUnauthorized)

		}

		var agentID string
		err = db.QueryRow(r.Context(), `SELECT name FROM agents WHERE revoked = false and user_id = $1`, userID).Scan(&agentID)
		if err != nil {
			if err == pgx.ErrNoRows {
				http.Error(w, "Unauthorized", http.StatusUnauthorized)
				return
			}
			http.Error(w, "Database error", http.StatusInternalServerError)
			return
		}

		ctx := r.Context()
		ctx = context.WithValue(ctx, ContextKey("userID"), userID)
		ctx = context.WithValue(ctx, ContextKey("agentID"), agentID)
		r = r.WithContext(ctx)

		h.ServeHTTP(w, r)
	})
}

func ValidateAgentToken(db *pgx.Conn, h http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var agentID, token string

		if r.Method == http.MethodGet {
			agentID = r.URL.Query().Get("agent_id")
		} else {
			if err := r.ParseForm(); err != nil {
				http.Error(w, "Bad Request", http.StatusBadRequest)
				return
			}
			if strings.HasPrefix(r.Header.Get("Content-Type"), "application/json") {
				var body struct {
					AgentID string `json:"agent_id"`
				}
				if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
					http.Error(w, "Bad Request", http.StatusBadRequest)
					return
				}
				agentID = body.AgentID
			} else {
				agentID = r.Form.Get("agent_id")
			}
		}
		token = strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")

		fmt.Println("Agent ID from request:", agentID)
		fmt.Println("Token from request:", token)

		if agentID == "" || token == "" {
			fmt.Println("Missing agent_id or token")
			http.Error(w, "Unauthorized", http.StatusUnauthorized)
			return
		}

		jwtSecret := os.Getenv("AGENT_JWT_SECRET")

		if jwtSecret == "" {
			http.Error(w, "Internal Server Error", http.StatusInternalServerError)
			return
		}

		var existingAgentToken string
		err := db.QueryRow(
			context.Background(),
			"SELECT token_hash FROM agents WHERE name = $1 AND revoked = false",
			agentID,
		).Scan(&existingAgentToken)

		if err != nil {
			http.Error(w, "Database error", http.StatusUnauthorized)
			return
		}
		if existingAgentToken == "" {
			fmt.Println("Agent not found")
			http.Error(w, "Unauthorized", http.StatusUnauthorized)
			return
		}

		// Verify the token
		parsedToken, err := jwt.Parse(token, func(token *jwt.Token) (interface{}, error) {
			if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
				http.Error(w, "Unauthorized", http.StatusUnauthorized)
				return nil, fmt.Errorf("unexpected signing method: %v", token.Header["alg"])
			}
			return []byte(jwtSecret), nil
		})

		if err != nil || !parsedToken.Valid {
			fmt.Println("Invalid token:", err)
			http.Error(w, "Unauthorized", http.StatusUnauthorized)
			return
		}

		claims, ok := parsedToken.Claims.(jwt.MapClaims)

		if !ok || claims["agent_id"] == nil {
			fmt.Println("Invalid token claims")
			http.Error(w, "Unauthorized", http.StatusUnauthorized)
			return
		}
		ctx := r.Context()
		ctx = context.WithValue(ctx, ContextKey("agentID"), agentID)
		r = r.WithContext(ctx)

		h.ServeHTTP(w, r)
	})
}
