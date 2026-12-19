package signaling

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"

	"server/helpers/parsers"

	"github.com/gorilla/websocket"
)

const (
	wsWriteWait  = 10 * time.Second
	wsPongWait   = 70 * time.Second
	wsPingPeriod = 25 * time.Second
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
	defer h.hub.Unregister(clientID, ch)

	fmt.Printf("WebRTC Signaling Client connected: %s (IP: %s)\n", clientID, remoteAddr)

	conn.SetReadDeadline(time.Now().Add(wsPongWait))
	conn.SetPongHandler(func(string) error {
		conn.SetReadDeadline(time.Now().Add(wsPongWait))
		return nil
	})

	done := make(chan struct{})
	defer close(done)

	go func() {
		pingTicker := time.NewTicker(wsPingPeriod)
		defer pingTicker.Stop()

		for {
			select {
			case msg, ok := <-ch:
				conn.SetWriteDeadline(time.Now().Add(wsWriteWait))
				if !ok {
					_ = conn.WriteMessage(websocket.CloseMessage, []byte{})
					return
				}
				if err := conn.WriteMessage(websocket.TextMessage, msg); err != nil {
					return
				}
			case <-pingTicker.C:
				conn.SetWriteDeadline(time.Now().Add(wsWriteWait))
				if err := conn.WriteMessage(websocket.PingMessage, nil); err != nil {
					return
				}
			case <-done:
				return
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
