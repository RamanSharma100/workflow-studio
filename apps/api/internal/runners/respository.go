package runners

import (
	"context"
	"fmt"
	"server/db"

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
