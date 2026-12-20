package config

import (
	"crypto/rand"
	"crypto/rsa"
	"crypto/x509"
	"encoding/base64"
	"encoding/pem"
	"errors"
	"fmt"
	"log"
	"os"
	"strings"
	"sync"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

var (
	RSAPrivateKey *rsa.PrivateKey
	RSAPublicKey  *rsa.PublicKey
	KeyFunc       jwt.Keyfunc
	rsaOnce       sync.Once
	rsaInitErr    error
)

func SetKeyFunc(kf jwt.Keyfunc) {
	KeyFunc = kf
}

func decodePEMInput(raw string, fileEnv string) ([]byte, error) {
	val := strings.TrimSpace(raw)
	if val == "" && fileEnv != "" {
		if path := strings.TrimSpace(os.Getenv(fileEnv)); path != "" {
			b, err := os.ReadFile(path)
			if err != nil {
				return nil, fmt.Errorf("failed reading %s: %w", fileEnv, err)
			}
			return b, nil
		}
	}
	if val == "" {
		return nil, nil
	}

	// Support escaped newlines in single-line env vars
	val = strings.ReplaceAll(val, `\n`, "\n")
	if strings.Contains(val, "-----BEGIN ") {
		return []byte(val), nil
	}

	decoded, err := base64.StdEncoding.DecodeString(val)
	if err != nil {
		return nil, fmt.Errorf("invalid base64 PEM input: %w", err)
	}
	return decoded, nil
}

func ParseRSAPrivateKeyPEM(pemBytes []byte) (*rsa.PrivateKey, error) {
	block, _ := pem.Decode(pemBytes)
	if block == nil {
		return nil, errors.New("failed to decode RSA private key PEM")
	}
	if key, err := x509.ParsePKCS1PrivateKey(block.Bytes); err == nil {
		return key, nil
	}
	parsed, err := x509.ParsePKCS8PrivateKey(block.Bytes)
	if err != nil {
		return nil, fmt.Errorf("failed parsing RSA private key: %w", err)
	}
	rsaKey, ok := parsed.(*rsa.PrivateKey)
	if !ok {
		return nil, errors.New("private key is not an RSA key")
	}
	return rsaKey, nil
}

func ParseRSAPublicKeyPEM(pemBytes []byte) (*rsa.PublicKey, error) {
	block, _ := pem.Decode(pemBytes)
	if block == nil {
		return nil, errors.New("failed to decode RSA public key PEM")
	}
	if pub, err := x509.ParsePKCS1PublicKey(block.Bytes); err == nil {
		return pub, nil
	}
	parsed, err := x509.ParsePKIXPublicKey(block.Bytes)
	if err != nil {
		return nil, fmt.Errorf("failed parsing RSA public key: %w", err)
	}
	rsaPub, ok := parsed.(*rsa.PublicKey)
	if !ok {
		return nil, errors.New("public key is not an RSA key")
	}
	return rsaPub, nil
}

func EncodeRSAPublicKeyPEM(pub *rsa.PublicKey) (string, error) {
	if pub == nil {
		return "", errors.New("RSA public key is nil")
	}
	der, err := x509.MarshalPKIXPublicKey(pub)
	if err != nil {
		return "", err
	}
	block := &pem.Block{
		Type:  "PUBLIC KEY",
		Bytes: der,
	}
	return string(pem.EncodeToMemory(block)), nil
}

func SetRSAKeyPair(priv *rsa.PrivateKey, pub *rsa.PublicKey) {
	RSAPrivateKey = priv
	if pub != nil {
		RSAPublicKey = pub
	} else if priv != nil {
		RSAPublicKey = &priv.PublicKey
	}

	SetKeyFunc(func(token *jwt.Token) (interface{}, error) {
		if token.Method.Alg() != jwt.SigningMethodRS256.Alg() {
			return nil, fmt.Errorf("unexpected signing method: %v", token.Header["alg"])
		}
		if RSAPublicKey == nil {
			return nil, errors.New("RSA public key not initialized")
		}
		return RSAPublicKey, nil
	})
}

func InitRSAKeys() error {
	if RSAPublicKey != nil && KeyFunc != nil {
		return nil
	}

	rsaOnce.Do(func() {
		privPEM, err := decodePEMInput(os.Getenv("JWT_PRIVATE_KEY"), "JWT_PRIVATE_KEY_FILE")
		if err != nil {
			rsaInitErr = err
			return
		}

		pubPEM, err := decodePEMInput(os.Getenv("JWT_PUBLIC_KEY"), "JWT_PUBLIC_KEY_FILE")
		if err != nil {
			rsaInitErr = err
			return
		}

		var priv *rsa.PrivateKey
		var pub *rsa.PublicKey

		if len(privPEM) > 0 {
			priv, err = ParseRSAPrivateKeyPEM(privPEM)
			if err != nil {
				rsaInitErr = err
				return
			}
			pub = &priv.PublicKey
		}

		if len(pubPEM) > 0 {
			pub, err = ParseRSAPublicKeyPEM(pubPEM)
			if err != nil {
				rsaInitErr = err
				return
			}
		}

		if priv == nil && pub == nil {
			log.Println("⚠️ JWT_PRIVATE_KEY / JWT_PUBLIC_KEY not set — generating ephemeral 2048-bit RSA keypair (tokens will invalidate on restart)")
			priv, err = rsa.GenerateKey(rand.Reader, 2048)
			if err != nil {
				rsaInitErr = fmt.Errorf("failed generating RSA keypair: %w", err)
				return
			}
			pub = &priv.PublicKey
		}

		SetRSAKeyPair(priv, pub)
	})

	return rsaInitErr
}

func SignUserJWT(userID, email, name, tokenType string, ttl time.Duration) (string, int64, error) {
	if err := InitRSAKeys(); err != nil {
		return "", 0, err
	}
	if RSAPrivateKey == nil {
		return "", 0, errors.New("RSA private key not configured")
	}

	now := time.Now()
	exp := now.Add(ttl).Unix()
	claims := jwt.MapClaims{
		"sub":        userID,
		"email":      email,
		"name":       name,
		"token_type": tokenType,
		"iat":        now.Unix(),
		"exp":        exp,
	}

	tok := jwt.NewWithClaims(jwt.SigningMethodRS256, claims)
	signed, err := tok.SignedString(RSAPrivateKey)
	if err != nil {
		return "", 0, err
	}
	return signed, exp, nil
}
