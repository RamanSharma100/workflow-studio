package runners

import "sync"

type AuthRegistry struct {
	mu    sync.RWMutex
	items map[string]chan string
}

func NewAuthRegistry() *AuthRegistry {
	return &AuthRegistry{
		items: make(map[string]chan string),
	}
}

func (r *AuthRegistry) Add(id string, ch chan string) {
	r.mu.Lock()
	defer r.mu.Unlock()

	r.items[id] = ch
}

func (r *AuthRegistry) Get(id string) (chan string, bool) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	ch, ok := r.items[id]
	return ch, ok
}

func (r *AuthRegistry) Remove(id string) {
	r.mu.Lock()
	defer r.mu.Unlock()

	delete(r.items, id)
}
