package handlers

import (
	"encoding/json"
	"net/http"
)

type MCPRequest struct {
	JSONRPC string          `json:"jsonrpc"`
	Method  string          `json:"method"`
	Params  json.RawMessage `json:"params,omitempty"`
	ID      interface{}     `json:"id"`
}

type MCPResponse struct {
	JSONRPC string      `json:"jsonrpc"`
	Result  interface{} `json:"result,omitempty"`
	Error   interface{} `json:"error,omitempty"`
	ID      interface{} `json:"id"`
}

func MCPHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method == http.MethodGet {
		// Capability discovery or basic info
		json.NewEncoder(w).Encode(map[string]interface{}{
			"name":    "Workflow Studio MCP Server",
			"version": "1.0.0",
			"status":  "experimental",
		})
		return
	}

	var req MCPRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid MCP request", http.StatusBadRequest)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	resp := MCPResponse{
		JSONRPC: "2.0",
		ID:      req.ID,
	}

	switch req.Method {
	case "initialize":
		resp.Result = map[string]interface{}{
			"protocolVersion": "2024-11-05",
			"capabilities": map[string]interface{}{
				"logging":   map[string]interface{}{},
				"resources": map[string]interface{}{"listChanged": true},
				"tools":     map[string]interface{}{"listChanged": true},
			},
			"serverInfo": map[string]interface{}{
				"name":    "workflow-studio-api",
				"version": "1.0.0",
			},
		}

	case "resources/list":
		resp.Result = map[string]interface{}{
			"resources": []map[string]interface{}{
				{
					"uri":         "workflow://current",
					"name":        "Active Workflow",
					"description": "The workflow currently being edited in the Studio.",
					"mimeType":    "application/json",
				},
			},
		}

	case "tools/list":
		resp.Result = map[string]interface{}{
			"tools": []map[string]interface{}{
				{
					"name":        "add_workflow_step",
					"description": "Adds a new automation step (node) to the current workflow.",
					"inputSchema": map[string]interface{}{
						"type": "object",
						"properties": map[string]interface{}{
							"domain": map[string]interface{}{"type": "string", "enum": []string{"web", "os", "utility"}},
							"action": map[string]interface{}{"type": "string"},
							"title":  map[string]interface{}{"type": "string"},
						},
						"required": []string{"domain", "action", "title"},
					},
				},
			},
		}

	case "tools/call":
		// Dummy implementation of tool calling
		resp.Result = map[string]interface{}{
			"content": []map[string]interface{}{
				{
					"type": "text",
					"text": "The tool 'add_workflow_step' was called, but actual persistence will wait for session context implementation.",
				},
			},
		}

	default:
		resp.Error = map[string]interface{}{
			"code":    -32601,
			"message": "Method not found: " + req.Method,
		}
	}


	json.NewEncoder(w).Encode(resp)
}

func MCPSSEHandler(w http.ResponseWriter, r *http.Request) {
	// Simple placeholder for SSE transport if needed by MCP clients (Cursor/Claude)
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	w.Header().Set("Connection", "keep-alive")
	w.WriteHeader(http.StatusOK)
	
	// Just a keep-alive comment
	w.Write([]byte(": keep-alive\n\n"))
}
