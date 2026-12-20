package routes_auth

import (
	"net/http"
	"server/db"
	"server/internal/auth"
	"server/middleware"

	"github.com/gorilla/mux"
)

func RegisterRoutes(api *mux.Router) {
	repo := auth.NewRepository(db.Pool)
	svc := auth.NewService(repo)
	handler := auth.NewHandler(svc)

	router := api.PathPrefix("/auth").Subrouter()
	router.HandleFunc("/signup", handler.Signup).Methods(http.MethodPost)
	router.HandleFunc("/login", handler.Login).Methods(http.MethodPost)
	router.HandleFunc("/refresh", handler.Refresh).Methods(http.MethodPost)
	router.HandleFunc("/forgot-password", handler.ForgotPassword).Methods(http.MethodPost)
	router.HandleFunc("/reset-password", handler.ResetPassword).Methods(http.MethodPost)
	router.HandleFunc("/public-key", handler.PublicKey).Methods(http.MethodGet)

	protected := router.PathPrefix("").Subrouter()
	protected.Use(middleware.ValidateUserToken(db.Pool))
	protected.HandleFunc("/me", handler.Me).Methods(http.MethodGet)
	protected.HandleFunc("/profile", handler.UpdateProfile).Methods(http.MethodPatch)
	protected.HandleFunc("/change-password", handler.ChangePassword).Methods(http.MethodPost)
}
