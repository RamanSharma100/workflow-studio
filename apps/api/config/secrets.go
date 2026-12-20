package config

import (
	"errors"
	"os"
	"sync"
)

var (
	RunnerJWTSecret []byte
	Once            sync.Once
)

func LoadSecrets() error {
	var err error

	if err = InitRSAKeys(); err != nil {
		return err
	}

	Once.Do(func() {
		runnerSecret := os.Getenv("RUNNER_JWT_SECRET")
		if runnerSecret == "" {
			err = errors.New("RUNNER_JWT_SECRET not set")
			return
		}

		RunnerJWTSecret = []byte(runnerSecret)
	})

	return err
}
