package handlers

import (
	"encoding/json"
	"fmt"
	"math/rand"
	"net/http"
	"os"
	"strings"
	"time"

	"server/db"
	"server/middleware"

	"errors"

	"github.com/golang-jwt/jwt/v5"
	"github.com/jackc/pgx/v5"
)

type SSEEvent struct {
	Type   string `json:"type"`
	TempID string `json:"agent_temp_id"`
}

type LoginSuccessSSEEvent struct {
	Type  string `json:"type"`
	Token string `json:"token"`
}

type LoginRequiredSSEEvent struct {
	Type    string `json:"type"`
	AgentID string `json:"agent_id"`
}

var tempAgents = make(map[string]chan string)

func InitAgent(w http.ResponseWriter, r *http.Request) {
	flusher, _ := w.(http.Flusher)
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Connection", "keep-alive")

	println("StreamInit called")

	agentID := r.URL.Query().Get("agent_id")
	var tempID string
	ch := make(chan string)
	if agentID == "" {
		tempID = fmt.Sprintf("agent_%d", rand.Intn(100000))

		tempAgents[tempID] = ch

		event := SSEEvent{TempID: tempID}
		payload, _ := json.Marshal(event)
		fmt.Fprintf(w, "event: register_required\ndata: %s\n\n", payload)
		flusher.Flush()
	}
	if agentID != "" {
		token, err := checkAgentLogin(w, r, agentID)
		if err != nil {
			event := LoginRequiredSSEEvent{
				Type:    "login_required",
				AgentID: agentID,
			}
			payload, _ := json.Marshal(event)
			fmt.Fprintf(w, "event: login_required\ndata: %s\n\n", payload)
			flusher.Flush()
		}
		if token != "" {
			event := LoginSuccessSSEEvent{
				Type:  "logged_in",
				Token: token,
			}
			payload, _ := json.Marshal(event)
			fmt.Fprintf(w, "event: logged_in\ndata: %s\n\n", payload)
			flusher.Flush()
		}
		return
	}

	select {
	case response := <-ch:
		fmt.Fprintf(w, "event: registered\ndata: %s\n\n", response)
		flusher.Flush()
	case <-time.After(60 * 60 * time.Second):
		fmt.Fprintf(w, "event: timeout\ndata: {}\n\n")
		delete(tempAgents, tempID)
	}
}

func ConfirmAgent(w http.ResponseWriter, r *http.Request) {
	type Req struct {
		TempID string `json:"agent_id"`
	}

	var body Req
	json.NewDecoder(r.Body).Decode(&body)

	agentID := fmt.Sprintf("agent_%d", rand.Intn(1000000))

	secret := os.Getenv("AGENT_JWT_SECRET")
	if secret == "" {
		http.Error(w, "JWT secret not set", http.StatusInternalServerError)
		return
	}

	tokenExpires := time.Now().Add(24 * time.Hour).Unix()
	claims := jwt.MapClaims{
		"agent_id": agentID,
		"exp":      tokenExpires,
	}
	tokenObj := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	token, err := tokenObj.SignedString([]byte(secret))
	if err != nil {
		http.Error(w, "Failed to generate token", http.StatusInternalServerError)
		return
	}

	refreshToken := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"agent_id": agentID,
		"exp":      time.Now().Add(7 * 24 * time.Hour).Unix(),
	})

	refreshTokenString, err := refreshToken.SignedString([]byte(secret))
	if err != nil {
		http.Error(w, "Failed to generate refresh token", http.StatusInternalServerError)
		return
	}
	// get userID from conext
	userID, ok := r.Context().Value(middleware.ContextKey("userID")).(string)
	if !ok || userID == "" {
		http.Error(w, "User ID not found in context", http.StatusUnauthorized)
		return
	}

	var existingAgentID string

	err = db.Conn.QueryRow(r.Context(), `SELECT name FROM agents WHERE revoked = false and user_id = $1`, userID).Scan(&existingAgentID)
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		fmt.Println("Error checking existing agent:", err)
		http.Error(w, "Database error", http.StatusInternalServerError)
		return
	}

	if existingAgentID != "" {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		response := map[string]string{
			"agent_id": existingAgentID,
			"status":   "success",
			"message":  "Agent already exists",
		}
		json.NewEncoder(w).Encode(response)
		return
	}

	_, err = db.Conn.Exec(r.Context(), `
		INSERT INTO agents (name, user_id, token_hash, expires_at, refresh_token)
		VALUES ($1, $2, $3, $4, $5)
	`, agentID, userID, token, time.Unix(tokenExpires, 0), refreshTokenString)
	if err != nil {
		fmt.Println("Error inserting agent:", err)
		http.Error(w, "Database insert error", http.StatusInternalServerError)
		return
	}

	msg := fmt.Sprintf(`{"agent_id": "%s", "token": "%s"}`, agentID, token)
	if ch, ok := tempAgents[body.TempID]; ok {
		ch <- msg
		delete(tempAgents, body.TempID)
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	response := map[string]string{
		"agent_id": agentID,
		"status":   "success",
		"message":  "Agent confirmed successfully",
	}
	json.NewEncoder(w).Encode(response)
}

func checkAgentLogin(w http.ResponseWriter, r *http.Request, agentID string) (string, error) {
	secret := os.Getenv("AGENT_JWT_SECRET")
	if secret == "" {
		http.Error(w, "JWT secret not set", http.StatusInternalServerError)
		return "", errors.New("JWT secret not set")
	}
	token := r.Header.Get("Authorization")
	if token == "" {
		return "", errors.New("login required")
	}

	var existingAgentToken string
	err := db.Conn.QueryRow(r.Context(), `SELECT token_hash FROM agents WHERE name = $1 AND revoked = false`, agentID).Scan(&existingAgentToken)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return "", errors.New("agent not found")
		}
		http.Error(w, "Database error", http.StatusInternalServerError)
		return "", err
	}
	if existingAgentToken == "" {
		event := SSEEvent{
			Type:   "register_required",
			TempID: agentID,
		}

		payload, _ := json.Marshal(event)
		fmt.Fprintf(w, "event: register_required\ndata: %s\n\n", payload)
		return "", nil
	}

	token = strings.TrimPrefix(token, "Bearer ")
	pasedToken, err := jwt.Parse(token, func(token *jwt.Token) (interface{}, error) {
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method: %v", token.Header["alg"])
		}
		return []byte(secret), nil
	})

	var resp middleware.RefreshTokenResponse
	if err != nil || !pasedToken.Valid {
		resp, err = middleware.ValidateAgentRefreshToken(db.Conn, agentID)
		if err != nil {
			fmt.Println("Failed to validate refresh token:", err)
			http.Error(w, "Unauthorized", http.StatusUnauthorized)
			return "", err
		}

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(resp)
		return resp.AccessToken, nil
	}

	claims, ok := pasedToken.Claims.(jwt.MapClaims)
	if !ok || !pasedToken.Valid {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return "", errors.New("invalid token")
	}
	agentIDFromToken, ok := claims["agent_id"].(string)
	if !ok || agentIDFromToken != agentID {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return "", errors.New("agent ID mismatch")
	}

	fmt.Println("Agent ID from token:", agentIDFromToken)
	return existingAgentToken, nil
}
