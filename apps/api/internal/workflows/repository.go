package workflows

import (
	"context"
	"crypto/rand"
	"encoding/json"
	"fmt"
	"strings"

	"server/db"

	"github.com/jackc/pgx/v5"
)

type parsedNode struct {
	ID       string
	Type     string
	Name     string
	Config   string
	Position *string
}

type parsedEdge struct {
	ID           string
	SourceNodeID string
	TargetNodeID string
	SourceHandle *string
	TargetHandle *string
}

func parseOrGenerateUUID(s string) string {
	if len(s) == 36 && strings.Count(s, "-") == 4 {
		return s
	}
	b := make([]byte, 16)
	_, _ = rand.Read(b)
	b[6] = (b[6] & 0x0f) | 0x40
	b[8] = (b[8] & 0x3f) | 0x80
	return fmt.Sprintf("%x-%x-%x-%x-%x", b[0:4], b[4:6], b[6:8], b[8:10], b[10:])
}

func parseNodesAndEdges(workflowID string, data []interface{}) ([]parsedNode, []parsedEdge) {
	if len(data) == 0 {
		return nil, nil
	}

	var dataObj map[string]interface{}
	switch item := data[0].(type) {
	case map[string]interface{}:
		dataObj = item
	case string:
		_ = json.Unmarshal([]byte(item), &dataObj)
	}

	if dataObj == nil {
		b, err := json.Marshal(data[0])
		if err == nil {
			_ = json.Unmarshal(b, &dataObj)
		}
	}

	if dataObj == nil {
		return nil, nil
	}

	var nodes []parsedNode
	var edges []parsedEdge
	validNodeIDs := make(map[string]bool)
	idMap := make(map[string]string)
	seenEdgeIDs := make(map[string]bool)

	mapNodeID := func(raw string) string {
		if raw != "" {
			if mapped, ok := idMap[raw]; ok {
				return mapped
			}
		}
		mapped := parseOrGenerateUUID(raw)
		if raw != "" {
			idMap[raw] = mapped
		}
		return mapped
	}

	// Extract steps/nodes
	if rawSteps, ok := dataObj["steps"].([]interface{}); ok {
		for _, rawStep := range rawSteps {
			stepMap, ok := rawStep.(map[string]interface{})
			if !ok {
				continue
			}

			idStr, _ := stepMap["id"].(string)
			nodeID := mapNodeID(idStr)
			if validNodeIDs[nodeID] {
				continue
			}
			validNodeIDs[nodeID] = true
			stepMap["id"] = nodeID

			nodeType := "step"
			if domain, ok := stepMap["domain"].(string); ok && domain != "" {
				nodeType = domain
			} else if action, ok := stepMap["action"].(string); ok && action != "" {
				nodeType = action
			} else if typ, ok := stepMap["type"].(string); ok && typ != "" {
				nodeType = typ
			}

			nodeName := ""
			if title, ok := stepMap["title"].(string); ok && title != "" {
				nodeName = title
			} else if name, ok := stepMap["name"].(string); ok && name != "" {
				nodeName = name
			}

			var posStr *string
			if pos, exists := stepMap["position"]; exists && pos != nil {
				if posBytes, err := json.Marshal(pos); err == nil && len(posBytes) > 0 {
					s := string(posBytes)
					posStr = &s
				}
			}

			configBytes, err := json.Marshal(stepMap)
			configStr := "{}"
			if err == nil && len(configBytes) > 0 {
				configStr = string(configBytes)
			}

			nodes = append(nodes, parsedNode{
				ID:       nodeID,
				Type:     nodeType,
				Name:     nodeName,
				Config:   configStr,
				Position: posStr,
			})
		}
	}

	// Extract edges
	if rawEdges, ok := dataObj["edges"].([]interface{}); ok {
		for _, rawEdge := range rawEdges {
			edgeMap, ok := rawEdge.(map[string]interface{})
			if !ok {
				continue
			}

			edgeIDStr, _ := edgeMap["id"].(string)
			edgeID := parseOrGenerateUUID(edgeIDStr)
			for seenEdgeIDs[edgeID] {
				edgeID = parseOrGenerateUUID("")
			}

			srcID, _ := edgeMap["source"].(string)
			if srcID == "" {
				srcID, _ = edgeMap["source_node_id"].(string)
			}
			srcID = mapNodeID(srcID)

			tgtID, _ := edgeMap["target"].(string)
			if tgtID == "" {
				tgtID, _ = edgeMap["target_node_id"].(string)
			}
			tgtID = mapNodeID(tgtID)

			if !validNodeIDs[srcID] || !validNodeIDs[tgtID] {
				continue
			}
			seenEdgeIDs[edgeID] = true

			var srcHandlePtr *string
			if srcH, ok := edgeMap["sourceHandle"].(string); ok && srcH != "" {
				srcHandlePtr = &srcH
			} else if srcH, ok := edgeMap["source_handle"].(string); ok && srcH != "" {
				srcHandlePtr = &srcH
			}

			var tgtHandlePtr *string
			if tgtH, ok := edgeMap["targetHandle"].(string); ok && tgtH != "" {
				tgtHandlePtr = &tgtH
			} else if tgtH, ok := edgeMap["target_handle"].(string); ok && tgtH != "" {
				tgtHandlePtr = &tgtH
			}

			edges = append(edges, parsedEdge{
				ID:           edgeID,
				SourceNodeID: srcID,
				TargetNodeID: tgtID,
				SourceHandle: srcHandlePtr,
				TargetHandle: tgtHandlePtr,
			})
		}
	}

	return nodes, edges
}

