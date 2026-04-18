package config

import (
	"encoding/base64"
	"errors"
	"os"
	"sync"
)

var (
	UserJWTSecret  []byte
	AgentJWTSecret []byte
	Once           sync.Once
)

func LoadSecrets() error {
	var err error

	Once.Do(func() {
		userSecret := os.Getenv("SUPABASE_JWT_SECRET")

		if userSecret == "" {
			err = errors.New("SUPABASE_JWT_SECRET not set")
			return
		}

		if decoded, e := base64.StdEncoding.DecodeString(userSecret); e == nil {
			UserJWTSecret = decoded
		} else {
			UserJWTSecret = []byte(userSecret)
		}

		agentSecret := os.Getenv("AGENT_JWT_SECRET")
		if agentSecret == "" {
			err = errors.New("AGENT_JWT_SECRET not set")
			return
		}

		AgentJWTSecret = []byte(agentSecret)
	})
	
	return err
}
