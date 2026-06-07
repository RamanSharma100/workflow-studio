package mcp

type Service struct{}

func NewService() *Service {
	return &Service{}
}

func (s *Service) Handle(req Request) Response {

	resp := Response{
		JSONRPC: "2.0",
		ID:      req.ID,
	}

	switch req.Method {

	case "initialize":

		resp.Result = map[string]interface{}{
			"protocolVersion": "2024-11-05",
			"capabilities": map[string]interface{}{
				"logging": map[string]interface{}{},
				"resources": map[string]interface{}{
					"listChanged": true,
				},
				"tools": map[string]interface{}{
					"listChanged": true,
				},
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
					"description": "Current workflow",
					"mimeType":    "application/json",
				},
			},
		}

	case "tools/list":

		resp.Result = map[string]interface{}{
			"tools": []map[string]interface{}{
				{
					"name":        "add_workflow_step",
					"description": "Adds workflow step",
					"inputSchema": map[string]interface{}{
						"type": "object",
					},
				},
			},
		}

	case "tools/call":

		resp.Result = map[string]interface{}{
			"content": []map[string]interface{}{
				{
					"type": "text",
					"text": "Tool executed successfully",
				},
			},
		}

	default:

		resp.Error = map[string]interface{}{
			"code":    -32601,
			"message": "method not found",
		}
	}

	return resp
}
