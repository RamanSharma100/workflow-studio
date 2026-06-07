package ai

import "strings"

type Service struct{}

func NewService() *Service {
	return &Service{}
}

func (s *Service) Chat(message string) ChatResponse {

	resp := ChatResponse{
		Content: "I see you want to automate '" +
			message +
			"'. I recommend starting with a Browser node.",
	}

	lowerText := strings.ToLower(message)

	if strings.Contains(lowerText, "login") ||
		strings.Contains(lowerText, "web") {

		resp.Content =
			"To automate login, add navigation and typing steps."

		resp.HasAction = true

		resp.Steps = []WorkflowStep{
			{
				Domain: "web",
				Action: "navigate",
				Title:  "Open Login Page",
				Config: map[string]interface{}{
					"url": "https://example.com/login",
				},
			},
		}

		return resp
	}

	if strings.Contains(lowerText, "system") ||
		strings.Contains(lowerText, "command") {

		resp.Content =
			"For system automation use Run Command node."

		resp.HasAction = true

		resp.Steps = []WorkflowStep{
			{
				Domain: "os",
				Action: "runCommand",
				Title:  "Run Shell Script",
				Config: map[string]interface{}{
					"command": "ls -la",
				},
			},
		}
	}

	return resp
}
