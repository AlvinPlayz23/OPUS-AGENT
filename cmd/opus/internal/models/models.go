package models

import "time"

type Message struct {
	ID        string `json:"id"`
	Role      string `json:"role"`
	Content   string `json:"content"`
	Timestamp string `json:"timestamp"`
	AgentType string `json:"agentType,omitempty"`
}

type Agent struct {
	Type   string `json:"type"`
	Status string `json:"status"`
	Task   string `json:"task,omitempty"`
}

type Session struct {
	ID           string    `json:"id"`
	CreatedAt    string    `json:"createdAt"`
	UpdatedAt    string    `json:"updatedAt"`
	Messages     []Message `json:"messages"`
	ActiveAgents []Agent   `json:"activeAgents"`
	Status       string    `json:"status"`
	Tokens       int       `json:"tokens,omitempty"`
	Cwd          string    `json:"cwd"`
}

type SSEEvent struct {
	Type      string      `json:"type"`
	Data      interface{} `json:"data"`
	Timestamp time.Time   `json:"timestamp"`
}

type ChatRequest struct {
	Message   string `json:"message"`
	SessionID string `json:"sessionId,omitempty"`
}

type ChatResponse struct {
	SessionID string   `json:"sessionId"`
	Message   *Message `json:"message,omitempty"`
	Error     string   `json:"error,omitempty"`
}
