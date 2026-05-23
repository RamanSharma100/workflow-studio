package runners

import (
	"encoding/json"
	"fmt"
	"net/http"
	"sync"
)

var (
	tempRunners = make(map[string]chan string)
	tempMu      sync.RWMutex
)

func SetTempRunner(
	runnerID string,
	ch chan string,
) {
	tempMu.Lock()
	defer tempMu.Unlock()

	tempRunners[runnerID] = ch
}

func GetTempRunner(
	runnerID string,
) (chan string, bool) {

	tempMu.RLock()
	defer tempMu.RUnlock()

	ch, ok := tempRunners[runnerID]

	return ch, ok
}

func DeleteTempRunner(
	runnerID string,
) {
	tempMu.Lock()
	defer tempMu.Unlock()

	delete(tempRunners, runnerID)
}

func SendSSE(
	w http.ResponseWriter,
	flusher http.Flusher,
	event string,
	payload interface{},
) error {

	data, err := json.Marshal(payload)

	if err != nil {
		return err
	}

	_, err = fmt.Fprintf(
		w,
		"event: %s\ndata: %s\n\n",
		event,
		data,
	)

	if err != nil {
		return err
	}

	flusher.Flush()

	return nil
}
