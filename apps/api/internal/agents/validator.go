package agents

import (
	"errors"
	"strings"
)

func ValidateCreateAgent(req CreateAgentDTO) error {
	req.Name = strings.TrimSpace(req.Name)
	req.Description = strings.TrimSpace(req.Description)
	req.Type = strings.TrimSpace(req.Type)

	if req.Name == "" {
		return errors.New("name is required")
	}

	if req.Type == "" {
		req.Type = "standard"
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

	if req.Description != nil {
		*req.Description = strings.TrimSpace(*req.Description)
	}

	return nil
}
