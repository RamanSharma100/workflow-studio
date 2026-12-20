package ai

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"server/internal/ai/templates"
	"time"
)

type Service struct{}

func NewService() *Service {
	return &Service{}
}

func (s *Service) Chat(req ChatRequest) ChatResponse {
	apiKey := os.Getenv("GEMINI_API_KEY")
	if apiKey == "" {
		fmt.Println("AI Chat error: GEMINI_API_KEY is not configured")
		return ChatResponse{
			Content:   "AI Copilot is currently unavailable. Please try again later.",
			HasAction: false,
		}
	}

	models := []string{
		os.Getenv("GEMINI_MODEL"),
		"gemini-3.8-flash",
		"gemini-3.5-flash-lite",
		"gemini-4-hydrogen",
		"gemini-2.5-flash",
	}

	httpClient := &http.Client{Timeout: 30 * time.Second}
	contents := buildGeminiContents(req)
	var lastErr string

	for _, model := range models {
		if model == "" {
			continue
		}

		url := fmt.Sprintf("https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent?key=%s", model, apiKey)

		payload := map[string]interface{}{
			"system_instruction": map[string]interface{}{
				"parts": []interface{}{
					map[string]interface{}{
						"text": templates.MasterPrompt,
					},
				},
			},
			"contents": contents,
			"generationConfig": map[string]interface{}{
				"responseMimeType": "application/json",
				"temperature":      0.2,
			},
		}

		jsonPayload, err := json.Marshal(payload)
		if err != nil {
			lastErr = fmt.Sprintf("Failed to marshal Gemini payload: %v", err)
			continue
		}

		resp, err := httpClient.Post(url, "application/json", bytes.NewBuffer(jsonPayload))
		if err != nil {
			lastErr = fmt.Sprintf("Failed to contact Gemini API: %v", err)
			continue
		}

		bodyBytes, _ := io.ReadAll(resp.Body)
		resp.Body.Close()

		if resp.StatusCode != http.StatusOK {
			lastErr = fmt.Sprintf("Model %s error (status %d): %s", model, resp.StatusCode, string(bodyBytes))
			continue
		}

		var geminiResp struct {
			Candidates []struct {
				Content struct {
					Parts []struct {
						Text string `json:"text"`
					} `json:"parts"`
				} `json:"content"`
			} `json:"candidates"`
		}

		if err := json.Unmarshal(bodyBytes, &geminiResp); err != nil {
			lastErr = fmt.Sprintf("Failed to decode response from model %s: %v", model, err)
			continue
		}

		if len(geminiResp.Candidates) == 0 || len(geminiResp.Candidates[0].Content.Parts) == 0 {
			lastErr = fmt.Sprintf("Model %s returned an empty response.", model)
			continue
		}

		rawJSON := geminiResp.Candidates[0].Content.Parts[0].Text

		var chatResp ChatResponse
		if err := json.Unmarshal([]byte(rawJSON), &chatResp); err != nil {
			cleaned := rawJSON
			if idx := bytes.Index([]byte(cleaned), []byte("{")); idx >= 0 {
				if lastIdx := bytes.LastIndex([]byte(cleaned), []byte("}")); lastIdx > idx {
					cleaned = cleaned[idx : lastIdx+1]
				}
			}
			if err2 := json.Unmarshal([]byte(cleaned), &chatResp); err2 != nil {
				lastErr = fmt.Sprintf("Failed to parse JSON output: %v\nRaw output: %s", err, rawJSON)
				continue
			}
		}

		return chatResp
	}

	fmt.Printf("AI Chat failed across all models: %s\n", lastErr)
	return ChatResponse{
		Content:   "AI Copilot is temporarily unavailable. Please try again in a moment.",
		HasAction: false,
	}
}

func buildGeminiContents(req ChatRequest) []interface{} {
	contents := make([]interface{}, 0, len(req.History)+1)

	startIdx := 0
	if len(req.History) > 10 {
		startIdx = len(req.History) - 10
	}

	for _, item := range req.History[startIdx:] {
		if item.Content == "" {
			continue
		}
		role := "user"
		if item.Role == "assistant" || item.Role == "model" {
			role = "model"
		}
		contents = append(contents, map[string]interface{}{
			"role": role,
			"parts": []interface{}{
				map[string]interface{}{
					"text": item.Content,
				},
			},
		})
	}

	contents = append(contents, map[string]interface{}{
		"role": "user",
		"parts": []interface{}{
			map[string]interface{}{
				"text": templates.BuildUserPrompt(req.Message, req.CurrentWorkflow, req.Mode, req.ExecutionErrors),
			},
		},
	})

	return contents
}
