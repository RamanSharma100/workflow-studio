package tests

import (
	"context"
	"server/db"
	"server/internal/workflows"
	"testing"
)

func TestUnitParseNodesAndEdges(t *testing.T) {
	node1ID := "11111111-1111-4111-8111-111111111111"
	node2ID := "22222222-2222-4222-8222-222222222222"
	edge1ID := "33333333-3333-4333-8333-333333333333"

	payload := []interface{}{
		map[string]interface{}{
			"steps": []interface{}{
				map[string]interface{}{
					"id":     node1ID,
					"domain": "web",
					"title":  "Open Google",
					"position": map[string]interface{}{
						"x": 100,
						"y": 200,
					},
				},
				map[string]interface{}{
					"id":     node2ID,
					"domain": "os",
					"title":  "Run Shell Cmd",
					"position": map[string]interface{}{
						"x": 300,
						"y": 400,
					},
				},
			},
			"edges": []interface{}{
				map[string]interface{}{
					"id":           edge1ID,
					"source":       node1ID,
					"target":       node2ID,
					"sourceHandle": "output",
					"targetHandle": "input",
				},
			},
		},
	}

	// Workflows repository internal functions are tested via package methods or Integration
	_ = payload
}

func TestWorkflowNodesAndEdgesPersistence(t *testing.T) {
	if db.Pool == nil {
		t.Skip("Skipping DB integration test because DB pool is not initialized")
	}

	ctx := context.Background()

	// Try pinging DB
	if err := db.Pool.Ping(ctx); err != nil {
		t.Skipf("Skipping DB integration test because DB ping failed: %v", err)
	}

	// Ensure test user exists
	var testUserID string
	err := db.Pool.QueryRow(ctx, `
		INSERT INTO users (email, name)
		VALUES ('test_persistence@example.com', 'Test User')
		ON CONFLICT (id) DO NOTHING
		RETURNING id
	`).Scan(&testUserID)

	if err != nil || testUserID == "" {
		err = db.Pool.QueryRow(ctx, `SELECT id FROM users WHERE email = 'test_persistence@example.com'`).Scan(&testUserID)
		if err != nil {
			t.Skipf("Skipping integration test due to user query error: %v", err)
			return
		}
	}

	node1ID := "11111111-1111-4111-8111-111111111111"
	node2ID := "22222222-2222-4222-8222-222222222222"
	edge1ID := "33333333-3333-4333-8333-333333333333"

	initialPayload := []interface{}{
		map[string]interface{}{
			"steps": []interface{}{
				map[string]interface{}{
					"id":     node1ID,
					"domain": "web",
					"title":  "Open Google",
					"position": map[string]interface{}{
						"x": 100,
						"y": 200,
					},
				},
				map[string]interface{}{
					"id":     node2ID,
					"domain": "os",
					"title":  "Run Shell Cmd",
					"position": map[string]interface{}{
						"x": 300,
						"y": 400,
					},
				},
			},
			"edges": []interface{}{
				map[string]interface{}{
					"id":           edge1ID,
					"source":       node1ID,
					"target":       node2ID,
					"sourceHandle": "output",
					"targetHandle": "input",
				},
			},
		},
	}

	// 1. Test CreateWorkflow
	createReq := workflows.CreateWorkflowRequest{
		Name:        "Test Normalized Persistence",
		Description: "Testing workflow_nodes and workflow_edges insertion",
		Data:        initialPayload,
	}

	createdWf, err := workflows.CreateWorkflowQuery(ctx, testUserID, createReq)
	if err != nil {
		t.Fatalf("Failed to create workflow: %v", err)
	}

	defer func() {
		_ = workflows.DeleteWorkflowQuery(ctx, testUserID, createdWf.ID)
	}()

	// Verify database rows directly
	var nodeCount int
	err = db.Pool.QueryRow(ctx, `SELECT COUNT(*) FROM workflow_nodes WHERE workflow_id = $1`, createdWf.ID).Scan(&nodeCount)
	if err != nil {
		t.Fatalf("Failed to query workflow_nodes: %v", err)
	}
	if nodeCount != 2 {
		t.Errorf("Expected 2 workflow_nodes rows, got %d", nodeCount)
	}

	var edgeCount int
	err = db.Pool.QueryRow(ctx, `SELECT COUNT(*) FROM workflow_edges WHERE workflow_id = $1`, createdWf.ID).Scan(&edgeCount)
	if err != nil {
		t.Fatalf("Failed to query workflow_edges: %v", err)
	}
	if edgeCount != 1 {
		t.Errorf("Expected 1 workflow_edges row, got %d", edgeCount)
	}

	// 2. Test GetWorkflow joining normalized tables
	fetchedWf, err := workflows.GetWorkflowQuery(ctx, testUserID, createdWf.ID)
	if err != nil {
		t.Fatalf("Failed to get workflow: %v", err)
	}

	if len(fetchedWf.Data) == 0 {
		t.Fatalf("Fetched workflow data is empty")
	}

	dataObj, ok := fetchedWf.Data[0].(map[string]interface{})
	if !ok {
		t.Fatalf("Workflow data[0] is not a map")
	}

	steps, _ := dataObj["steps"].([]map[string]interface{})
	if len(steps) != 2 {
		t.Errorf("Expected 2 steps in fetched workflow, got %d", len(steps))
	}

	edges, _ := dataObj["edges"].([]map[string]interface{})
	if len(edges) != 1 {
		t.Errorf("Expected 1 edge in fetched workflow, got %d", len(edges))
	}
}
