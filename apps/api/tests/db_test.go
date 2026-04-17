package tests

import (
	"context"
	"os"
	"server/db"
	"testing"

	"github.com/joho/godotenv"
)

func TestMain(m *testing.M) {
	// Try loading from .env up one level (since tests are in apps/api/tests)
	_ = godotenv.Load("../.env")

	dbUrl := os.Getenv("DATABASE_URL")
	if dbUrl == "" {
		dbUrl = "postgres://postgres:postgres@localhost:5432/postgres" // default local database
		os.Setenv("DATABASE_URL", dbUrl)
	}

	db.Init()

	code := m.Run()

	db.Pool.Close()

	os.Exit(code)
}

func TestBasicQuery(t *testing.T) {
	var result int
	err := db.Pool.QueryRow(context.Background(), "SELECT 1").Scan(&result)
	if err != nil {
		t.Fatalf("Failed to execute query: %v", err)
	}

	if result != 1 {
		t.Fatalf("Expected result to be 1, got %d", result)
	}
}

func TestConcurrentAccess(t *testing.T) {
	concurrency := 100

	done := make(chan bool)
	
	for i := 0; i < concurrency; i++ {
		go func() {
			var result int
			err := db.Pool.QueryRow(context.Background(), "SELECT 1").Scan(&result)
			if err != nil {
				t.Errorf("Failed to execute query: %v", err)
			} else if result != 1 {
				t.Errorf("Expected result to be 1, got %d", result)
			}
			done <- true
		}()
	}

	for i := 0; i < concurrency; i++ {
		<-done
	}
}

func TestWithContext(t *testing.T) {
	ctx := context.Background()

	var result int
	err := db.Pool.QueryRow(ctx, "SELECT 1").Scan(&result)
	if err != nil {
		t.Fatalf("Failed to execute query with context: %v", err)
	}

	if result != 1 {
		t.Fatalf("Expected result to be 1, got %d", result)
	}
}

func TestTimeout(t *testing.T) {
	ctx, cancel := context.WithTimeout(context.Background(), 10_000_000) // 10ms
	defer cancel()

	var result int
	err := db.Pool.QueryRow(ctx, "SELECT pg_sleep(1)").Scan(&result)

	if err == nil {
		t.Fatal("expected timeout error")
	}
}

func testPoolStats(t *testing.T) {
	state := db.Pool.Stat()
	if state.TotalConns() < 1 {
		t.Fatalf("Expected at least 1 connection in the pool, got %d", state.TotalConns())
	}
}