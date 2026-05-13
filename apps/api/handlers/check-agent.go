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
	w.Header().Set("Poolection", "keep-alive")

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
		tempAgents[agentID] = ch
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
			return
		}
	}

	select {
	case response := <-ch:
		if agentID != "" {
			fmt.Fprintf(w, "event: logged_in\ndata: %s\n\n", response)
			flusher.Flush()
			delete(tempAgents, agentID)
		} else {
			fmt.Fprintf(w, "event: registered\ndata: %s\n\n", response)
			flusher.Flush()
			delete(tempAgents, tempID)
		}
	case <-time.After(60 * 60 * time.Second):
		fmt.Fprintf(w, "event: timeout\ndata: {}\n\n")
		if agentID != "" {
			delete(tempAgents, agentID)
		} else {
			delete(tempAgents, tempID)
		}
	}
}

func ConfirmAgent(w http.ResponseWriter, r *http.Request) {
	type Req struct {
		TempID  string `json:"temp_id"`
		AgentID string `json:"agent_id"`
	}

	var body Req

	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	if body.TempID == "" && body.AgentID == "" {
		http.Error(w, "TempID or AgentID is required", http.StatusBadRequest)
		return
	}

	agentID := body.AgentID
	id := body.TempID

	if agentID == "" {
		agentID = fmt.Sprintf("agent_%d", rand.Intn(1000000))
		id = agentID
	}

	secret := os.Getenv("AGENT_JWT_SECRET")
	if secret == "" {
		http.Error(w, "JWT secret not set", http.StatusInternalServerError)
		return
	}

	userID, ok := r.Context().Value(middleware.ContextKey("userID")).(string)
	if !ok || userID == "" {
		http.Error(w, "User ID not found in context", http.StatusUnauthorized)
		return
	}

	var existingAgentID string

	err := db.Pool.QueryRow(
		r.Context(),
		`SELECT name FROM agents WHERE name = $1 AND user_id = $2 LIMIT 1`,
		agentID,
		userID,
	).Scan(&existingAgentID)

	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		fmt.Println("Error checking existing agent:", err)
		http.Error(w, "Database error", http.StatusInternalServerError)
		return
	}

	if existingAgentID != "" {

		if body.AgentID != "" && body.AgentID != existingAgentID {
			fmt.Println(
				"Agent mismatch:",
				body.AgentID,
				"!=",
				existingAgentID,
			)

			http.Error(
				w,
				"Agent ID mismatch",
				http.StatusConflict,
			)

			return
		}

		agentID = existingAgentID
		id = existingAgentID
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

	refreshTokenObj := jwt.NewWithClaims(
		jwt.SigningMethodHS256,
		jwt.MapClaims{
			"agent_id": agentID,
			"exp":      time.Now().Add(7 * 24 * time.Hour).Unix(),
		},
	)

	refreshTokenString, err := refreshTokenObj.SignedString([]byte(secret))
	if err != nil {
		http.Error(w, "Failed to generate refresh token", http.StatusInternalServerError)
		return
	}

	if existingAgentID != "" {

		_, err = db.Pool.Exec(
			r.Context(),
			`
			UPDATE agents
			SET token_hash = $1,
			    refresh_token = $2,
			    expires_at = $3,
			    active = true,
			    revoked = false,
			    updated_at = NOW(),
			    last_seen_at = NOW(),
			    status = 'online'
			WHERE name = $4
			`,
			token,
			refreshTokenString,
			time.Unix(tokenExpires, 0),
			agentID,
		)

		if err != nil {
			fmt.Println("Error updating existing agent:", err)
			http.Error(w, "Failed to update agent", http.StatusInternalServerError)
			return
		}

	} else {

		_, err = db.Pool.Exec(
			r.Context(),
			`
			INSERT INTO agents (
				name,
				user_id,
				token_hash,
				expires_at,
				refresh_token,
				active,
				revoked,
				last_seen_at,
				status
			)
			VALUES (
				$1,
				$2,
				$3,
				$4,
				$5,
				true,
				false,
				NOW(),
				'online'
			)
			`,
			agentID,
			userID,
			token,
			time.Unix(tokenExpires, 0),
			refreshTokenString,
		)

		if err != nil {
			fmt.Println("Error inserting agent:", err)
			http.Error(w, "Failed to create agent", http.StatusInternalServerError)
			return
		}
	}

	msg := fmt.Sprintf(
		`{"agent_id":"%s","token":"%s"}`,
		agentID,
		token,
	)

	fmt.Println("Sending auth event to:", id)

	if ch, ok := tempAgents[id]; ok {

		select {
		case ch <- msg:
			fmt.Println("✅ Auth event delivered")
		default:
			fmt.Println("⚠️ SSE channel blocked")
		}

		delete(tempAgents, id)

	} else {

		fmt.Println("❌ No temp agent channel found for:", id)
	}

	w.Header().Set("Content-Type", "application/json")

	json.NewEncoder(w).Encode(map[string]string{
		"agent_id": agentID,
		"status":   "success",
		"message":  "Agent confirmed successfully",
	})
}

func checkAgentLogin(w http.ResponseWriter, r *http.Request, agentID string) (string, error) {
	fmt.Println("Checking agent login for:", agentID)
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
	err := db.Pool.QueryRow(r.Context(), `SELECT token_hash FROM agents WHERE name = $1 AND revoked = false AND active = true`, agentID).Scan(&existingAgentToken)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return "", errors.New("agent not found")
		}
		fmt.Println("Error querying agent token:", err)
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
			return nil, errors.New("unexpected signing method: " + token.Header["alg"].(string))
		}
		return []byte(secret), nil
	})

	var resp middleware.RefreshTokenResponse
	if err != nil || !pasedToken.Valid {
		resp, err = middleware.ValidateAgentRefreshToken(db.Pool, agentID)
		if err != nil {
			// If refresh token is invalid, then revoke the agent from db
			_, _ = db.Pool.Exec(r.Context(), `UPDATE agents SET revoked = true WHERE name = $1 and revoked = false`, agentID)

			fmt.Println("Failed to validate refresh token:", err)
			return "", err
		}

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(resp)
		return resp.AccessToken, nil
	}

	claims, ok := pasedToken.Claims.(jwt.MapClaims)
	if !ok || !pasedToken.Valid {
		return "", errors.New("invalid token")
	}
	agentIDFromToken, ok := claims["agent_id"].(string)
	if !ok || agentIDFromToken != agentID {
		return "", errors.New("agent ID mismatch")
	}

	fmt.Println("Agent ID from token:", agentIDFromToken)
	return existingAgentToken, nil
}
