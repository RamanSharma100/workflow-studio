package config

import (
	"fmt"
	"os"

	"github.com/MicahParks/keyfunc/v2"
	"github.com/golang-jwt/jwt/v5"
)

var JWKS *keyfunc.JWKS

var KeyFunc jwt.Keyfunc

func SetKeyFunc(kf jwt.Keyfunc) {
	KeyFunc = kf
}

func InitJWKS() error {
	supabaseURL := os.Getenv("SUPABASE_URL")
	if supabaseURL == "" {
		return fmt.Errorf("SUPABASE_URL not set")
	}

	jwksURL := supabaseURL + "/auth/v1/.well-known/jwks.json"

	jwks, err := keyfunc.Get(jwksURL, keyfunc.Options{
		RefreshInterval:   1,
		RefreshUnknownKID: true,
	})

	if err != nil {
		return err
	}

	JWKS = jwks

	SetKeyFunc(jwks.Keyfunc)
	return nil
}
