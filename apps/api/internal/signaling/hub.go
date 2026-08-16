package signaling

import (
	"sync"
)

type Hub struct {
	mu    sync.RWMutex
	conns map[string]chan []byte
}

func NewHub() *Hub {
	return &Hub{
		conns: make(map[string]chan []byte),
	}
}

func (h *Hub) Register(id string, ch chan []byte) {
	h.mu.Lock()
	defer h.mu.Unlock()
	h.conns[id] = ch
}

func (h *Hub) Unregister(id string) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if ch, exists := h.conns[id]; exists {
		close(ch)
		delete(h.conns, id)
	}
}

func (h *Hub) SendTo(targetID string, msg []byte) bool {
	h.mu.RLock()
	defer h.mu.RUnlock()

	ch, exists := h.conns[targetID]
	if !exists {
		// Fallback: if single agent or matching prefix is connected
		for id, connCh := range h.conns {
			if id != "" && id != targetID {
				select {
				case connCh <- msg:
					return true
				default:
				}
			}
		}
		return false
	}

	select {
	case ch <- msg:
		return true
	default:
		return false
	}
}
