package auth

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"log"
	"os"
	"strings"
	"time"

	"server/config"

	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"
)

const (
	accessTokenTTL  = 2 * time.Hour
	refreshTokenTTL = 14 * 24 * time.Hour
)

type Service struct {
	repo *Repository
}

func NewService(repo *Repository) *Service {
	return &Service{repo: repo}
}

func toUserDTO(rec *UserRecord) *UserDTO {
	meta := rec.Metadata
	if meta.FullName == "" && rec.Name != "" {
		meta.FullName = rec.Name
	}
	if meta.DisplayName == "" && rec.Name != "" {
		meta.DisplayName = rec.Name
	}
	return &UserDTO{
		ID:           rec.ID,
		Email:        rec.Email,
		UserMetadata: meta,
		CreatedAt:    rec.CreatedAt,
	}
}

func buildAuthResponse(rec *UserRecord) (*AuthResponse, error) {
	accessToken, exp, err := config.SignUserJWT(rec.ID, rec.Email, rec.Name, "access", accessTokenTTL)
	if err != nil {
		return nil, err
	}
	refreshToken, _, err := config.SignUserJWT(rec.ID, rec.Email, rec.Name, "refresh", refreshTokenTTL)
	if err != nil {
		return nil, err
	}

	userDTO := toUserDTO(rec)
	return &AuthResponse{
		User: userDTO,
		Session: &SessionDTO{
			AccessToken:  accessToken,
			RefreshToken: refreshToken,
			TokenType:    "bearer",
			ExpiresAt:    exp,
			User:         userDTO,
		},
	}, nil
}

func (s *Service) Signup(ctx context.Context, req SignupRequest) (*AuthResponse, error) {
	email := strings.ToLower(strings.TrimSpace(req.Email))
	if email == "" || !strings.Contains(email, "@") {
		return nil, errors.New("valid email is required")
	}
	if len(req.Password) < 8 {
		return nil, errors.New("password must be at least 8 characters")
	}

	name := strings.TrimSpace(req.Name)
	if name == "" {
		name = strings.Split(email, "@")[0]
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return nil, err
	}

	rec, err := s.repo.CreateUser(ctx, email, name, string(hash))
	if err != nil {
		return nil, err
	}

	return buildAuthResponse(rec)
}

func (s *Service) Login(ctx context.Context, req LoginRequest) (*AuthResponse, error) {
	email := strings.ToLower(strings.TrimSpace(req.Email))
	if email == "" || req.Password == "" {
		return nil, errors.New("email and password are required")
	}

	rec, err := s.repo.FindByEmail(ctx, email)
	if err != nil {
		return nil, errors.New("invalid email or password")
	}

	if err := bcrypt.CompareHashAndPassword([]byte(rec.PasswordHash), []byte(req.Password)); err != nil {
		return nil, errors.New("invalid email or password")
	}

	return buildAuthResponse(rec)
}

func (s *Service) Refresh(ctx context.Context, refreshToken string) (*AuthResponse, error) {
	if config.KeyFunc == nil {
		if err := config.InitRSAKeys(); err != nil {
			return nil, err
		}
	}

	tok, err := jwt.Parse(strings.TrimSpace(refreshToken), config.KeyFunc)
	if err != nil || !tok.Valid {
		return nil, errors.New("invalid refresh token")
	}

	if tok.Method.Alg() != jwt.SigningMethodRS256.Alg() {
		return nil, errors.New("invalid signing method")
	}

	claims, ok := tok.Claims.(jwt.MapClaims)
	if !ok {
		return nil, errors.New("invalid token claims")
	}

	if tokenType, _ := claims["token_type"].(string); tokenType != "refresh" {
		return nil, errors.New("token is not a refresh token")
	}

	exp, ok := claims["exp"].(float64)
	if !ok || time.Now().Unix() > int64(exp) {
		return nil, errors.New("refresh token expired")
	}

	sub, ok := claims["sub"].(string)
	if !ok || sub == "" {
		return nil, errors.New("invalid subject")
	}

	rec, err := s.repo.FindByID(ctx, sub)
	if err != nil {
		return nil, errors.New("user not found")
	}

	return buildAuthResponse(rec)
}

func (s *Service) GetUser(ctx context.Context, userID string) (*UserDTO, error) {
	rec, err := s.repo.FindByID(ctx, userID)
	if err != nil {
		return nil, err
	}
	return toUserDTO(rec), nil
}

func (s *Service) UpdateProfile(ctx context.Context, userID string, req UpdateProfileRequest) (*UserDTO, error) {
	rec, err := s.repo.UpdateProfile(ctx, userID, UserMetadata{
		FullName:     req.FullName,
		DisplayName:  req.DisplayName,
		Organization: req.Organization,
	})
	if err != nil {
		return nil, err
	}
	return toUserDTO(rec), nil
}

func (s *Service) ChangePassword(ctx context.Context, userID, newPassword string) error {
	if len(newPassword) < 8 {
		return errors.New("password must be at least 8 characters")
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(newPassword), bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	return s.repo.UpdatePassword(ctx, userID, string(hash))
}

func (s *Service) ForgotPassword(ctx context.Context, email string) error {
	raw := make([]byte, 24)
	if _, err := rand.Read(raw); err != nil {
		return err
	}
	token := hex.EncodeToString(raw)
	expires := time.Now().Add(1 * time.Hour)

	if err := s.repo.SetResetToken(ctx, email, token, expires); err != nil {
		return err
	}

	studioURL := strings.TrimRight(os.Getenv("STUDIO_URL"), "/")
	if studioURL == "" {
		studioURL = "https://studio.rsharma.tech"
	}
	log.Printf("Password reset link generated for %s: %s/reset-password?token=%s", email, studioURL, token)
	return nil
}

func (s *Service) ResetPasswordWithToken(ctx context.Context, token, newPassword string) error {
	if len(newPassword) < 8 {
		return errors.New("password must be at least 8 characters")
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(newPassword), bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	return s.repo.ResetPasswordWithToken(ctx, strings.TrimSpace(token), string(hash))
}
