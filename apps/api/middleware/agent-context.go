package middleware

import (
	"context"
	"net/http"

	"github.com/jackc/pgx/v5/pgxpool"
)

func getAgentID(ctx context.Context, db *pgxpool.Pool, userID string) (string, error) {
	var agentID string

	err := db.QueryRow(ctx,
		`SELECT name FROM agents WHERE user_id=$1 AND revoked=false`,
		userID,
	).Scan(&agentID)

	return agentID, err
}

func AttachRunnerContext(db *pgxpool.Pool) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {

			userID, ok := r.Context().Value(UserIDKey).(string)
			if !ok {
				next.ServeHTTP(w, r)
				return
			}

			runnerID, err := getAgentID(r.Context(), db, userID)

			if err == nil && runnerID != "" {
				ctx := context.WithValue(r.Context(), RunnerIDKey, runnerID)
				ctx = context.WithValue(ctx, UserIDKey, userID)
				r = r.WithContext(ctx)
			}

			next.ServeHTTP(w, r)
		})
	}
}
