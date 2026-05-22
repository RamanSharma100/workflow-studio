package workflows

type CreateWorkflowRequest struct {
	Name        string        `json:"name"`
	Description string        `json:"description"`
	Data        []interface{} `json:"data"`
}

type UpdateWorkflowRequest struct {
	Name          *string        `json:"name"`
	Description   *string        `json:"description"`
	Data          *[]interface{} `json:"data"`
	LastRunStatus *string        `json:"lastRunStatus"`
}
