package runners

import (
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

func SendToRunner(runnerID string, payload interface{}) error {
	ch, exists := RunnerRegistry.Get(runnerID)

	if !exists {
		return fmt.Errorf("runner not connected")
	}

	data, err := json.Marshal(payload)
	if err != nil {
		return err
	}

	select {
	case ch <- string(data):
		return nil
	default:
		return fmt.Errorf("runner channel full")
	}
}

func (s *Service) Heartbeat(runnerId string) bool {
	if err := s.respository.SetOnline(runnerId); err != nil {
		fmt.Println("failed to update runner heartbeat: %w", err)
		return false
	}

	return true
}
