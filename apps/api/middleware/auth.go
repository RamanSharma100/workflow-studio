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

type RefreshTokenResponse struct {
	RefreshToken string `json:"refresh_token"`
	AccessToken  string `json:"access_token"`
}

func ValidateAgentRefreshToken(db *pgx.Conn, agentID string) (RefreshTokenResponse, error) {

	var refreshToken string
	err := db.QueryRow(context.Background(), `
		SELECT refresh_token FROM agents WHERE name = $1 AND revoked = false
	`, agentID).Scan(&refreshToken)

	if err != nil {
		if err == pgx.ErrNoRows {
			return RefreshTokenResponse{}, fmt.Errorf("agent not found")
		}
		return RefreshTokenResponse{}, fmt.Errorf("database error: %v", err)
	}

	parsedToken, err := jwt.Parse(refreshToken, func(token *jwt.Token) (interface{}, error) {
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method: %v", token.Header["alg"])
		}
		secret := os.Getenv("AGENT_JWT_SECRET")
		return []byte(secret), nil
	})

	if err != nil || !parsedToken.Valid {
		return RefreshTokenResponse{}, fmt.Errorf("invalid refresh token")
	}

	claims, ok := parsedToken.Claims.(jwt.MapClaims)
	if !ok || claims["agent_id"] == nil {
		return RefreshTokenResponse{}, fmt.Errorf("invalid token claims")
	}

	if claims["agent_id"] != agentID {
		return RefreshTokenResponse{}, fmt.Errorf("agent ID mismatch")
	}

	exp, ok := claims["exp"].(float64)
	if !ok || int64(exp) < 0 {
		return RefreshTokenResponse{}, fmt.Errorf("refresh token expired")
	}

	var userID string
	err = db.QueryRow(context.Background(), `
		SELECT user_id FROM agents WHERE name = $1 AND revoked = false
	`, agentID).Scan(&userID)

	if err != nil {
		return RefreshTokenResponse{}, fmt.Errorf("database error: %v", err)
	}

	_, err = db.Exec(context.Background(), `
		UPDATE agents SET revoked = true, refresh_token = NULL, active = false
		WHERE name = $1 AND revoked = false AND user_id = $2
	`, agentID, userID)

	if err != nil {
		return RefreshTokenResponse{}, fmt.Errorf("failed to revoke old token: %v", err)
	}

	tokenExpires := int64(24 * 60 * 60)
	claims = jwt.MapClaims{
		"agent_id": agentID,
		"exp":      tokenExpires,
	}
	tokenObj := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	token, err := tokenObj.SignedString([]byte(os.Getenv("AGENT_JWT_SECRET")))
	if err != nil {
		return RefreshTokenResponse{}, fmt.Errorf("failed to generate token: %v", err)
	}

	refreshTokenObj := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"agent_id": agentID,
		"exp":      tokenExpires + 30*24*60*60, // 7 days
	})
	newRefreshToken, err := refreshTokenObj.SignedString([]byte(os.Getenv("AGENT_JWT_SECRET")))
	if err != nil {
		return RefreshTokenResponse{}, fmt.Errorf("failed to generate refresh token: %v", err)
	}

	_, err = db.Exec(context.Background(), `
		INSERT INTO agents (name, user_id, token_hash, expires_at, refresh_token)
		VALUES ($1, $2, $3, $4, $5)
	`, agentID, userID, token, tokenExpires, newRefreshToken)

	if err != nil {
		return RefreshTokenResponse{}, fmt.Errorf("failed to insert new agent: %v", err)
	}

	return RefreshTokenResponse{
		RefreshToken: newRefreshToken,
		AccessToken:  token,
	}, nil

}

func ValidateUserToken(db *pgx.Conn, h http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		authHeader := r.Header.Get("Authorization")

		if authHeader == "" {
			fmt.Println("Authorization header missing")
			http.Error(w, "Unauthorized", http.StatusUnauthorized)
			return
		}

		tokenString := strings.TrimPrefix(authHeader, "Bearer ")

		parsedToken, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
			if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
				fmt.Println("Unexpected signing method:", token.Header["alg"])
				http.Error(w, "Unauthorized", http.StatusUnauthorized)
				return nil, fmt.Errorf("unexpected signing method: %v", token.Header["alg"])
			}

			secret := os.Getenv("SUPABSE_JWT_SECRET")

			return []byte(secret), nil
		})

		if err != nil || !parsedToken.Valid {
			fmt.Println("Invalid token:", err)
			http.Error(w, "Unauthorized", http.StatusUnauthorized)
			return
		}

		claims, ok := parsedToken.Claims.(jwt.MapClaims)
		if !ok || claims["sub"] == nil {
			fmt.Println("Invalid token claims")
			http.Error(w, "Unauthorized", http.StatusUnauthorized)
			return
		}

		userID, ok := claims["sub"].(string)
		if !ok {
			fmt.Println("Invalid user ID in token claims")
			http.Error(w, "Unauthorized", http.StatusUnauthorized)

		}

		var agentID string
		// check the hitted route is not /agent/init
		if r.URL.Path != "/api/agent/confirm" {

			err = db.QueryRow(r.Context(), `SELECT name FROM agents WHERE revoked = false and user_id = $1`, userID).Scan(&agentID)
			if err != nil {
				if err == pgx.ErrNoRows {
					fmt.Println("No agent found for user ID:", userID)
					http.Error(w, "Unauthorized", http.StatusUnauthorized)
					return
				}
				fmt.Println("Database error ", err)
				http.Error(w, "Database error", http.StatusInternalServerError)
				return
			}
		}

		ctx := r.Context()
		ctx = context.WithValue(ctx, ContextKey("userID"), userID)
		if agentID != "" {
			ctx = context.WithValue(ctx, ContextKey("agentID"), agentID)
		}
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

		var resp RefreshTokenResponse

		if err != nil || !parsedToken.Valid {
			// Handle refresh token if access token is invalid
			resp, err = ValidateAgentRefreshToken(db, agentID)
			if err != nil {
				fmt.Println("Failed to validate refresh token:", err)
				http.Error(w, "Unauthorized", http.StatusUnauthorized)
				return
			}

			w.Header().Set("Content-Type", "application/json")
			json.NewEncoder(w).Encode(resp)
			return
		}

		claims, ok := parsedToken.Claims.(jwt.MapClaims)
		if !ok || claims["agent_id"] == nil {
			http.Error(w, "Unauthorized", http.StatusUnauthorized)
			return
		}
		if claims["agent_id"] != agentID {
			http.Error(w, "Unauthorized", http.StatusUnauthorized)
			return
		}
		ctx := r.Context()
		ctx = context.WithValue(ctx, ContextKey("agentID"), agentID)
		if resp.RefreshToken != "" {
			ctx = context.WithValue(ctx, ContextKey("refreshToken"), resp.RefreshToken)
			ctx = context.WithValue(ctx, ContextKey("accessToken"), resp.AccessToken)
			ctx = context.WithValue(ctx, ContextKey("isResponseServed"), false)
		}
		r = r.WithContext(ctx)

		h.ServeHTTP(w, r)
	})
}
