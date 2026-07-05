package runners

import (
	"encoding/json"
	"errors"
	"fmt"
	"math/rand"
	"net/http"
	"os"
	"server/db"
	"server/internal/agents"
	"server/middleware"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

type Handler struct {
	service      *Service
	agentService *agents.Service
}

func NewHandler(service *Service, agentService *agents.Service) *Handler {
	return &Handler{
		service:      service,
		agentService: agentService,
	}
}

func (h *Handler) Stream(w http.ResponseWriter, r *http.Request) {
	runnerId := r.URL.Query().Get("runner_id")

	if runnerId == "" {
		http.Error(w, "runner_id is required", http.StatusBadRequest)
		return
	}

	fmt.Println("Runner connected:", runnerId)

	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	w.Header().Set("Connection", "keep-alive")

	flusher, ok := w.(http.Flusher)

	if !ok {
		http.Error(w, "Streaming unsupported", http.StatusInternalServerError)
		return
	}

	ch := make(chan string, 100)

	h.service.Connect(runnerId, ch)

	defer func() {
		h.service.Disconnect(runnerId)
		fmt.Println("Runner disconnected:", runnerId)
	}()

	refreshToken := r.Context().Value(middleware.ContextKey("runner_rtoken"))
	isResponseServed := r.Context().Value(middleware.ContextKey("isResponseServed"))
	accessToken := r.Context().Value(middleware.ContextKey("runner_atoken"))

	if refreshToken != nil && isResponseServed != true {
		fmt.Fprintf(
			w,
			"event: token_refreshed\ndata: {\"refreshToken\": \"%v\", \"accessToken\": \"%v\"}\n\n",
			refreshToken,
			accessToken,
		)

		flusher.Flush()
	}

	ctx := r.Context()
	ticker := time.NewTicker(10 * time.Minute) // send ping after every 10 min
	defer ticker.Stop()

	for {
		select {
		case <-ticker.C:
			fmt.Fprintf(w, "event: ping\n")
			fmt.Fprintf(w, "data: %s\n\n", BuildPingEvent())
			flusher.Flush()
		case msg, ok := <-ch:
			if !ok {
				return
			}
			fmt.Fprintf(w, "data: %s\n\n", msg)
			flusher.Flush()
		case <-ctx.Done():
			return
		}
	}
}

func (h *Handler) Trigger(w http.ResponseWriter, r *http.Request) {
	var req TriggerRequest

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid payload", http.StatusBadRequest)
		return
	}

	if strings.TrimSpace(req.SessionID) == "" {
		http.Error(w, "session_id is required", http.StatusBadRequest)
		return
	}

	if len(req.Workflow) == 0 {
		http.Error(w, "workflow is required", http.StatusBadRequest)
		return
	}

	if len(req.AgentIDs) == 0 {
		http.Error(w, "at least one agent_id is required", http.StatusBadRequest)
		return
	}

	runnerId := r.Context().Value(
		middleware.ContextKey(middleware.RunnerIDKey),
	)

	runnerUUID := r.Context().Value(
		middleware.ContextKey(middleware.RunnerUUIDKey),
	)

	if runnerId == nil || runnerUUID == nil {
		http.Error(w, "runner not found", http.StatusForbidden)
		return
	}

	runnerID := runnerId.(string)
	rnerUUID := runnerUUID.(string)

	resolvedAgentIDs, err := h.agentService.ResolveAgentIDs(
		r.Context(),
		rnerUUID,
		req.AgentIDs,
	)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	req.AgentIDs = resolvedAgentIDs

	var workflowMap map[string]interface{}
	if err := json.Unmarshal(req.Workflow, &workflowMap); err == nil {
		if workflowID, ok := workflowMap["id"].(string); ok {
			if db.Pool != nil {
				_, dbErr := db.Pool.Exec(r.Context(), `
					UPDATE workflows
					SET run_count = run_count + 1,
					    last_run_at = NOW()
					WHERE id = $1
				`, workflowID)
				if dbErr != nil {
					fmt.Println("Failed to increment run count:", dbErr)
				}
			}
		}
	}

	err = h.service.SendToRunner(runnerID, req)

	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusAccepted)

	json.NewEncoder(w).Encode(TriggerResponse{
		Message:    "workflow sent",
		RunnerID:   runnerID,
		SessionID:  req.SessionID,
		AgentIDs:   req.AgentIDs,
		AgentCount: len(req.AgentIDs),
	})

}

