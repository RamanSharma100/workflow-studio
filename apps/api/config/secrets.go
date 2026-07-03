package config

import (
	"encoding/base64"
	"errors"
	"os"
	"sync"
)

var (
	UserJWTSecret   []byte
	RunnerJWTSecret []byte
	Once            sync.Once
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

		runnerSecret := os.Getenv("RUNNER_JWT_SECRET")
		if runnerSecret == "" {
			err = errors.New("RUNNER_JWT_SECRET not set")
			return
		}

		RunnerJWTSecret = []byte(runnerSecret)
	})

	return err
}
