package signaling

import (
	"strings"
	"sync"
)

type Hub struct {
	mu    sync.RWMutex
	conns map[string]chan []byte
	ips   map[string]string
}

func NewHub() *Hub {
	return &Hub{
		conns: make(map[string]chan []byte),
		ips:   make(map[string]string),
	}
}

func (h *Hub) Register(id string, ip string, ch chan []byte) {
	h.mu.Lock()
	defer h.mu.Unlock()
	h.conns[id] = ch
	h.ips[id] = cleanIP(ip)
}

func (h *Hub) Unregister(id string) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if ch, exists := h.conns[id]; exists {
		close(ch)
		delete(h.conns, id)
	}
	delete(h.ips, id)
}

func (h *Hub) IsSameMachine(id1, id2 string) bool {
	h.mu.RLock()
	defer h.mu.RUnlock()

	ip1, ok1 := h.ips[id1]
	ip2, ok2 := h.ips[id2]

	if !ok1 || !ok2 {
		return false
	}

	// Loopback checks
	isLoopback1 := ip1 == "127.0.0.1" || ip1 == "::1" || ip1 == "localhost"
	isLoopback2 := ip2 == "127.0.0.1" || ip2 == "::1" || ip2 == "localhost"

	if isLoopback1 && isLoopback2 {
		return true
	}

	return ip1 == ip2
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

func cleanIP(addr string) string {
	if strings.Contains(addr, ":") {
		parts := strings.Split(addr, ":")
		if len(parts) == 2 {
			return parts[0]
		}
		// IPv6 bracketed
		if strings.HasPrefix(addr, "[") && strings.Contains(addr, "]:") {
			idx := strings.LastIndex(addr, "]:")
			return strings.TrimPrefix(addr[:idx], "[")
		}
	}
	return addr
}
