package agents

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Repository struct {
	db *pgxpool.Pool
}

func NewRepository(db *pgxpool.Pool) *Repository {
	return &Repository{
		db: db,
	}
}

func encodeJSONB(value any, fallback string) []byte {
	if value == nil {
		return []byte(fallback)
	}

	encoded, err := json.Marshal(value)
	if err != nil {
		return []byte(fallback)
	}

	return encoded
}

func decodeJSONB(raw []byte, target any) error {
	if len(raw) == 0 {
		return nil
	}

	return json.Unmarshal(raw, target)
}

func deriveStatus(enabled bool, revoked bool) string {
	switch {
	case revoked:
		return "revoked"
	case enabled:
		return "online"
	default:
		return "offline"
	}
}

func (repo *Repository) Create(
	ctx context.Context,
	runnerID string,
	req CreateAgentDTO,
) (*Agent, error) {
	name := strings.TrimSpace(req.Name)
	description := strings.TrimSpace(req.Description)
	agentType := strings.TrimSpace(req.Type)
	if agentType == "" {
		agentType = "agent"
	}
	enabled := true
	if req.Enabled != nil {
		enabled = *req.Enabled
	}
	status := deriveStatus(enabled, false)

	var agent Agent

	fmt.Printf("Capabilities: %s\n", encodeJSONB(req.Capabilities, "[]"))
	fmt.Printf("Metadata: %s\n", encodeJSONB(req.Metadata, "{}"))

	var runnerUUID string
	err := repo.db.QueryRow(ctx, "SELECT id FROM runners WHERE name = $1 OR id::text = $1 LIMIT 1", runnerID).Scan(&runnerUUID)
	if err != nil {
		return nil, fmt.Errorf("invalid runner: %w", err)
	}

	err = repo.db.QueryRow(
		ctx,
		`
		INSERT INTO agents (
			runner_id,
			name,
			description,
			type,
			status,
			enabled,
			capabilities,
			metadata
		)
		VALUES (
			$1,
			$2,
			$3,
			$4,
			$5,
			$6,
			$7::jsonb,
			$8::jsonb
		)
		RETURNING
			id,
			runner_id,
			name,
			description,
			type,
			status,
			enabled,
			capabilities,
			metadata,
			created_at,
			updated_at
		`,
		runnerUUID,
		name,
		description,
		agentType,
		status,
		enabled,
		string(encodeJSONB(req.Capabilities, "[]")),
		string(encodeJSONB(req.Metadata, "{}")),
	).Scan(
		&agent.ID,
		&agent.RunnerID,
		&agent.Name,
		&agent.Description,
		&agent.Type,
		&agent.Status,
		&agent.Enabled,
		&agent.Capabilities,
		&agent.Metadata,
		&agent.CreatedAt,
		&agent.UpdatedAt,
	)

	if err != nil {
		return nil, fmt.Errorf("create agent: %w", err)
	}

	return &agent, nil
}

func (repo *Repository) List(
	ctx context.Context,
	runnerID string,
) ([]Agent, error) {

	rows, err := repo.db.Query(
		ctx,
		`
		SELECT
			id,
			runner_id,
			name,
			description,
			type,
			status,
			enabled,
			capabilities,
			metadata,
			created_at,
			updated_at
		FROM agents
		WHERE runner_id = $1
		ORDER BY created_at DESC
		`,
		runnerID,
	)

	if err != nil {
		return nil, err
	}

	defer rows.Close()

	var agents []Agent

	for rows.Next() {
		var agent Agent
		var capabilitiesRaw []byte
		var metadataRaw []byte

		err := rows.Scan(
			&agent.ID,
			&agent.RunnerID,
			&agent.Name,
			&agent.Description,
			&agent.Type,
			&agent.Status,
			&agent.Enabled,
			&capabilitiesRaw,
			&metadataRaw,
			&agent.CreatedAt,
			&agent.UpdatedAt,
		)

		if err != nil {
			return nil, err
		}

		if err := decodeJSONB(capabilitiesRaw, &agent.Capabilities); err != nil {
			return nil, err
		}

		if err := decodeJSONB(metadataRaw, &agent.Metadata); err != nil {
			return nil, err
		}

		if agent.Status == "" {
			agent.Status = deriveStatus(agent.Enabled, false)
		}

		agents = append(agents, agent)
	}

	return agents, rows.Err()
}

