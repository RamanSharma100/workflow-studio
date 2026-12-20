package auth

import (
	"context"
	"encoding/json"
	"errors"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

var (
	ErrUserNotFound      = errors.New("user not found")
	ErrEmailAlreadyInUse = errors.New("email already registered")
	ErrInvalidResetToken = errors.New("invalid or expired reset token")
)

type UserRecord struct {
	ID           string
	Email        string
	Name         string
	PasswordHash string
	Metadata     UserMetadata
	CreatedAt    time.Time
}

type Repository struct {
	db *pgxpool.Pool
}

func NewRepository(db *pgxpool.Pool) *Repository {
	return &Repository{db: db}
}

func (r *Repository) CreateUser(ctx context.Context, email, name, passwordHash string) (*UserRecord, error) {
	if r.db == nil {
		return nil, errors.New("database not initialized")
	}

	normEmail := strings.ToLower(strings.TrimSpace(email))
	meta := UserMetadata{FullName: name, DisplayName: name}
	metaJSON, _ := json.Marshal(meta)

	var rec UserRecord
	var metaRaw []byte
	err := r.db.QueryRow(ctx, `
		INSERT INTO public.users (email, name, password_hash, login_via, metadata)
		VALUES ($1, $2, $3, 'classic', $4::jsonb)
		ON CONFLICT (email) DO NOTHING
		RETURNING id::text, email, name, password_hash, metadata::text, created_at
	`, normEmail, name, passwordHash, string(metaJSON)).Scan(
		&rec.ID,
		&rec.Email,
		&rec.Name,
		&rec.PasswordHash,
		&metaRaw,
		&rec.CreatedAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, ErrEmailAlreadyInUse
		}
		return nil, err
	}
	_ = json.Unmarshal(metaRaw, &rec.Metadata)
	return &rec, nil
}

func (r *Repository) FindByEmail(ctx context.Context, email string) (*UserRecord, error) {
	if r.db == nil {
		return nil, errors.New("database not initialized")
	}

	normEmail := strings.ToLower(strings.TrimSpace(email))
	var rec UserRecord
	var metaRaw []byte
	err := r.db.QueryRow(ctx, `
		SELECT id::text, email, name, password_hash, metadata::text, created_at
		FROM public.users
		WHERE LOWER(email) = $1
		LIMIT 1
	`, normEmail).Scan(
		&rec.ID,
		&rec.Email,
		&rec.Name,
		&rec.PasswordHash,
		&metaRaw,
		&rec.CreatedAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, ErrUserNotFound
		}
		return nil, err
	}
	_ = json.Unmarshal(metaRaw, &rec.Metadata)
	return &rec, nil
}

func (r *Repository) FindByID(ctx context.Context, id string) (*UserRecord, error) {
	if r.db == nil {
		return nil, errors.New("database not initialized")
	}

	var rec UserRecord
	var metaRaw []byte
	err := r.db.QueryRow(ctx, `
		SELECT id::text, email, name, password_hash, metadata::text, created_at
		FROM public.users
		WHERE id::text = $1
		LIMIT 1
	`, id).Scan(
		&rec.ID,
		&rec.Email,
		&rec.Name,
		&rec.PasswordHash,
		&metaRaw,
		&rec.CreatedAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, ErrUserNotFound
		}
		return nil, err
	}
	_ = json.Unmarshal(metaRaw, &rec.Metadata)
	return &rec, nil
}

func (r *Repository) UpdateProfile(ctx context.Context, userID string, meta UserMetadata) (*UserRecord, error) {
	if r.db == nil {
		return nil, errors.New("database not initialized")
	}

	displayName := strings.TrimSpace(meta.DisplayName)
	if displayName == "" {
		displayName = strings.TrimSpace(meta.FullName)
	}
	meta.DisplayName = displayName
	if meta.FullName == "" {
		meta.FullName = displayName
	}

	metaJSON, err := json.Marshal(meta)
	if err != nil {
		return nil, err
	}

	var rec UserRecord
	var metaRaw []byte
	err = r.db.QueryRow(ctx, `
		UPDATE public.users
		SET name = $1,
		    metadata = $2::jsonb,
		    updated_at = NOW()
		WHERE id::text = $3
		RETURNING id::text, email, name, password_hash, metadata::text, created_at
	`, displayName, string(metaJSON), userID).Scan(
		&rec.ID,
		&rec.Email,
		&rec.Name,
		&rec.PasswordHash,
		&metaRaw,
		&rec.CreatedAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, ErrUserNotFound
		}
		return nil, err
	}
	_ = json.Unmarshal(metaRaw, &rec.Metadata)
	return &rec, nil
}

func (r *Repository) UpdatePassword(ctx context.Context, userID, passwordHash string) error {
	if r.db == nil {
		return errors.New("database not initialized")
	}

	tag, err := r.db.Exec(ctx, `
		UPDATE public.users
		SET password_hash = $1,
		    reset_token = NULL,
		    reset_token_expires_at = NULL,
		    updated_at = NOW()
		WHERE id::text = $2
	`, passwordHash, userID)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrUserNotFound
	}
	return nil
}

func (r *Repository) SetResetToken(ctx context.Context, email, token string, expiresAt time.Time) error {
	if r.db == nil {
		return errors.New("database not initialized")
	}

	normEmail := strings.ToLower(strings.TrimSpace(email))
	_, err := r.db.Exec(ctx, `
		UPDATE public.users
		SET reset_token = $1,
		    reset_token_expires_at = $2,
		    updated_at = NOW()
		WHERE LOWER(email) = $3
	`, token, expiresAt, normEmail)
	return err
}

func (r *Repository) ResetPasswordWithToken(ctx context.Context, token, passwordHash string) error {
	if r.db == nil {
		return errors.New("database not initialized")
	}

	tag, err := r.db.Exec(ctx, `
		UPDATE public.users
		SET password_hash = $1,
		    reset_token = NULL,
		    reset_token_expires_at = NULL,
		    updated_at = NOW()
		WHERE reset_token = $2
		  AND reset_token_expires_at > NOW()
	`, passwordHash, token)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrInvalidResetToken
	}
	return nil
}
