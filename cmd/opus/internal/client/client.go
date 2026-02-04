package client

import (
	"bufio"
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"opus/internal/models"
)

type Client struct {
	baseURL    string
	httpClient *http.Client
	sessionID  string
}

func New(baseURL string) *Client {
	return &Client{
		baseURL:    baseURL,
		httpClient: &http.Client{Timeout: 30 * time.Second},
	}
}

// DiscoverServer attempts to find a running Opus server
func DiscoverServer() (string, error) {
	// First, try to read the port file
	homeDir, err := os.UserHomeDir()
	if err == nil {
		portFile := filepath.Join(homeDir, ".opus", "server.port")
		data, err := os.ReadFile(portFile)
		if err == nil {
			port := strings.TrimSpace(string(data))
			url := fmt.Sprintf("http://127.0.0.1:%s", port)
			if isServerAvailable(url) {
				return url, nil
			}
		}
	}

	// Try ports 7373-7399
	for port := 7373; port <= 7399; port++ {
		url := fmt.Sprintf("http://127.0.0.1:%d", port)
		if isServerAvailable(url) {
			return url, nil
		}
	}

	return "", fmt.Errorf("no Opus server found on ports 7373-7399")
}

func isServerAvailable(url string) bool {
	client := &http.Client{Timeout: 2 * time.Second}
	resp, err := client.Get(url + "/health")
	if err != nil {
		return false
	}
	defer resp.Body.Close()
	return resp.StatusCode == 200
}

func (c *Client) CreateSession(cwd string) (*models.Session, error) {
	payload := map[string]string{"cwd": cwd}
	data, err := json.Marshal(payload)
	if err != nil {
		return nil, err
	}

	resp, err := c.httpClient.Post(c.baseURL+"/sessions", "application/json", bytes.NewReader(data))
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		return nil, fmt.Errorf("failed to create session: %s", resp.Status)
	}

	var result struct {
		SessionID string         `json:"sessionId"`
		Session   models.Session `json:"session"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return nil, err
	}

	c.sessionID = result.SessionID
	return &result.Session, nil
}

func (c *Client) GetSession(sessionID string) (*models.Session, error) {
	resp, err := c.httpClient.Get(c.baseURL + "/sessions/" + sessionID)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		return nil, fmt.Errorf("failed to get session: %s", resp.Status)
	}

	var session models.Session
	if err := json.NewDecoder(resp.Body).Decode(&session); err != nil {
		return nil, err
	}

	return &session, nil
}

func (c *Client) SendMessage(message string) (*models.Message, error) {
	payload := models.ChatRequest{
		Message:   message,
		SessionID: c.sessionID,
	}
	data, err := json.Marshal(payload)
	if err != nil {
		return nil, err
	}

	resp, err := c.httpClient.Post(c.baseURL+"/chat", "application/json", bytes.NewReader(data))
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		var errResp map[string]string
		json.NewDecoder(resp.Body).Decode(&errResp)
		return nil, fmt.Errorf("failed to send message: %s", errResp["error"])
	}

	var result models.ChatResponse
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return nil, err
	}

	if c.sessionID == "" {
		c.sessionID = result.SessionID
	}

	return result.Message, nil
}

func (c *Client) ConnectSSE(eventChan chan<- models.SSEEvent) error {
	if c.sessionID == "" {
		return fmt.Errorf("no session ID set")
	}

	url := fmt.Sprintf("%s/events/%s", c.baseURL, c.sessionID)
	resp, err := c.httpClient.Get(url)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		return fmt.Errorf("failed to connect to SSE: %s", resp.Status)
	}

	scanner := bufio.NewScanner(resp.Body)
	for scanner.Scan() {
		line := scanner.Text()
		if !strings.HasPrefix(line, "data: ") {
			continue
		}

		data := strings.TrimPrefix(line, "data: ")
		var event models.SSEEvent
		if err := json.Unmarshal([]byte(data), &event); err != nil {
			continue
		}

		// Parse the timestamp
		event.Timestamp, _ = time.Parse(time.RFC3339, event.Timestamp.Format(time.RFC3339))

		eventChan <- event
	}

	return scanner.Err()
}

func (c *Client) GetSessionID() string {
	return c.sessionID
}

func (c *Client) SetSessionID(id string) {
	c.sessionID = id
}
