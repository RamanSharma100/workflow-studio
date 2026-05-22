package workflows

import "time"

type Workflow struct {
	ID            string        `json:"id"`
	UserID        string        `json:"userId"`
	Name          string        `json:"name"`
	Description   string        `json:"description"`
	Data          []interface{} `json:"data"`
	LastRunAt     *time.Time    `json:"lastRunAt,omitempty"`
	LastRunStatus *string       `json:"lastRunStatus,omitempty"`
	CreatedAt     time.Time     `json:"createdAt"`
	UpdatedAt     time.Time     `json:"updatedAt"`
}
