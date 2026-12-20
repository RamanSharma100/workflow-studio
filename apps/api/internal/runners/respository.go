package runners

import (
	"context"
	"errors"
	"fmt"
	"server/db"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Repository struct {
	db *pgxpool.Pool
}

func NewRepository(db *pgxpool.Pool) *Repository {
	return &Repository{
		db,
	}
}

func (repo *Repository) SetOnline(runnerId string) error {
	_, err := repo.db.Exec(context.Background(), `UPDATE runners
		SET status = 'online', last_seen_at = NOW() WHERE name = $1`, runnerId)

	if err != nil {
		return fmt.Errorf("failed to set runner online: %w", err)
	}

	return nil
}

func (repo *Repository) SetOffline(runnerID string) error {
	_, err := repo.db.Exec(context.Background(), `UPDATE runners
		SET status = 'offline', last_seen_at = NOW() WHERE name = $1`, runnerID)

	if err != nil {
		return fmt.Errorf("failed to set runner offline: %w", err)
	}

	return nil
}

func UpdateRunnerStatus(runnerID string, status string) error {
	_, err := db.Pool.Exec(
		context.Background(),
		`
		UPDATE runners
		SET status = $1,
		    last_seen_at = NOW()
		WHERE name = $2
		`,
		status,
		runnerID,
	)

	return err
}

func (repo *Repository) FindRunner(
	ctx context.Context,
	runnerID string,
	userID string,
) (string, error) {

	var existingRunnerID string

	err := repo.db.QueryRow(
		ctx,
		`
		SELECT name
		FROM runners
		WHERE name = $1
		AND user_id = $2
		LIMIT 1
		`,
		runnerID,
		userID,
	).Scan(&existingRunnerID)

	if err != nil {

		if errors.Is(err, pgx.ErrNoRows) {
			return "", nil
		}

		return "", err
	}

	return existingRunnerID, nil
}

func (repo *Repository) FindActiveRunnerToken(
	ctx context.Context,
	runnerID string,
) (string, error) {

	var token string

	err := repo.db.QueryRow(
		ctx,
		`
		SELECT token_hash
		FROM runners
		WHERE name = $1
		AND active = true
		AND revoked = false
		`,
		runnerID,
	).Scan(&token)

	if err != nil {

		if errors.Is(err, pgx.ErrNoRows) {
			return "", nil
		}

		return "", err
	}

	return token, nil
}

func (repo *Repository) FindFreshRunnerToken(
	ctx context.Context,
	runnerID string,
	since time.Time,
) (string, error) {
	if repo.db == nil || runnerID == "" {
		return "", nil
	}

	var token string
	err := repo.db.QueryRow(
		ctx,
		`
		SELECT token_hash
		FROM runners
		WHERE name = $1
		  AND active = true
		  AND revoked = false
		  AND updated_at >= $2
		  AND expires_at > NOW()
		LIMIT 1
		`,
		runnerID,
		since,
	).Scan(&token)

	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return "", nil
		}
		return "", err
	}

	return token, nil
}

func (repo *Repository) CreateRunner(
	ctx context.Context,
	runnerID string,
	userID string,
	accessToken string,
	refreshToken string,
	expiresAt time.Time,
) error {

	_, err := repo.db.Exec(
		ctx,
		`
		INSERT INTO runners (
			name,
			user_id,
			token_hash,
			refresh_token,
			expires_at,
			active,
			revoked,
			last_seen_at,
			status
		)
		VALUES (
			$1,
			$2,
			$3,
			$4,
			$5,
			true,
			false,
			NOW(),
			'online'
		)
		`,
		runnerID,
		userID,
		accessToken,
		refreshToken,
		expiresAt,
	)

	return err
}

func (repo *Repository) UpdateRunnerTokens(
	ctx context.Context,
	runnerID string,
	accessToken string,
	refreshToken string,
	expiresAt time.Time,
) error {

	_, err := repo.db.Exec(
		ctx,
		`
		UPDATE runners
		SET token_hash = $1,
		    refresh_token = $2,
		    expires_at = $3,
		    active = true,
		    revoked = false,
		    updated_at = NOW(),
		    last_seen_at = NOW(),
		    status = 'online'
		WHERE name = $4
		`,
		accessToken,
		refreshToken,
		expiresAt,
		runnerID,
	)

	return err
}

func (repo *Repository) ListRunners(ctx context.Context, userID string) ([]RunnerDTO, error) {
	rows, err := repo.db.Query(ctx, `
		SELECT
			id,
			COALESCE(name, ''),
			COALESCE(status, 'offline'),
			COALESCE(os, '{}'),
			COALESCE(last_seen_at, created_at, NOW()),
			runner_meta
		FROM runners
		WHERE user_id = $1
		ORDER BY created_at DESC
	`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	list := make([]RunnerDTO, 0)
	for rows.Next() {
		var r RunnerDTO
		var lastSeen time.Time
		var meta *map[string]interface{}
		var osList []string

		err := rows.Scan(&r.ID, &r.Name, &r.Status, &osList, &lastSeen, &meta)
		if err != nil {
			return nil, err
		}
		r.LastSeenAt = lastSeen
		r.OS = osList
		if meta != nil {
			r.Meta = *meta
		} else {
			r.Meta = make(map[string]interface{})
		}
		list = append(list, r)
	}

	return list, nil
}