func CreateWorkflowQuery(
	ctx context.Context,
	userID string,
	req CreateWorkflowRequest,
) (*Workflow, error) {

	tx, err := db.Pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)

	workflow := &Workflow{
		UserID:      userID,
		Name:        req.Name,
		Description: req.Description,
		Data:        req.Data,
	}

	var dataStrings []string
	if req.Data != nil {
		dataStrings = make([]string, len(req.Data))
		for i, item := range req.Data {
			b, err := json.Marshal(item)
			if err != nil {
				return nil, err
			}
			dataStrings[i] = string(b)
		}
	}

	err = tx.QueryRow(
		ctx,
		`
		INSERT INTO workflows (
			name,
			description,
			user_id,
			data
		)
		VALUES ($1, $2, $3, $4::jsonb[])
		RETURNING
			id,
			created_at,
			updated_at,
			last_run_at,
			last_run_status
		`,
		workflow.Name,
		workflow.Description,
		workflow.UserID,
		dataStrings,
	).Scan(
		&workflow.ID,
		&workflow.CreatedAt,
		&workflow.UpdatedAt,
		&workflow.LastRunAt,
		&workflow.LastRunStatus,
	)

	if err != nil {
		return nil, err
	}

	if req.Data != nil {
		nodes, edges := parseNodesAndEdges(workflow.ID, req.Data)

		for _, node := range nodes {
			_, err = tx.Exec(
				ctx,
				`INSERT INTO workflow_nodes (id, workflow_id, type, name, config, position) VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb)`,
				node.ID,
				workflow.ID,
				node.Type,
				node.Name,
				node.Config,
				node.Position,
			)
			if err != nil {
				return nil, err
			}
		}

		for _, edge := range edges {
			_, err = tx.Exec(
				ctx,
				`INSERT INTO workflow_edges (id, workflow_id, source_node_id, target_node_id, source_handle, target_handle) VALUES ($1, $2, $3, $4, $5, $6)`,
				edge.ID,
				workflow.ID,
				edge.SourceNodeID,
				edge.TargetNodeID,
				edge.SourceHandle,
				edge.TargetHandle,
			)
			if err != nil {
				return nil, err
			}
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}

	return workflow, nil
}

type NodeAnalyticsItem struct {
	Type  string `json:"type"`
	Count int    `json:"count"`
}

func GetNodeAnalyticsQuery(
	ctx context.Context,
	userID string,
) ([]NodeAnalyticsItem, error) {

	rows, err := db.Pool.Query(
		ctx,
		`
		SELECT wn.type, COUNT(*) as count
		FROM workflow_nodes wn
		JOIN workflows w ON wn.workflow_id = w.id
		WHERE w.user_id = $1
		GROUP BY wn.type
		ORDER BY count DESC
		`,
		userID,
	)

	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var results []NodeAnalyticsItem
	for rows.Next() {
		var item NodeAnalyticsItem
		if err := rows.Scan(&item.Type, &item.Count); err == nil {
			results = append(results, item)
		}
	}

	if results == nil {
		results = []NodeAnalyticsItem{}
	}

	return results, nil
}

