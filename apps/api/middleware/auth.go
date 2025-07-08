package middleware

import (
	"net/http"
	"strings"

	"github.com/jackc/pgx/v5"
)

func ValidateAgentToken(db *pgx.Conn, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		agentID := r.URL.Query().Get("agent_id")
		token := strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")

		var exists bool
		db.QueryRow(r.Context(), "select exists (select 1 from agents where id = $1 and token = $2)", agentID, token).Scan(&exists)

		if !exists {
			http.Error(w, "Unauthorized", http.StatusNotFound)
			return
		}

		next.ServeHTTP(w, r)
	})
}
