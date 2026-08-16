package workflows

import (
	"context"
	"encoding/json"

	"server/db"

	"github.com/jackc/pgx/v5"
)

func CreateWorkflowQuery(
	ctx context.Context,
	userID string,
	req CreateWorkflowRequest,
) (*Workflow, error) {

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

	err := db.Pool.QueryRow(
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

	return workflow, nil
}

func ListWorkflowQuery(
	ctx context.Context,
	userID string,
) ([]Workflow, error) {

	rows, err := db.Pool.Query(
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

	workflow.Data = data

	return &workflow, nil
}

func UpdateWorkflowQuery(
	ctx context.Context,
	userID string,
	workflowID string,
	req UpdateWorkflowRequest,
) (*Workflow, error) {

	var workflow Workflow
	var description *string
	var data []interface{}

	var dataStrings []string
	var dataStringsPtr *[]string
	if req.Data != nil {
		dataStrings = make([]string, len(*req.Data))
		for i, item := range *req.Data {
			b, err := json.Marshal(item)
			if err != nil {
				return nil, err
			}
			dataStrings[i] = string(b)
		}
		dataStringsPtr = &dataStrings
	}

	err := db.Pool.QueryRow(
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
		dataStringsPtr,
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
