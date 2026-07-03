package agents

import (
	"context"
	"fmt"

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

func (repo *Repository) Create(
	ctx context.Context,
	RunnerID string,
	req CreateAgentDTO,
) (*Agent, error) {

	var agent Agent

	err := repo.db.QueryRow(
		ctx,
		`
		INSERT INTO agents (
			user_id,
			name,
			os
		)
		VALUES (
			$1,
			$2,
			$3
		)
		RETURNING
			id,
			user_id,
			name,
			os,
			active,
			revoked,
			token_hash,
			refresh_token,
			expires_at,
			created_at,
			updated_at
		`,
		RunnerID,
		req.Name,
		req.OS,
	).Scan(
		&agent.ID,
		&agent.RunnerID,
		&agent.Name,
		&agent.OS,
		&agent.Active,
		&agent.Revoked,
		&agent.TokenHash,
		&agent.RefreshToken,
		&agent.ExpiresAt,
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
			os,
			active,
			revoked,
			token_hash,
			refresh_token,
			expires_at,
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

		err := rows.Scan(
			&agent.ID,
			&agent.RunnerID,
			&agent.Name,
			&agent.OS,
			&agent.Active,
			&agent.Revoked,
			&agent.TokenHash,
			&agent.RefreshToken,
			&agent.ExpiresAt,
			&agent.CreatedAt,
			&agent.UpdatedAt,
		)

		if err != nil {
			return nil, err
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

	err := repo.db.QueryRow(
		ctx,
		`
		SELECT
			id,
			runner_id,
			name,
			os,
			active,
			revoked,
			token_hash,
			refresh_token,
			expires_at,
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
		&agent.OS,
		&agent.Active,
		&agent.Revoked,
		&agent.TokenHash,
		&agent.RefreshToken,
		&agent.ExpiresAt,
		&agent.CreatedAt,
		&agent.UpdatedAt,
	)

	if err != nil {

		if err == pgx.ErrNoRows {
			return nil, nil
		}

		return nil, err
	}

	return &agent, nil
}

func (repo *Repository) Update(
	ctx context.Context,
	RunnerID string,
	id string,
	req UpdateAgentDTO,
) (*Agent, error) {

	var agent Agent

	err := repo.db.QueryRow(
		ctx,
		`
		UPDATE agents
		SET
			name = COALESCE($3, name),
			os = COALESCE($4, os),
			active = COALESCE($5, active),
			updated_at = NOW()
		WHERE id = $1
		AND user_id = $2
		RETURNING
			id,
			user_id,
			name,
			os,
			active,
			revoked,
			token_hash,
			refresh_token,
			expires_at,
			created_at,
			updated_at
		`,
		id,
		RunnerID,
		req.Name,
		req.OS,
		req.Active,
	).Scan(
		&agent.ID,
		&agent.RunnerID,
		&agent.Name,
		&agent.OS,
		&agent.Active,
		&agent.Revoked,
		&agent.TokenHash,
		&agent.RefreshToken,
		&agent.ExpiresAt,
		&agent.CreatedAt,
		&agent.UpdatedAt,
	)

	if err != nil {

		if err == pgx.ErrNoRows {
			return nil, nil
		}

		return nil, err
	}

	return &agent, nil
}

func (repo *Repository) Delete(
	ctx context.Context,
	userID string,
	id string,
) error {

	cmd, err := repo.db.Exec(
		ctx,
		`
		DELETE FROM agents
		WHERE id = $1
		AND user_id = $2
		`,
		id,
		userID,
	)

	if err != nil {
		return err
	}

	if cmd.RowsAffected() == 0 {
		return pgx.ErrNoRows
	}

	return nil
}
