package handlers

import (
	"encoding/json"
	"net/http"
	"strings"
)

type ChatRequest struct {
	Message string `json:"message"`
}

type ChatResponse struct {
	Content   string       `json:"content"`
	HasAction bool         `json:"hasAction"`
	Steps     []interface{} `json:"steps,omitempty"`
}

func GeminiChatHandler(w http.ResponseWriter, r *http.Request) {
	var req ChatRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request", http.StatusBadRequest)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	
	// Determine response dynamically based on input
	resp := ChatResponse{
		Content: "I see you want to automate '" + req.Message + "'. I recommend starting with a Browser node to navigate to the target URL.",
	}

	lowerText := strings.ToLower(req.Message)
	if strings.Contains(lowerText, "login") || strings.Contains(lowerText, "web") {
		resp.Content = "To automate a login, we should add a Navigation step followed by two Type steps for your credentials. Shall I add those for you?"
		resp.HasAction = true
		// Mock workflow steps
		resp.Steps = []interface{}{
			map[string]interface{}{
				"domain": "web",
				"action": "navigate",
				"title":  "Open Login Page",
				"config": map[string]interface{}{"url": "https://example.com/login"},
			},
		}
	} else if strings.Contains(lowerText, "system") || strings.Contains(lowerText, "command") {
		resp.Content = "For system automation, we can use the Run Command node. What command would you like me to configure?"
		resp.HasAction = true
		resp.Steps = []interface{}{
			map[string]interface{}{
				"domain": "os",
				"action": "runCommand",
				"title":  "Run Shell Script",
				"config": map[string]interface{}{"command": "ls -la"},
			},
		}
	}

	json.NewEncoder(w).Encode(resp)
}
