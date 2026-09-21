package workflows

import (
	"context"
	"encoding/json"
)

func CreateWorkflow(
	ctx context.Context,
	userID string,
	req CreateWorkflowRequest,
) (*Workflow, error) {

	if req.Name == "" {
		req.Name = "New Workflow"
	}

	workflow, err := CreateWorkflowQuery(
		ctx,
		userID,
		req,
	)

	if err != nil {
		return nil, err
	}

	clearWorkflowCaches(userID, "")

	return workflow, nil
}

func ListWorkflows(
	ctx context.Context,
	userID string,
	nodeType string,
) ([]Workflow, error) {

	if nodeType == "" {
		cacheKey := workflowListCacheKey(userID)

		if cached, found := getCache(cacheKey); found {

			var workflows []Workflow

			if err := json.Unmarshal(cached, &workflows); err == nil {
				return workflows, nil
			}
		}
	}

	workflows, err := ListWorkflowQuery(
		ctx,
		userID,
		nodeType,
	)

	if err != nil {
		return nil, err
	}

	if nodeType == "" {
		cacheKey := workflowListCacheKey(userID)
		data, _ := json.Marshal(workflows)
		setCache(cacheKey, data)
	}

	return workflows, nil
}

func GetNodeAnalytics(
	ctx context.Context,
	userID string,
) ([]NodeAnalyticsItem, error) {
	return GetNodeAnalyticsQuery(ctx, userID)
}


func GetWorkflow(
	ctx context.Context,
	userID string,
	workflowID string,
) (*Workflow, error) {

	cacheKey := workflowCacheKey(workflowID)

	if cached, found := getCache(cacheKey); found {

		var workflow Workflow

		if err := json.Unmarshal(cached, &workflow); err == nil {
			return &workflow, nil
		}
	}

	workflow, err := GetWorkflowQuery(
		ctx,
		userID,
		workflowID,
	)

	if err != nil {
		return nil, err
	}

	data, _ := json.Marshal(workflow)

	setCache(cacheKey, data)

	return workflow, nil
}

func UpdateWorkflow(
	ctx context.Context,
	userID string,
	workflowID string,
	req UpdateWorkflowRequest,
) (*Workflow, error) {

	workflow, err := UpdateWorkflowQuery(
		ctx,
		userID,
		workflowID,
		req,
	)

	if err != nil {
		return nil, err
	}

	clearWorkflowCaches(userID, workflowID)

	return workflow, nil
}

func DeleteWorkflow(
	ctx context.Context,
	userID string,
	workflowID string,
) error {

	err := DeleteWorkflowQuery(
		ctx,
		userID,
		workflowID,
	)

	if err != nil {
		return err
	}

	clearWorkflowCaches(userID, workflowID)

	return nil
}

func DebugListAllWorkflows(
	ctx context.Context,
) ([]map[string]interface{}, error) {
	return DebugListAllWorkflowsQuery(ctx)
}
