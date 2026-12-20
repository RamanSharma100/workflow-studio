package studio

import (
	"context"
	"encoding/json"
	"fmt"
	"server/db"
	"sync"
	"sync/atomic"
	"time"
)

const maxBufferedEventsPerWorkflow = 100

type Service struct {
	registry *Registry
	mu       sync.RWMutex
	history  map[string][]ExecutionStatus
	seq      atomic.Int64
}

func NewService(registry *Registry) *Service {
	return &Service{
		registry: registry,
		history:  make(map[string][]ExecutionStatus),
	}
}

func (s *Service) BroadcastWorkflowStatus(status ExecutionStatus) error {
	status.EventID = s.seq.Add(1)
	if status.Timestamp == 0 {
		status.Timestamp = time.Now().UnixMilli()
	}

	fmt.Printf(
		"STATUS [%s] Step %s: %s\n",
		status.WorkflowID,
		status.StepID,
		status.Status,
	)

	s.recordHistory(status)
	if status.Status != "recorded_step" {
		s.persistWorkflowRunStatus(status)
	}

	payload, err := json.Marshal(status)
	if err != nil {
		return err
	}

	s.registry.Broadcast(string(payload))

	return nil
}

func (s *Service) recordHistory(status ExecutionStatus) {
	key := status.WorkflowID
	if key == "" {
		key = "default"
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	events := append(s.history[key], status)
	if len(events) > maxBufferedEventsPerWorkflow {
		events = events[len(events)-maxBufferedEventsPerWorkflow:]
	}
	s.history[key] = events
}

func (s *Service) GetStatusesSince(workflowID string, afterEventID int64) []ExecutionStatus {
	s.mu.RLock()
	defer s.mu.RUnlock()

	key := workflowID
	if key == "" {
		key = "default"
	}

	events := s.history[key]
	result := make([]ExecutionStatus, 0, len(events))
	for _, ev := range events {
		if ev.EventID > afterEventID {
			result = append(result, ev)
		}
	}
	return result
}

func (s *Service) persistWorkflowRunStatus(status ExecutionStatus) {
	if db.Pool == nil || status.WorkflowID == "" || status.WorkflowID == "default" {
		return
	}

	var runStatus string
	if status.StepID == "__workflow__" {
		runStatus = status.Status
	} else if status.Status == "running" {
		runStatus = "running"
	} else if status.Status == "failed" {
		runStatus = "failed"
	} else {
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
	defer cancel()

	_, err := db.Pool.Exec(ctx, `
		UPDATE workflows
		SET last_run_status = $1,
		    last_run_at = NOW(),
		    updated_at = NOW()
		WHERE id::text = $2
	`, runStatus, status.WorkflowID)
	if err != nil {
		fmt.Println("Failed to update workflow run status:", err)
	}
}
