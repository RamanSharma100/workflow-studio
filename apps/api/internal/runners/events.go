package runners

import (
	"encoding/json"
	"time"
)

type PingEvent struct {
	Type      string `json:"type"`
	Timestamp int64  `json:"timestamp"`
}

func BuildPingEvent() string {
	payload, _ := json.Marshal(PingEvent{
		Type:      "ping",
		Timestamp: time.Now().Unix(),
	})

	return string(payload)
}
