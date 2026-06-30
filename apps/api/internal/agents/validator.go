package agents

import (
	"errors"
	"strings"
)

func ValidateCreateAgent(req CreateAgentDTO) error {
	req.Name = strings.TrimSpace(req.Name)

	if req.Name == "" {
		return errors.New("name is required")
	}

	if len(req.OS) == 0 {
		return errors.New("at least one os is required")
	}

	return nil
}

func ValidateUpdateAgent(req UpdateAgentDTO) error {
	if req.Name != nil {
		*req.Name = strings.TrimSpace(*req.Name)

		if *req.Name == "" {
			return errors.New("name cannot be empty")
		}
	}

	if req.OS != nil && len(req.OS) == 0 {
		return errors.New("invalid os list")
	}

	return nil
}
