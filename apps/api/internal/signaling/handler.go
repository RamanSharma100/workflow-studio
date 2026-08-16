package signaling

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strings"

	"server/helpers/parsers"

	"github.com/gorilla/websocket"
)

var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool {
		return true
	},
}

type Handler struct {
	hub *Hub
}

func NewHandler(hub *Hub) *Handler {
	return &Handler{hub: hub}
}

func (h *Handler) SignalHandler(w http.ResponseWriter, r *http.Request) {
	tokenStr := strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")
	if tokenStr == "" {
		tokenStr = r.URL.Query().Get("token")
	}

	if tokenStr != "" {
		if uid, err := parsers.ParseUserJWT(tokenStr); err == nil && uid != "" {
			fmt.Printf("Authenticated WebRTC signaling user: %s\n", uid)
		}
	}

	clientID := r.URL.Query().Get("client_id")
	if clientID == "" {
		clientID = r.URL.Query().Get("agent_id")
	}
	if clientID == "" {
		http.Error(w, "client_id or agent_id query parameter required", http.StatusBadRequest)
		return
	}

	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		fmt.Println("Signaling WebSocket upgrade error:", err)
		return
	}
	defer conn.Close()

	remoteAddr := r.RemoteAddr
	if fwd := r.Header.Get("X-Forwarded-For"); fwd != "" {
		remoteAddr = strings.Split(fwd, ",")[0]
	}

	ch := make(chan []byte, 100)
	h.hub.Register(clientID, remoteAddr, ch)
	defer h.hub.Unregister(clientID)

	fmt.Printf("WebRTC Signaling Client connected: %s (IP: %s)\n", clientID, remoteAddr)

	go func() {
		for msg := range ch {
			if err := conn.WriteMessage(websocket.TextMessage, msg); err != nil {
				break
			}
		}
	}()

	for {
		_, rawMsg, err := conn.ReadMessage()
		if err != nil {
			break
		}

		var signal SignalMessage
		if err := json.Unmarshal(rawMsg, &signal); err != nil {
			continue
		}

		signal.From = clientID
		if signal.To != "" {
			signal.IsSameMachine = h.hub.IsSameMachine(clientID, signal.To)
		}

		payload, err := json.Marshal(signal)
		if err != nil {
			continue
		}

		if signal.To != "" {
			sent := h.hub.SendTo(signal.To, payload)
			if !sent {
				fmt.Printf("Signaling target %s not connected for message type %s\n", signal.To, signal.Type)
			}
		}
	}
}
