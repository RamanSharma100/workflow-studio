package ai

import (
	"crypto/rand"
	"encoding/json"
	"fmt"
	"net/http"
)

type Handler struct {
	service *Service
}

func NewHandler(service *Service) *Handler {
	return &Handler{
		service: service,
	}
}

func NewUUID() (string, error) {
	uuid := make([]byte, 16)
	_, err := rand.Read(uuid)
	if err != nil {
		return "", err
	}
	uuid[6] = (uuid[6] & 0x0f) | 0x40
	uuid[8] = (uuid[8] & 0x3f) | 0x80
	return fmt.Sprintf("%x-%x-%x-%x-%x", uuid[0:4], uuid[4:6], uuid[6:8], uuid[8:10], uuid[10:]), nil
}

func (h *Handler) Chat(
	w http.ResponseWriter,
	r *http.Request,
) {
	var req ChatRequest

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(
			w,
			"invalid request body",
			http.StatusBadRequest,
		)
		return
	}

	resp := h.service.Chat(req)

	supportedDomains := map[string]bool{
		"web":      true,
		"os":       true,
		"utility":  true,
		"logic":    true,
		"terminal": true,
	}

	if len(resp.Steps) > 0 {
		normalized, err := normalizeSteps(resp.Steps, supportedDomains)
		if err != nil {
			http.Error(w, "failed to generate step IDs", http.StatusInternalServerError)
			return
		}
		resp.Steps = normalized
	}

	w.Header().Set(
		"Content-Type",
		"application/json",
	)

	json.NewEncoder(w).Encode(resp)
}

func normalizeSteps(steps []WorkflowStep, supportedDomains map[string]bool) ([]WorkflowStep, error) {
	idMap := make(map[string]string)

	for i := range steps {
		step := &steps[i]

		if !supportedDomains[step.Domain] {
			step.Domain = "utility"
		}
		if step.Action == "" {
			step.Action = "delay"
		}
		if step.Title == "" {
			step.Title = fmt.Sprintf("%s (%s)", step.Action, step.Domain)
		}
		if step.Config == nil {
			step.Config = make(map[string]interface{})
		}

		newUUID, err := NewUUID()
		if err != nil {
			return nil, err
		}

		oldID := step.ID
		if oldID == "" {
			oldID = fmt.Sprintf("step-%d", i+1)
		}
		idMap[oldID] = newUUID
		step.ID = newUUID

		if len(step.Children) > 0 {
			normChildren, err := normalizeSteps(step.Children, supportedDomains)
			if err != nil {
				return nil, err
			}
			step.Children = normChildren
		}
	}

	validSteps := make([]WorkflowStep, 0, len(steps))
	for i := range steps {
		step := &steps[i]
		if step.ParentID != "" {
			if mappedParentID, exists := idMap[step.ParentID]; exists {
				step.ParentID = mappedParentID
			} else {
				step.ParentID = ""
			}
		}
		validSteps = append(validSteps, *step)
	}

	return validSteps, nil
}
