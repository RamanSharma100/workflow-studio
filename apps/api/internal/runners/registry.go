package runners

import "sync"

type Registry struct {
	mu      sync.RWMutex
	clients map[string]chan string
}

func NewRegistry() *Registry {
	return &Registry{
		clients: make(map[string]chan string),
	}
}

func (r *Registry) Add(runnerId string, ch chan string) {
	r.mu.Lock()
	defer r.mu.Unlock()

	r.clients[runnerId] = ch
}

func (r *Registry) Remove(runnerId string) {
	r.mu.Lock()
	defer r.mu.Unlock()

	delete(r.clients, runnerId)
}

func (r *Registry) Get(runnerId string) (chan string, bool) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	ch, exists := r.clients[runnerId]
	return ch, exists
}

func (r *Registry) Broadcast(message string) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	for _, ch := range r.clients {
		select {
		case ch <- message:
		default:
		}
	}
}

func (r *Registry) Exists(runnerId string) bool {
	r.mu.RLock()
	defer r.mu.RUnlock()

	_, exists := r.clients[runnerId]
	return exists
}

func (r *Registry) Count() int {
	r.mu.RLock()
	defer r.mu.RUnlock()

	return len(r.clients)
}

func (r *Registry) Clear() {
	r.mu.Lock()
	defer r.mu.Unlock()

	for runnerId, ch := range r.clients {
		close(ch)
		delete(r.clients, runnerId)
	}
}

func (r *Registry) GetAllRunnerIds() []string {
	r.mu.RLock()
	defer r.mu.RUnlock()

	runnerIds := make([]string, 0, len(r.clients))
	for runnerId := range r.clients {
		runnerIds = append(runnerIds, runnerId)
	}
	return runnerIds
}

func (r *Registry) SendToRunner(runnerId string, message string) bool {
	ch, exists := r.Get(runnerId)
	if !exists {
		return false
	}
	select {
	case ch <- message:
		return true
	default:
		return false
	}
}

func (r *Registry) SendToAll(message string) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	for _, ch := range r.clients {
		select {
		case ch <- message:
		default:
		}
	}
}

func (r *Registry) SendToMultiple(runnerIds []string, message string) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	for _, runnerId := range runnerIds {
		if ch, exists := r.clients[runnerId]; exists {
			select {
			case ch <- message:
			default:
			}
		}
	}
}
