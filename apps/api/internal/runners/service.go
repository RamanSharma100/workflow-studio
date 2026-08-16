package runners

import (
	"context"
	"encoding/json"
	"fmt"
)

type Service struct {
	registery   *Registry
	respository *Repository
}

func NewService(registery *Registry, respository *Repository) *Service {
	return &Service{
		registery:   registery,
		respository: respository,
	}
}

func (s *Service) Connect(runnerId string, ch chan string) {
	s.registery.Add(runnerId, ch)

	if err := s.respository.SetOnline(runnerId); err != nil {
		fmt.Println("failed to update runner status: %w", err)
	}
}

func (s *Service) Disconnect(runnerId string) {
	s.registery.Remove(runnerId)

	if err := s.respository.SetOffline(runnerId); err != nil {
		fmt.Println("failed to update runner status: %w", err)
	}
}

func (s *Service) Send(runnerId string, msg string) bool {
	ch, exist := s.registery.Get(runnerId)

	if !exist {
		return false
	}

	select {
	case ch <- msg:
		return true
	default:
		return false
	}
}

func (s *Service) SendToRunner(runnerID string, payload interface{}) error {
	data, err := json.Marshal(payload)
	if err != nil {
		return err
	}

	if ok := s.registery.SendToRunner(runnerID, string(data)); ok {
		return nil
	}

	if s.registery.Count() > 0 {
		s.registery.SendToAll(string(data))
		return nil
	}

	return fmt.Errorf("no connected runner found")
}

func (s *Service) Heartbeat(runnerId string) bool {
	if err := s.respository.SetOnline(runnerId); err != nil {
		fmt.Println("failed to update runner heartbeat: %w", err)
		return false
	}

	return true
}

func (s *Service) ListRunners(ctx context.Context, userID string) ([]RunnerDTO, error) {
	return s.respository.ListRunners(ctx, userID)
}
