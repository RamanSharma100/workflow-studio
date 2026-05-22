package studio

import "sync"

type StudioRegistry struct {
	mu          sync.RWMutex
	subscribers map[chan string]bool
}

func NewStudioRegistry() *StudioRegistry {
	return &StudioRegistry{
		subscribers: make(map[chan string]bool),
	}
}

func (r *StudioRegistry) Add(ch chan string) {
	r.mu.Lock()
	defer r.mu.Unlock()

	r.subscribers[ch] = true
}

func (r *StudioRegistry) Remove(ch chan string) {
	r.mu.Lock()
	defer r.mu.Unlock()

	delete(r.subscribers, ch)
}

func (r *StudioRegistry) Broadcast(message string) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	for ch := range r.subscribers {
		select {
		case ch <- message:
		default:
		}
	}
}
