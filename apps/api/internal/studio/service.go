package studio

import (
	"encoding/json"
	"fmt"
)

type Service struct {
	registry *Registry
}

func NewService(registry *Registry) *Service {
	return &Service{
		registry: registry,
	}
}

func (s *Service) BroadcastWorkflowStatus(status ExecutionStatus) error {
	fmt.Printf(
		"STATUS [%s] Step %s: %s\n",
		status.WorkflowID,
		status.StepID,
		status.Status,
	)

	payload, err := json.Marshal(status)
	if err != nil {
		return err
	}

	s.registry.Broadcast(string(payload))

	return nil
}