func ListWorkflowQuery(
	ctx context.Context,
	userID string,
	nodeType string,
) ([]Workflow, error) {

	var rows pgx.Rows
	var err error

	if nodeType != "" {
		rows, err = db.Pool.Query(
			ctx,
			`
			SELECT DISTINCT
				w.id,
				w.user_id,
				w.name,
				w.description,
				w.data,
				w.created_at,
				w.updated_at,
				w.last_run_at,
				w.last_run_status
			FROM workflows w
			JOIN workflow_nodes wn ON w.id = wn.workflow_id
			WHERE w.user_id = $1
			AND wn.type = $2
			ORDER BY w.created_at DESC
			`,
			userID,
			nodeType,
		)
	} else {
		rows, err = db.Pool.Query(
			ctx,
			`
			SELECT
				id,
				user_id,
				name,
				description,
				data,
				created_at,
				updated_at,
				last_run_at,
				last_run_status
			FROM workflows
			WHERE user_id = $1
			ORDER BY created_at DESC
			`,
			userID,
		)
	}

	if err != nil {
		return nil, err
	}

	defer rows.Close()

	var workflows []Workflow

	for rows.Next() {

		var workflow Workflow
		var description *string
		var data []interface{}

		err := rows.Scan(
			&workflow.ID,
			&workflow.UserID,
			&workflow.Name,
			&description,
			&data,
			&workflow.CreatedAt,
			&workflow.UpdatedAt,
			&workflow.LastRunAt,
			&workflow.LastRunStatus,
		)

		if err != nil {
			continue
		}

		if description != nil {
			workflow.Description = *description
		}

		workflow.Data = data

		workflows = append(workflows, workflow)
	}

	if workflows == nil {
		workflows = []Workflow{}
	}

	return workflows, nil
}


func GetWorkflowQuery(
	ctx context.Context,
	userID string,
	workflowID string,
) (*Workflow, error) {

	var workflow Workflow
	var description *string
	var data []interface{}

	err := db.Pool.QueryRow(
		ctx,
		`
		SELECT
			id,
			user_id,
			name,
			description,
			data,
			created_at,
			updated_at,
			last_run_at,
			last_run_status
		FROM workflows
		WHERE id = $1
		AND user_id = $2
		`,
		workflowID,
		userID,
	).Scan(
		&workflow.ID,
		&workflow.UserID,
		&workflow.Name,
		&description,
		&data,
		&workflow.CreatedAt,
		&workflow.UpdatedAt,
		&workflow.LastRunAt,
		&workflow.LastRunStatus,
	)

	if err != nil {
		return nil, err
	}

	if description != nil {
		workflow.Description = *description
	}

	// Join / query workflow_nodes and workflow_edges for normalized workflow graph
	nodesRows, err := db.Pool.Query(
		ctx,
		`SELECT id, type, name, config, position FROM workflow_nodes WHERE workflow_id = $1 ORDER BY created_at ASC`,
		workflowID,
	)
	if err == nil {
		defer nodesRows.Close()

		var steps []map[string]interface{}
		for nodesRows.Next() {
			var nID, nType string
			var nName *string
			var nConfig, nPos []byte

			if err := nodesRows.Scan(&nID, &nType, &nName, &nConfig, &nPos); err == nil {
				step := make(map[string]interface{})
				if len(nConfig) > 0 {
					_ = json.Unmarshal(nConfig, &step)
				}
				step["id"] = nID
				if nType != "" {
					step["domain"] = nType
				}
				if nName != nil && *nName != "" {
					step["title"] = *nName
				}
				if len(nPos) > 0 {
					var posObj interface{}
					if json.Unmarshal(nPos, &posObj) == nil {
						step["position"] = posObj
					}
				}
				steps = append(steps, step)
			}
		}

		if len(steps) > 0 {
			edgesRows, err := db.Pool.Query(
				ctx,
				`SELECT id, source_node_id, target_node_id, source_handle, target_handle FROM workflow_edges WHERE workflow_id = $1 ORDER BY created_at ASC`,
				workflowID,
			)
			var edges []map[string]interface{}
			if err == nil {
				defer edgesRows.Close()
				for edgesRows.Next() {
					var eID, srcID, tgtID string
					var srcH, tgtH *string
					if err := edgesRows.Scan(&eID, &srcID, &tgtID, &srcH, &tgtH); err == nil {
						edge := map[string]interface{}{
							"id":     eID,
							"source": srcID,
							"target": tgtID,
						}
						if srcH != nil {
							edge["sourceHandle"] = *srcH
						}
						if tgtH != nil {
							edge["targetHandle"] = *tgtH
						}
						edges = append(edges, edge)
					}
				}
			}

			dataObj := make(map[string]interface{})
			if len(data) > 0 {
				if existingObj, ok := data[0].(map[string]interface{}); ok {
					for k, v := range existingObj {
						dataObj[k] = v
					}
				}
			}
			dataObj["steps"] = steps
			dataObj["edges"] = edges
			data = []interface{}{dataObj}
		}
	}

	workflow.Data = data

	return &workflow, nil
}

