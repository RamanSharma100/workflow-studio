package tests

import (
	"encoding/base64"
	"net/http"
	"net/http/httptest"
	"os"
	"testing"
	"time"

	"server/config"
	"server/middleware"

	"github.com/golang-jwt/jwt/v5"
)

func setupSecrets(t *testing.T) []byte {
	secret := []byte("test-secret")

	os.Setenv("SUPABASE_JWT_SECRET", base64.StdEncoding.EncodeToString(secret))
	os.Setenv("RUNNER_JWT_SECRET", "runner-secret")

	err := config.LoadSecrets()
	if err != nil {
		t.Fatal(err)
	}

	return secret
}

func generateUserToken(secret []byte, expiry time.Time) string {
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"sub": "user-123",
		"exp": expiry.Unix(),
	})

	t, _ := token.SignedString(secret)
	return t
}

func generateAgentToken(secret string, expiry time.Time) string {
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"agent_id": "agent-123",
		"exp":      expiry.Unix(),
	})

	t, _ := token.SignedString([]byte(secret))
	return t
}

func TestValidateUserToken_Valid(t *testing.T) {
	secret := setupSecrets(t)

	token := generateUserToken(secret, time.Now().Add(time.Hour))

	req := httptest.NewRequest("GET", "/", nil)
	req.Header.Set("Authorization", "Bearer "+token)

	rr := httptest.NewRecorder()

	handler := middleware.ValidateUserToken(nil)(
		http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			userID := r.Context().Value(middleware.ContextKey("userID"))
			if userID == nil {
				t.Fatal("userID not set in context")
			}
			w.WriteHeader(http.StatusOK)
		}),
	)

	handler.ServeHTTP(rr, req)

	if rr.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rr.Code)
	}
}

func TestValidateUserToken_MissingHeader(t *testing.T) {
	setupSecrets(t)

	req := httptest.NewRequest("GET", "/", nil)
	rr := httptest.NewRecorder()

	handler := middleware.ValidateUserToken(nil)(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {}))

	handler.ServeHTTP(rr, req)

	if rr.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401, got %d", rr.Code)
	}
}

func TestValidateUserToken_Expired(t *testing.T) {
	secret := setupSecrets(t)

	token := generateUserToken(secret, time.Now().Add(-time.Hour))

	req := httptest.NewRequest("GET", "/", nil)
	req.Header.Set("Authorization", "Bearer "+token)

	rr := httptest.NewRecorder()

	handler := middleware.ValidateUserToken(nil)(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {}))

	handler.ServeHTTP(rr, req)

	if rr.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401, got %d", rr.Code)
	}
}

func TestValidateUserToken_WrongAlgorithm(t *testing.T) {
	setupSecrets(t)

	// create token with NONE algorithm (attack scenario)
	token := jwt.NewWithClaims(jwt.SigningMethodNone, jwt.MapClaims{
		"sub": "user-123",
		"exp": time.Now().Add(time.Hour).Unix(),
	})

	tok, _ := token.SignedString(jwt.UnsafeAllowNoneSignatureType)

	req := httptest.NewRequest("GET", "/", nil)
	req.Header.Set("Authorization", "Bearer "+tok)

	rr := httptest.NewRecorder()

	handler := middleware.ValidateUserToken(nil)(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {}))

	handler.ServeHTTP(rr, req)

	if rr.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401, got %d", rr.Code)
	}
}

func TestValidateAgentToken_Valid(t *testing.T) {
	setupSecrets(t)

	token := generateAgentToken("agent-secret", time.Now().Add(time.Hour))

	req := httptest.NewRequest("GET", "/", nil)
	req.Header.Set("Authorization", "Bearer "+token)

	rr := httptest.NewRecorder()

	handler := middleware.ValidateRunnerToken(nil)(
		http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			runnerID := r.Context().Value(middleware.ContextKey("runnerID"))
			if runnerID == nil {
				t.Fatal("runnerID not set")
			}
			w.WriteHeader(http.StatusOK)
		}),
	)

	handler.ServeHTTP(rr, req)

	if rr.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rr.Code)
	}
}

func TestValidateAgentToken_Invalid(t *testing.T) {
	setupSecrets(t)

	req := httptest.NewRequest("GET", "/", nil)
	req.Header.Set("Authorization", "Bearer invalid.token")

	rr := httptest.NewRecorder()

	handler := middleware.ValidateRunnerToken(nil)(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {}))

	handler.ServeHTTP(rr, req)

	if rr.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401, got %d", rr.Code)
	}
}
