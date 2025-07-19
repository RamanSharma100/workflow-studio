package handlers

import (
	"encoding/json"
	"fmt"
	"math/rand"
	"net/http"
	"os"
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

var tempAgents = make(map[string]chan string)

func InitAgent(w http.ResponseWriter, r *http.Request) {
	flusher, _ := w.(http.Flusher)
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Connection", "keep-alive")

	println("StreamInit called")

	tempID := fmt.Sprintf("agent_%d", rand.Intn(100000))
	ch := make(chan string)
	tempAgents[tempID] = ch

	event := SSEEvent{TempID: tempID}
	payload, _ := json.Marshal(event)
	fmt.Fprintf(w, "event: register_required\ndata: %s\n\n", payload)
	flusher.Flush()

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
