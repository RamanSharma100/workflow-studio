package agents

import (
	"context"
	"errors"
	"fmt"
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

func (s *Service) ResolveAgentIDs(
	ctx context.Context,
	runnerID string,
	requested []string,
) ([]string, error) {
	agents, err := s.repository.List(
		ctx,
		runnerID,
	)
	if err != nil {
		return nil, err
	}

	agentByID := make(map[string]AgentDTO, len(agents))
	for _, agent := range agents {
		dto := *ToDTO(&agent)
		agentByID[dto.ID] = dto
	}

	isRunnable := func(agent AgentDTO) bool {
		return agent.Enabled && agent.Status != "revoked"
	}

	resolveRequested := func(ids []string) ([]string, error) {
		resolved := make([]string, 0, len(ids))
		seen := make(map[string]struct{}, len(ids))

		for _, id := range ids {
			agent, ok := agentByID[id]
			if !ok {
				return nil, fmt.Errorf("agent not found: %s", id)
			}

			if !isRunnable(agent) {
				return nil, fmt.Errorf("agent is not runnable: %s", id)
			}

			if _, exists := seen[id]; exists {
				continue
			}

			seen[id] = struct{}{}
			resolved = append(resolved, id)
		}

		return resolved, nil
	}

	if len(requested) == 0 {
		resolved := make([]string, 0, len(agents))
		for _, agent := range agents {
			dto := *ToDTO(&agent)
			if isRunnable(dto) {
				resolved = append(resolved, dto.ID)
			}
		}

		if len(resolved) == 0 {
			return nil, errors.New("no runnable agents available")
		}

		return resolved, nil
	}

	resolved, err := resolveRequested(requested)
	if err != nil {
		return nil, err
	}

	if len(resolved) == 0 {
		return nil, errors.New("no valid agents provided")
	}

	return resolved, nil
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
