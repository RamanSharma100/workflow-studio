package tests

import (
	"crypto/rand"
	"crypto/rsa"
	"net/http"
	"net/http/httptest"
	"os"
	"testing"
	"time"

	"server/config"
	"server/middleware"

	"github.com/golang-jwt/jwt/v5"
)

func setupSecrets(t *testing.T) *rsa.PrivateKey {
	t.Helper()

	priv, err := rsa.GenerateKey(rand.Reader, 2048)
	if err != nil {
		t.Fatal(err)
	}
	config.SetRSAKeyPair(priv, &priv.PublicKey)

	os.Setenv("RUNNER_JWT_SECRET", "runner-secret")
	if err := config.LoadSecrets(); err != nil {
		t.Fatal(err)
	}

	return priv
}

func generateUserToken(priv *rsa.PrivateKey, expiry time.Time) string {
	token := jwt.NewWithClaims(jwt.SigningMethodRS256, jwt.MapClaims{
		"sub":        "user-123",
		"token_type": "access",
		"exp":        expiry.Unix(),
	})

	signed, _ := token.SignedString(priv)
	return signed
}

func generateAgentToken(secret string, expiry time.Time) string {
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"runner_id": "runner-123",
		"exp":       expiry.Unix(),
	})

	signed, _ := token.SignedString([]byte(secret))
	return signed
}

func TestValidateUserToken_Valid(t *testing.T) {
	priv := setupSecrets(t)

	token := generateUserToken(priv, time.Now().Add(time.Hour))

	req := httptest.NewRequest("GET", "/", nil)
	req.Header.Set("Authorization", "Bearer "+token)

	rr := httptest.NewRecorder()

	handler := middleware.ValidateUserToken(nil)(
		http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			userID := r.Context().Value(middleware.UserIDKey)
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
	priv := setupSecrets(t)

	token := generateUserToken(priv, time.Now().Add(-time.Hour))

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

	token := generateAgentToken("runner-secret", time.Now().Add(time.Hour))

	req := httptest.NewRequest("GET", "/", nil)
	req.Header.Set("Authorization", "Bearer "+token)

	rr := httptest.NewRecorder()

	handler := middleware.ValidateRunnerToken(nil)(
		http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			runnerID := r.Context().Value(middleware.RunnerIDKey)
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
