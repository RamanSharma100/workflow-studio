package tests

import (
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"server/config"
	"server/middleware"

	"github.com/golang-jwt/jwt/v5"
)

func generateKeyPair(t *testing.T) (*ecdsa.PrivateKey, *ecdsa.PublicKey) {
	priv, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	if err != nil {
		t.Fatal(err)
	}
	return priv, &priv.PublicKey
}

func mockKeyfunc(pub *ecdsa.PublicKey) jwt.Keyfunc {
	return func(token *jwt.Token) (interface{}, error) {
		return pub, nil
	}
}

func generateES256Token(priv *ecdsa.PrivateKey, expiry time.Time) string {
	token := jwt.NewWithClaims(jwt.SigningMethodES256, jwt.MapClaims{
		"sub": "user-123",
		"exp": expiry.Unix(),
	})

	t, _ := token.SignedString(priv)
	return t
}

func TestJWKS_ValidToken(t *testing.T) {
	priv, pub := generateKeyPair(t)

	config.SetKeyFunc(mockKeyfunc(pub))

	token := generateES256Token(priv, time.Now().Add(time.Hour))

	req := httptest.NewRequest("GET", "/", nil)
	req.Header.Set("Authorization", "Bearer "+token)

	rr := httptest.NewRecorder()

	handler := middleware.ValidateUserToken(nil)(
		http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			userID := r.Context().Value(middleware.ContextKey("userID"))
			if userID == nil {
				t.Fatal("userID not set")
			}
			w.WriteHeader(http.StatusOK)
		}),
	)

	handler.ServeHTTP(rr, req)

	if rr.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rr.Code)
	}
}

func TestJWKS_InvalidToken(t *testing.T) {
	_, pub := generateKeyPair(t)

	config.SetKeyFunc(mockKeyfunc(pub))

	req := httptest.NewRequest("GET", "/", nil)
	req.Header.Set("Authorization", "Bearer invalid.token")

	rr := httptest.NewRecorder()

	handler := middleware.ValidateUserToken(nil)(
		http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {}),
	)

	handler.ServeHTTP(rr, req)

	if rr.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401, got %d", rr.Code)
	}
}

func TestJWKS_ExpiredToken(t *testing.T) {
	priv, pub := generateKeyPair(t)

	config.SetKeyFunc(mockKeyfunc(pub))

	token := generateES256Token(priv, time.Now().Add(-time.Hour))

	req := httptest.NewRequest("GET", "/", nil)
	req.Header.Set("Authorization", "Bearer "+token)

	rr := httptest.NewRecorder()

	handler := middleware.ValidateUserToken(nil)(
		http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {}),
	)

	handler.ServeHTTP(rr, req)

	if rr.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401, got %d", rr.Code)
	}
}

func TestJWKS_WrongAlgorithm(t *testing.T) {
	_, pub := generateKeyPair(t)

	config.SetKeyFunc(mockKeyfunc(pub))

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"sub": "user-123",
		"exp": time.Now().Add(time.Hour).Unix(),
	})

	tok, _ := token.SignedString([]byte("wrong-secret"))

	req := httptest.NewRequest("GET", "/", nil)
	req.Header.Set("Authorization", "Bearer "+tok)

	rr := httptest.NewRecorder()

	handler := middleware.ValidateUserToken(nil)(
		http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {}),
	)

	handler.ServeHTTP(rr, req)

	if rr.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401, got %d", rr.Code)
	}
}
