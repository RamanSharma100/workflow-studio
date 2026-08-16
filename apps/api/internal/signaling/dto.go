package signaling

type SignalMessage struct {
	From          string      `json:"from,omitempty"`
	To            string      `json:"to"`
	Type          string      `json:"type"` // e.g. "offer", "answer", "candidate", "ping"
	SDP           string      `json:"sdp,omitempty"`
	Candidate     interface{} `json:"candidate,omitempty"`
	Payload       interface{} `json:"payload,omitempty"`
	IsSameMachine bool        `json:"is_same_machine,omitempty"`
}
