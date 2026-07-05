package middleware

import (
	"context"
	"errors"
	"fmt"
	"log"
	"net/http"
	"os"
	"strings"
	"time"

	"server/config"
	"server/helpers/parsers"

	"github.com/golang-jwt/jwt/v5"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type ContextKey string

type RefreshTokenResponse struct {
	RefreshToken string `json:"refresh_token"`
	AccessToken  string `json:"access_token"`
}

const (
	UserIDKey     ContextKey = "userID"
	RunnerIDKey   ContextKey = "runnerName"
	RunnerUUIDKey ContextKey = "runnerUUID"
)

func ValidateAgentRefreshToken(db *pgxpool.Pool, agentID string) (RefreshTokenResponse, error) {

	var refreshToken string
	err := db.QueryRow(context.Background(), `
		SELECT refresh_token FROM runners WHERE name = $1 AND revoked = false
	`, agentID).Scan(&refreshToken)

	if err != nil {
		if err == pgx.ErrNoRows {
			return RefreshTokenResponse{}, errors.New("agent not found")
		}
		return RefreshTokenResponse{}, errors.New("database error: " + err.Error())
	}

	parsedToken, err := jwt.Parse(refreshToken, func(token *jwt.Token) (interface{}, error) {
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, errors.New("unexpected signing method: " + token.Header["alg"].(string))
		}
		return []byte(config.RunnerJWTSecret), nil
	})

	if err != nil || !parsedToken.Valid {
		return RefreshTokenResponse{}, errors.New("invalid refresh token")
	}

	claims, ok := parsedToken.Claims.(jwt.MapClaims)
	if !ok || claims["agent_id"] == nil {
		return RefreshTokenResponse{}, errors.New("invalid token claims")
	}

	if claims["agent_id"] != agentID {
		return RefreshTokenResponse{}, errors.New("agent ID mismatch")
	}

	exp := int64(claims["exp"].(float64))
	if time.Now().Unix() > exp {
		return RefreshTokenResponse{}, errors.New("refresh expired")
	}

	var userID string
	err = db.QueryRow(context.Background(), `
		SELECT user_id FROM runners WHERE name = $1 AND revoked = false
	`, agentID).Scan(&userID)

	if err != nil {
		return RefreshTokenResponse{}, errors.New("database error: " + err.Error())
	}

	_, err = db.Exec(context.Background(), `
		UPDATE runners SET revoked = true, refresh_token = NULL, active = false
		WHERE name = $1 AND revoked = false AND user_id = $2
	`, agentID, userID)

	if err != nil {
		return RefreshTokenResponse{}, errors.New("failed to revoke old token: " + err.Error())
	}

	tokenExpires := int64(24 * 60 * 60)
	claims = jwt.MapClaims{
		"agent_id": agentID,
		"exp":      tokenExpires,
	}
	tokenObj := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	token, err := tokenObj.SignedString([]byte(os.Getenv("RUNNER_JWT_SECRET")))
	if err != nil {
		return RefreshTokenResponse{}, errors.New("failed to generate token: " + err.Error())
	}

	refreshTokenObj := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"agent_id": agentID,
		"exp":      tokenExpires + 30*24*60*60, // 7 days
	})
	newRefreshToken, err := refreshTokenObj.SignedString([]byte(os.Getenv("RUNNER_JWT_SECRET")))
	if err != nil {
		return RefreshTokenResponse{}, errors.New("failed to generate refresh token: " + err.Error())
	}

	_, err = db.Exec(context.Background(), `
		INSERT INTO runners (name, user_id, token_hash, expires_at, refresh_token)
		VALUES ($1, $2, $3, $4, $5)
	`, agentID, userID, token, tokenExpires, newRefreshToken)

	if err != nil {
		return RefreshTokenResponse{}, errors.New("failed to insert new runner: " + err.Error())
	}

	return RefreshTokenResponse{
		RefreshToken: newRefreshToken,
		AccessToken:  token,
	}, nil

}

func ValidateUserToken(db *pgxpool.Pool) func(http.Handler) http.Handler {
	return func(h http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			// Skip auth check for OPTIONS (CORS preflight) requests
			if r.Method == "OPTIONS" {
				h.ServeHTTP(w, r)
				return
			}

			authHeader := r.Header.Get("Authorization")

			if authHeader == "" {
				log.Println("Authorization header missing")
				http.Error(w, "Unauthorized", http.StatusUnauthorized)
				return
			}

			tokenString := strings.TrimPrefix(authHeader, "Bearer ")

			userID, err := parsers.ParseUserJWT(tokenString)
			if err != nil {
				log.Printf("JWT parse error: %v", err)

				http.Error(w, "unauthorized", http.StatusUnauthorized)
				return
			}

			var onlineRunner string
			var onlineRunnerUUID string

			err = db.QueryRow(r.Context(), `
				SELECT name, id FROM runners 
				WHERE user_id=$1 AND revoked=false AND status='online'
				LIMIT 1
			`, userID).Scan(&onlineRunner, &onlineRunnerUUID)

			if err != nil {
				log.Printf("Database error: %v", err)
				http.Error(w, "server error", http.StatusInternalServerError)
				return
			}

			if onlineRunner == "" {
				log.Printf("No online runner found for user: %s", userID)
				http.Error(w, "No online runner found", http.StatusUnauthorized)
				return
			}

			ctx := r.Context()
			ctx = context.WithValue(ctx, ContextKey(UserIDKey), userID)
			ctx = context.WithValue(ctx, ContextKey(RunnerIDKey), onlineRunner)
			ctx = context.WithValue(ctx, ContextKey(RunnerUUIDKey), onlineRunnerUUID)
			r = r.WithContext(ctx)

			h.ServeHTTP(w, r)
		})
	}
}

func ValidateRunnerToken(db *pgxpool.Pool) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {

			// Skip preflight
			if r.Method == http.MethodOptions {
				next.ServeHTTP(w, r)
				return
			}

			if err := config.LoadSecrets(); err != nil {
				http.Error(w, "server error", http.StatusInternalServerError)
				return
			}

			auth := r.Header.Get("Authorization")
			if !strings.HasPrefix(auth, "Bearer ") {
				fmt.Println("❌ Authorization header missing or invalid")
				http.Error(w, "unauthorized", http.StatusUnauthorized)
				return
			}

			tokenString := strings.TrimPrefix(auth, "Bearer ")

			runnerID, err := parsers.ParseAgentJWT(tokenString, config.RunnerJWTSecret)
			if err != nil {
				fmt.Println("❌ JWT parse error:", err)
				http.Error(w, "unauthorized", http.StatusUnauthorized)
				return
			}

			var exists string
			if db != nil {
				err := db.QueryRow(r.Context(),
					`SELECT id FROM runners 
						WHERE name=$1 AND revoked=false
					`,
					runnerID,
				).Scan(&exists)

				if err != nil {
					fmt.Println("❌ Database error:", err)
					http.Error(w, "database error", http.StatusInternalServerError)
					return
				}

				if exists == "" {
					fmt.Println("❌ Runner not found or revoked:", runnerID)
					http.Error(w, "unauthorized", http.StatusUnauthorized)
					return
				}
			}

			ctx := r.Context()
			ctx = context.WithValue(ctx, ContextKey(RunnerIDKey), runnerID)
			ctx = context.WithValue(ctx, ContextKey(RunnerUUIDKey), exists)
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}
