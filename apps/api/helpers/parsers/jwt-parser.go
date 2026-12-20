package parsers

import (
	"errors"
	"fmt"
	"server/config"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

func ParseUserJWT(tokenString string) (string, error) {
	if config.KeyFunc == nil {
		if err := config.InitRSAKeys(); err != nil {
			return "", errors.New("failed to initialize RSA keys")
		}
	}

	token, err := jwt.Parse(tokenString, config.KeyFunc)
	if err != nil || !token.Valid {
		return "", errors.New("invalid token")
	}

	if token.Method.Alg() != jwt.SigningMethodRS256.Alg() {
		return "", errors.New("invalid signing method")
	}

	claims, ok := token.Claims.(jwt.MapClaims)
	if !ok {
		return "", errors.New("invalid claims")
	}

	if tokenType, _ := claims["token_type"].(string); tokenType == "refresh" {
		return "", errors.New("refresh token cannot be used as access token")
	}

	exp, ok := claims["exp"].(float64)
	if !ok || time.Now().Unix() > int64(exp) {
		return "", errors.New("token expired")
	}

	sub, ok := claims["sub"].(string)
	if !ok || sub == "" {
		return "", errors.New("invalid sub")
	}

	return sub, nil
}

func ParseAgentJWT(tokenString string, runnerJWTSecret []byte) (string, error) {
	token, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
		if token.Method != jwt.SigningMethodHS256 {
			return nil, errors.New("invalid signing method")
		}
		return runnerJWTSecret, nil
	})

	if err != nil || !token.Valid {
		return "", errors.New("invalid token")
	}

	claims, ok := token.Claims.(jwt.MapClaims)
	if !ok {
		return "", errors.New("invalid claims")
	}

	exp, ok := claims["exp"].(float64)
	if !ok || time.Now().Unix() > int64(exp) {
		return "", errors.New("token expired")
	}

	fmt.Println("Claims:", claims) // Debugging line

	runnerID, ok := claims["runner_id"].(string)
	if !ok {
		return "", errors.New("invalid runner_id")
	}

	return runnerID, nil
}
