package registeries

import "sync"

type AgentRegistry struct {
	mu          sync.RWMutex
	subscribers map[string]chan string
}

func NewAgentRegistry() *AgentRegistry {
	return &AgentRegistry{
		subscribers: make(map[string]chan string),
	}
}

func (r *AgentRegistry) Add(agentID string, ch chan string) chan string {
	r.mu.Lock()
	defer r.mu.Unlock()

	r.subscribers[agentID] = ch
	return r.subscribers[agentID]
}

func (r *AgentRegistry) Remove(agentID string) int {
	r.mu.Lock()
	defer r.mu.Unlock()

	if ch, exists := r.subscribers[agentID]; exists {
		close(ch)
		delete(r.subscribers, agentID)
		return 1
	}
	return 0
}

func (r *AgentRegistry) Get(agentID string) (chan string, bool) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	ch, exists := r.subscribers[agentID]
	return ch, exists
}
