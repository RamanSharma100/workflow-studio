package auth

import "time"

type UserMetadata struct {
	FullName     string `json:"full_name,omitempty"`
	DisplayName  string `json:"display_name,omitempty"`
	Organization string `json:"organization,omitempty"`
}

type UserDTO struct {
	ID           string       `json:"id"`
	Email        string       `json:"email"`
	UserMetadata UserMetadata `json:"user_metadata"`
	CreatedAt    time.Time    `json:"created_at"`
}

type SessionDTO struct {
	AccessToken  string   `json:"access_token"`
	RefreshToken string   `json:"refresh_token"`
	TokenType    string   `json:"token_type"`
	ExpiresAt    int64    `json:"expires_at"`
	User         *UserDTO `json:"user"`
}

type AuthResponse struct {
	User    *UserDTO    `json:"user"`
	Session *SessionDTO `json:"session"`
}

type SignupRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
	Name     string `json:"name,omitempty"`
}

type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type RefreshRequest struct {
	RefreshToken string `json:"refresh_token"`
}

type ForgotPasswordRequest struct {
	Email string `json:"email"`
}

type ResetPasswordRequest struct {
	Token    string `json:"token,omitempty"`
	Password string `json:"password"`
}

type UpdateProfileRequest struct {
	FullName     string `json:"full_name"`
	DisplayName  string `json:"display_name"`
	Organization string `json:"organization"`
}

type ChangePasswordRequest struct {
	Password string `json:"password"`
}
