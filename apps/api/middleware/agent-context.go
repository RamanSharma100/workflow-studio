package middleware

import (
	"context"
	"net/http"

	"github.com/jackc/pgx/v5/pgxpool"
)

func getAgentID(ctx context.Context, db *pgxpool.Pool, userID string) (string, string, error) {
	var runnerName string
	var runnerUUID string

	err := db.QueryRow(ctx,
		`SELECT name, id FROM runners WHERE user_id=$1 LIMIT 1`,
		userID,
	).Scan(&runnerName, &runnerUUID)

	return runnerName, runnerUUID, err
}

func AttachRunnerContext(db *pgxpool.Pool) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {

			userID, ok := r.Context().Value(UserIDKey).(string)
			if !ok {
				next.ServeHTTP(w, r)
				return
			}

			runnerID, runnerUUID, err := getAgentID(r.Context(), db, userID)

			if err == nil && runnerID != "" && runnerUUID != "" {
				ctx := r.Context()
				ctx = context.WithValue(ctx, RunnerIDKey, runnerID)
				ctx = context.WithValue(ctx, RunnerUUIDKey, runnerUUID)
				r = r.WithContext(ctx)
			}

			next.ServeHTTP(w, r)
		})
	}
}