func UpdateWorkflowQuery(
	ctx context.Context,
	userID string,
	workflowID string,
	req UpdateWorkflowRequest,
) (*Workflow, error) {

	tx, err := db.Pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)

	var workflow Workflow
	var description *string
	var data []interface{}

	var dataStringsArg interface{}
	if req.Data != nil {
		dataStrings := make([]string, len(*req.Data))
		for i, item := range *req.Data {
			b, err := json.Marshal(item)
			if err != nil {
				return nil, err
			}
			dataStrings[i] = string(b)
		}
		dataStringsArg = dataStrings
	}

	err = tx.QueryRow(
		ctx,
		`
		UPDATE workflows
		SET
			name = COALESCE($1, name),
			description = COALESCE($2, description),
			data = COALESCE($3::jsonb[], data),
			last_run_status = COALESCE($4, last_run_status),
			last_run_at = CASE
				WHEN $4 IS NOT NULL THEN NOW()
				ELSE last_run_at
			END,
			updated_at = NOW()
		WHERE id = $5
		AND user_id = $6
		RETURNING
			id,
			user_id,
			name,
			description,
			data,
			created_at,
			updated_at,
			last_run_at,
			last_run_status
		`,
		req.Name,
		req.Description,
		dataStringsArg,
		req.LastRunStatus,
		workflowID,
		userID,
	).Scan(
		&workflow.ID,
		&workflow.UserID,
		&workflow.Name,
		&description,
		&data,
		&workflow.CreatedAt,
		&workflow.UpdatedAt,
		&workflow.LastRunAt,
		&workflow.LastRunStatus,
	)

	if err != nil {
		return nil, err
	}

	if description != nil {
		workflow.Description = *description
	}
	workflow.Data = data

	if req.Data != nil {
		// 1. Clear existing nodes/edges for the workflow_id in transaction
		_, err = tx.Exec(ctx, `DELETE FROM workflow_edges WHERE workflow_id = $1`, workflowID)
		if err != nil {
			return nil, err
		}
		_, err = tx.Exec(ctx, `DELETE FROM workflow_nodes WHERE workflow_id = $1`, workflowID)
		if err != nil {
			return nil, err
		}

		// 2. Parse nodes and edges from req.Data
		nodes, edges := parseNodesAndEdges(workflowID, *req.Data)

		// 3. Batch insert new workflow_nodes
		for _, node := range nodes {
			_, err = tx.Exec(
				ctx,
				`INSERT INTO workflow_nodes (id, workflow_id, type, name, config, position) VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb)`,
				node.ID,
				workflowID,
				node.Type,
				node.Name,
				node.Config,
				node.Position,
			)
			if err != nil {
				return nil, err
			}
		}

		// 4. Batch insert new workflow_edges
		for _, edge := range edges {
			_, err = tx.Exec(
				ctx,
				`INSERT INTO workflow_edges (id, workflow_id, source_node_id, target_node_id, source_handle, target_handle) VALUES ($1, $2, $3, $4, $5, $6)`,
				edge.ID,
				workflowID,
				edge.SourceNodeID,
				edge.TargetNodeID,
				edge.SourceHandle,
				edge.TargetHandle,
			)
			if err != nil {
				return nil, err
			}
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}

	return &workflow, nil
}

func DeleteWorkflowQuery(
	ctx context.Context,
	userID string,
	workflowID string,
) error {

	ct, err := db.Pool.Exec(
		ctx,
		`
		DELETE FROM workflows
		WHERE id = $1
		AND user_id = $2
		`,
		workflowID,
		userID,
	)

	if err != nil {
		return err
	}

	if ct.RowsAffected() == 0 {
		return pgx.ErrNoRows
	}

	return nil
}

func DebugListAllWorkflowsQuery(
	ctx context.Context,
) ([]map[string]interface{}, error) {

	rows, err := db.Pool.Query(
		ctx,
		`
		SELECT
			id,
			user_id,
			name,
			description
		FROM workflows
		`,
	)

	if err != nil {
		return nil, err
	}

	defer rows.Close()

	var results []map[string]interface{}

	for rows.Next() {

		var id string
		var userID string
		var name string
		var description *string

		rows.Scan(
			&id,
			&userID,
			&name,
			&description,
		)

		results = append(
			results,
			map[string]interface{}{
				"id":          id,
				"user_id":     userID,
				"name":        name,
				"description": description,
			},
		)
	}

	return results, nil
}