func (repo *Repository) Get(
	ctx context.Context,
	runnerID string,
	id string,
) (*Agent, error) {

	var agent Agent
	var capabilitiesRaw []byte
	var metadataRaw []byte

	err := repo.db.QueryRow(
		ctx,
		`
		SELECT
			id,
			runner_id,
			name,
			description,
			type,
			status,
			enabled,
			capabilities,
			metadata,
			created_at,
			updated_at
		FROM agents
		WHERE id = $1
		AND runner_id = $2
		`,
		id,
		runnerID,
	).Scan(
		&agent.ID,
		&agent.RunnerID,
		&agent.Name,
		&agent.Description,
		&agent.Type,
		&agent.Status,
		&agent.Enabled,
		&capabilitiesRaw,
		&metadataRaw,
		&agent.CreatedAt,
		&agent.UpdatedAt,
	)

	if err != nil {
		if err == pgx.ErrNoRows {
			return nil, nil
		}

		return nil, err
	}

	if err := decodeJSONB(capabilitiesRaw, &agent.Capabilities); err != nil {
		return nil, err
	}

	if err := decodeJSONB(metadataRaw, &agent.Metadata); err != nil {
		return nil, err
	}

	if agent.Status == "" {
		agent.Status = deriveStatus(agent.Enabled, false)
	}

	return &agent, nil
}

func (repo *Repository) Update(
	ctx context.Context,
	runnerID string,
	id string,
	req UpdateAgentDTO,
) (*Agent, error) {

	var agent Agent
	var capabilitiesRaw []byte
	var metadataRaw []byte

	err := repo.db.QueryRow(
		ctx,
		`
		UPDATE agents
		SET
			name = COALESCE($3, name),
			description = COALESCE($4, description),
			enabled = COALESCE($5, enabled),
			status = CASE
				WHEN $5 IS NULL THEN status
				WHEN $5 THEN 'online'
				ELSE 'offline'
			END,
			updated_at = NOW()
		WHERE id = $1
		AND runner_id = $2
		RETURNING
			id,
			runner_id,
			name,
			description,
			type,
			status,
			enabled,
			capabilities,
			metadata,
			created_at,
			updated_at
		`,
		id,
		runnerID,
		req.Name,
		req.Description,
		req.Enabled,
	).Scan(
		&agent.ID,
		&agent.RunnerID,
		&agent.Name,
		&agent.Description,
		&agent.Type,
		&agent.Status,
		&agent.Enabled,
		&capabilitiesRaw,
		&metadataRaw,
		&agent.CreatedAt,
		&agent.UpdatedAt,
	)

	if err != nil {
		if err == pgx.ErrNoRows {
			return nil, nil
		}

		return nil, err
	}

	if err := decodeJSONB(capabilitiesRaw, &agent.Capabilities); err != nil {
		return nil, err
	}

	if err := decodeJSONB(metadataRaw, &agent.Metadata); err != nil {
		return nil, err
	}

	if agent.Status == "" {
		agent.Status = deriveStatus(agent.Enabled, false)
	}

	return &agent, nil
}

func (repo *Repository) Delete(
	ctx context.Context,
	runnerID string,
	id string,
) error {

	cmd, err := repo.db.Exec(
		ctx,
		`
		DELETE FROM agents
		WHERE id = $1
		AND runner_id = $2
		`,
		id,
		runnerID,
	)

	if err != nil {
		return err
	}

	if cmd.RowsAffected() == 0 {
		return pgx.ErrNoRows
	}

	return nil
}
