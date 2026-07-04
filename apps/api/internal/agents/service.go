package agents

import (
	"context"
	"errors"
	"time"
)

type Service struct {
	repository *Repository
}

func NewService(
	repository *Repository,
) *Service {
	return &Service{
		repository: repository,
	}
}

func (s *Service) Create(
	ctx context.Context,
	runnerID string,
	req CreateAgentDTO,
) (*AgentDTO, error) {

	if err := ValidateCreateAgent(req); err != nil {
		return nil, err
	}

	agent, err := s.repository.Create(
		ctx,
		runnerID,
		req,
	)

	if err != nil {
		return nil, err
	}

	return ToDTO(agent), nil
}

func (s *Service) List(
	ctx context.Context,
	runnerID string,
) ([]AgentDTO, error) {

	agents, err := s.repository.List(
		ctx,
		runnerID,
	)

	if err != nil {
		return nil, err
	}

	result := make([]AgentDTO, 0, len(agents))

	for _, agent := range agents {
		result = append(
			result,
			*ToDTO(&agent),
		)
	}

	return result, nil
}

func (s *Service) Get(
	ctx context.Context,
	runnerID string,
	id string,
) (*AgentDTO, error) {

	agent, err := s.repository.Get(
		ctx,
		runnerID,
		id,
	)

	if err != nil {
		return nil, err
	}

	if agent == nil {
		return nil, errors.New("agent not found")
	}

	return ToDTO(agent), nil
}

func (s *Service) Update(
	ctx context.Context,
	runnerID string,
	id string,
	req UpdateAgentDTO,
) (*AgentDTO, error) {

	if err := ValidateUpdateAgent(req); err != nil {
		return nil, err
	}

	agent, err := s.repository.Update(
		ctx,
		runnerID,
		id,
		req,
	)

	if err != nil {
		return nil, err
	}

	if agent == nil {
		return nil, errors.New("agent not found")
	}

	return ToDTO(agent), nil
}

func (s *Service) Delete(
	ctx context.Context,
	runnerID string,
	id string,
) error {

	return s.repository.Delete(
		ctx,
		runnerID,
		id,
	)
}

func ToDTO(agent *Agent) *AgentDTO {
	return &AgentDTO{
		ID:           agent.ID,
		Name:         agent.Name,
		Description:  agent.Description,
		Type:         agent.Type,
		Status:       agent.Status,
		Enabled:      agent.Enabled,
		Capabilities: agent.Capabilities,
		Metadata:     agent.Metadata,
		CreatedAt:    agent.CreatedAt.UTC().Format(time.RFC3339),
		UpdatedAt:    agent.UpdatedAt.UTC().Format(time.RFC3339),
	}
}