func (h *Handler) Init(w http.ResponseWriter, r *http.Request) {
	flusher, ok := w.(http.Flusher)

	if !ok {
		http.Error(w, "stream unsupported", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	w.Header().Set("Connection", "keep-alive")
	w.Header().Set("Access-Control-Allow-Origin", "*")

	runnerID := r.URL.Query().Get("runner_id")

	var tempID string

	ch := make(chan string, 10)

	if runnerID == "" {
		tempID = fmt.Sprintf(
			"runner_%d",
			rand.Intn(100000),
		)

		SetTempRunner(tempID, ch)

		SendSSE(
			w,
			flusher,
			"register_required",
			InitRunnerEvent{
				Type:         "register_required",
				RunnerTempID: tempID,
				TempID:       tempID,
			},
		)

	} else {
		SetTempRunner(runnerID, ch)

		token, err := h.checkRunnerLogin(r, runnerID)

		if err != nil {
			SendSSE(
				w,
				flusher,
				"login_required",
				LoginRequiredEvent{
					Type:     "login_required",
					RunnerID: runnerID,
				},
			)

		} else if token != "" {
			SendSSE(
				w,
				flusher,
				"logged_in",
				LoginSuccessEvent{
					Type:     "logged_in",
					Token:    token,
					RunnerID: runnerID,
				},
			)

			return
		}
	}

	select {
	case response := <-ch:
		if runnerID != "" {
			fmt.Fprintf(
				w,
				"event: logged_in\ndata: %s\n\n",
				response,
			)

			DeleteTempRunner(runnerID)

		} else {
			fmt.Fprintf(
				w,
				"event: registered\ndata: %s\n\n",
				response,
			)

			DeleteTempRunner(tempID)
		}

		flusher.Flush()

	case <-time.After(60 * time.Minute):
		fmt.Fprintf(w, "event: timeout\ndata: {}\n\n")

		if runnerID != "" {
			DeleteTempRunner(runnerID)
		} else {
			DeleteTempRunner(tempID)
		}

		flusher.Flush()
	}
}

func (h *Handler) Confirm(
	w http.ResponseWriter,
	r *http.Request,
) {
	var body ConfirmRunnerRequest

	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		http.Error(w, "invalid request body", http.StatusBadRequest)
		return
	}

	tempID := body.RunnerTempID
	if tempID == "" {
		tempID = body.TempID
	}

	if tempID == "" && body.RunnerID == "" {
		http.Error(w, "runner_temp_id or runner_id required", http.StatusBadRequest)
		return
	}

	if body.RunnerID == "" && tempID != "" {
		body.RunnerID = tempID
	}

	runnerID := body.RunnerID
	id := tempID

	if runnerID == "" && tempID == "" {
		runnerID = fmt.Sprintf(
			"runner_%d",
			rand.Intn(1000000),
		)

		id = runnerID
	}

	userID, ok := r.Context().Value(middleware.ContextKey("userID")).(string)
	if !ok || userID == "" {
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	secret := os.Getenv("RUNNER_JWT_SECRET")

	if secret == "" {
		http.Error(w, "jwt secret missing", http.StatusInternalServerError)
		return
	}

	existingRunnerID, err := h.service.respository.FindRunner(
		r.Context(),
		runnerID,
		userID,
	)
	if err != nil {
		http.Error(w, "database error", http.StatusInternalServerError)
		return
	}

	if existingRunnerID != "" {
		runnerID = existingRunnerID
		id = existingRunnerID
	}

	accessExp := time.Now().
		Add(24 * time.Hour).
		Unix()

	accessClaims := jwt.MapClaims{
		"runner_id": runnerID,
		"exp":       accessExp,
	}

	accessTokenObj := jwt.NewWithClaims(
		jwt.SigningMethodHS256,
		accessClaims,
	)

	accessToken, err := accessTokenObj.SignedString(
		[]byte(secret),
	)
	if err != nil {
		http.Error(w, "failed generating token", http.StatusInternalServerError)
		return
	}

	refreshClaims := jwt.MapClaims{
		"runner_id": runnerID,
		"exp": time.Now().
			Add(7 * 24 * time.Hour).
			Unix(),
	}

	refreshTokenObj := jwt.NewWithClaims(
		jwt.SigningMethodHS256,
		refreshClaims,
	)

	refreshToken, err := refreshTokenObj.SignedString(
		[]byte(secret),
	)
	if err != nil {
		http.Error(w, "failed generating refresh token", http.StatusInternalServerError)
		return
	}

	expiresAt := time.Unix(accessExp, 0)

	if existingRunnerID != "" {
		err = h.service.respository.UpdateRunnerTokens(
			r.Context(),
			runnerID,
			accessToken,
			refreshToken,
			expiresAt,
		)
	} else {
		err = h.service.respository.CreateRunner(
			r.Context(),
			runnerID,
			userID,
			accessToken,
			refreshToken,
			expiresAt,
		)
	}
	if err != nil {
		http.Error(w, "failed saving runner", http.StatusInternalServerError)
		return
	}

	msg := fmt.Sprintf(
		`{"runner_id":"%s","token":"%s"}`,
		runnerID,
		accessToken,
	)

	ch, ok := GetTempRunner(id)
	fmt.Println("Confirming runner:", id, "TempID:", id, "Channel exists:", ok)
	if ok {

		select {
		case ch <- msg:
		default:
		}

		DeleteTempRunner(id)
	}

	w.Header().Set("Content-Type", "application/json")

	json.NewEncoder(w).Encode(map[string]string{
		"runner_id": runnerID,
		"status":    "success",
	})
}

func (h *Handler) Heartbeat(w http.ResponseWriter, r *http.Request) {
	runnerId := r.Context().Value(middleware.ContextKey("runnerID"))

	if runnerId == nil {
		http.Error(w, "runner_id is required", http.StatusBadRequest)
		return
	}

	ok := h.service.Heartbeat(runnerId.(string))

	if ok {
		w.WriteHeader(http.StatusOK)
		w.Write([]byte(`{"ok": true}`))
	}
}

func (h *Handler) checkRunnerLogin(
	r *http.Request,
	runnerID string,
) (string, error) {

	token := r.Header.Get("Authorization")
	if token == "" {
		return "", errors.New("login required")
	}

	existingToken, err := h.service.respository.FindActiveRunnerToken(
		r.Context(),
		runnerID,
	)
	if err != nil {
		return "", err
	}

	if existingToken == "" {
		return "", errors.New("runner not found")
	}

	token = strings.TrimPrefix(token, "Bearer ")

	secret := os.Getenv("RUNNER_JWT_SECRET")

	parsedToken, err := jwt.Parse(
		token,
		func(token *jwt.Token) (interface{}, error) {

			if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
				return nil, errors.New("unexpected signing method")
			}

			return []byte(secret), nil
		},
	)
	if err != nil || !parsedToken.Valid {
		return "", errors.New("invalid token")
	}

	claims, ok := parsedToken.Claims.(jwt.MapClaims)
	if !ok {
		return "", errors.New("invalid token claims")
	}

	tokenRunnerID, ok := claims["runner_id"].(string)
	if !ok || tokenRunnerID != runnerID {
		return "", errors.New("runner mismatch")
	}

	return existingToken, nil
}

func (h *Handler) ListRunners(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value(middleware.ContextKey("userID")).(string)
	if !ok || userID == "" {
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	list, err := h.service.ListRunners(r.Context(), userID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(list)
}
