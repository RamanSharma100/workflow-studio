package agents

import (
	"context"
	"errors"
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
	userID string,
	req CreateAgentDTO,
) (*AgentDTO, error) {

	if err := ValidateCreateAgent(req); err != nil {
		return nil, err
	}

	agent, err := s.repository.Create(
		ctx,
		userID,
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
	userID string,
	id string,
) (*AgentDTO, error) {

	agent, err := s.repository.Get(
		ctx,
		userID,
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
	userID string,
	id string,
	req UpdateAgentDTO,
) (*AgentDTO, error) {

	if err := ValidateUpdateAgent(req); err != nil {
		return nil, err
	}

	agent, err := s.repository.Update(
		ctx,
		userID,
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
	userID string,
	id string,
) error {

	return s.repository.Delete(
		ctx,
		userID,
		id,
	)
}

func ToDTO(agent *Agent) *AgentDTO {
	return &AgentDTO{
		ID:        agent.ID,
		Name:      agent.Name,
		OS:        agent.OS,
		Active:    agent.Active,
		Revoked:   agent.Revoked,
		CreatedAt: agent.CreatedAt.Format("2006-01-02 15:04:05"),
		UpdatedAt: agent.UpdatedAt.Format("2006-01-02 15:04:05"),
	}
}
