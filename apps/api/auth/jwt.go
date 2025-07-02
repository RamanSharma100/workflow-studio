package auth

import (
	"encoding/json"
	"net/http"
	"os"
	"strings"
)

type SupabaseUser struct {
	ID    string `json:"id"`
	Email string `json:"email"`
}

func JWTMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		token := strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")
		if token == "" {
			http.Error(w, "Missing token", http.StatusUnauthorized)
			return
		}

		req, _ := http.NewRequest("GET", os.Getenv("SUPABASE_URL")+"/auth/v1/user", nil)
		req.Header.Set("Authorization", "Bearer "+token)
		req.Header.Set("apikey", os.Getenv("SUPABASE_API_KEY"))

		res, err := http.DefaultClient.Do(req)
		if err != nil || res.StatusCode != http.StatusOK {
			http.Error(w, "Unauthorized", http.StatusUnauthorized)
			return
		}

		var user SupabaseUser
		if err := json.NewDecoder(res.Body).Decode(&user); err != nil {
			http.Error(w, "Invalid response", http.StatusInternalServerError)
			return
		}

		next.ServeHTTP(w, r)
	})
}
