package studio

import "sync"

type Registry struct {
	subscribers map[chan string]bool
	mu          sync.RWMutex
}

func NewRegistry() *Registry {
	return &Registry{
		subscribers: make(map[chan string]bool),
	}
}

func (r *Registry) Add(ch chan string) {
	r.mu.Lock()
	defer r.mu.Unlock()

	r.subscribers[ch] = true
}

func (r *Registry) Remove(ch chan string) {
	r.mu.Lock()
	defer r.mu.Unlock()

	delete(r.subscribers, ch)
	close(ch)
}

func (r *Registry) Broadcast(message string) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	for ch := range r.subscribers {
		select {
		case ch <- message:
		default:
		}
	}
}
