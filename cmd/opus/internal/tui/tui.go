package tui

import (
	"fmt"
	"strings"
	"time"

	"github.com/charmbracelet/bubbles/help"
	"github.com/charmbracelet/bubbles/key"
	"github.com/charmbracelet/bubbles/list"
	"github.com/charmbracelet/bubbles/progress"
	"github.com/charmbracelet/bubbles/textinput"
	"github.com/charmbracelet/bubbles/viewport"
	tea "github.com/charmbracelet/bubbletea"
	"github.com/charmbracelet/lipgloss"
	"opus/internal/client"
	"opus/internal/models"
)

type Mode int

const (
	ModeNormal Mode = iota
	ModeInput
	ModeErrorPopup
	ModeHelp
	ModeSessionList
)

type Model struct {
	client         *client.Client
	mode           Mode
	viewport       viewport.Model
	textInput      textinput.Model
	messages       []models.Message
	agents         []models.Agent
	status         string
	tokens         int
	width          int
	height         int
	eventChan      chan models.SSEEvent
	err            error
	ready          bool
	showAgentPanel bool
	inputFocused   bool
	showErrorPopup bool
	help           help.Model
	keys           keyMap
	sessionList    list.Model
	sessions       []models.Session
	progress       progress.Model
	progressValue  float64
	working        bool
}

// Key bindings
type keyMap struct {
	Send        key.Binding
	Quit        key.Binding
	TogglePanel key.Binding
	ShowError   key.Binding
	ShowHelp    key.Binding
	ShowList    key.Binding
}

func (k keyMap) ShortHelp() []key.Binding {
	return []key.Binding{k.Send, k.TogglePanel, k.ShowError, k.ShowHelp, k.Quit}
}

func (k keyMap) FullHelp() [][]key.Binding {
	return [][]key.Binding{
		{k.Send, k.TogglePanel},
		{k.ShowError, k.ShowList},
		{k.ShowHelp, k.Quit},
	}
}

func defaultKeyMap() keyMap {
	return keyMap{
		Send: key.NewBinding(
			key.WithKeys("enter"),
			key.WithHelp("enter", "send"),
		),
		Quit: key.NewBinding(
			key.WithKeys("ctrl+c", "esc"),
			key.WithHelp("ctrl+c/esc", "quit"),
		),
		TogglePanel: key.NewBinding(
			key.WithKeys("tab"),
			key.WithHelp("tab", "toggle agents"),
		),
		ShowError: key.NewBinding(
			key.WithKeys("ctrl+e"),
			key.WithHelp("ctrl+e", "show error"),
		),
		ShowHelp: key.NewBinding(
			key.WithKeys("?", "f1"),
			key.WithHelp("?/f1", "help"),
		),
		ShowList: key.NewBinding(
			key.WithKeys("ctrl+l"),
			key.WithHelp("ctrl+l", "sessions"),
		),
	}
}

// ChatGPT-style color palette
var (
	// Colors
	colorBg          = lipgloss.Color("#343541") // Dark background
	colorBgLight     = lipgloss.Color("#40414f") // Slightly lighter
	colorBgInput     = lipgloss.Color("#40414f") // Input background
	colorBorder      = lipgloss.Color("#565869") // Border color
	colorBorderFocus = lipgloss.Color("#10a37f") // Green focus border
	colorUserBubble  = lipgloss.Color("#10a37f") // ChatGPT green
	colorAssistantBg = lipgloss.Color("#444654") // Assistant bubble bg
	colorText        = lipgloss.Color("#ececf1") // Main text
	colorTextMuted   = lipgloss.Color("#acacbe") // Muted text
	colorTextDark    = lipgloss.Color("#8e8ea0") // Darker text
	colorStatusBar   = lipgloss.Color("#202123") // Status bar bg
	colorErrorBg     = lipgloss.Color("#3d1f1f") // Error popup background
	colorErrorBorder = lipgloss.Color("#ff4d4d") // Error border

	// Styles
	welcomeStyle = lipgloss.NewStyle().
			Foreground(colorText).
			Align(lipgloss.Center).
			Align(lipgloss.Center)

	titleStyle = lipgloss.NewStyle().
			Bold(true).
			Foreground(colorText).
			MarginBottom(1).
			Align(lipgloss.Center)

	subtitleStyle = lipgloss.NewStyle().
			Foreground(colorTextMuted).
			MarginBottom(2).
			Align(lipgloss.Center)

	containerStyle = lipgloss.NewStyle().
			Width(80).
			Align(lipgloss.Center)

	inputBoxStyle = lipgloss.NewStyle().
			Border(lipgloss.RoundedBorder()).
			BorderForeground(colorBorder).
			Background(colorBgInput).
			Padding(0, 1).
			Width(80)

	inputBoxFocusedStyle = lipgloss.NewStyle().
				Border(lipgloss.RoundedBorder()).
				BorderForeground(colorBorderFocus).
				Background(colorBgInput).
				Padding(0, 1).
				Width(80)

	userBubbleStyle = lipgloss.NewStyle().
			Background(colorBgLight).
			Foreground(colorText).
			Padding(1, 2).
			Width(60).
			Align(lipgloss.Right).
			Border(lipgloss.RoundedBorder(), false, false, false, true).
			BorderForeground(colorUserBubble)

	assistantBubbleStyle = lipgloss.NewStyle().
				Background(colorAssistantBg).
				Foreground(colorText).
				Padding(1, 2).
				Width(60).
				Align(lipgloss.Left).
				Border(lipgloss.RoundedBorder())

	agentBubbleStyle = lipgloss.NewStyle().
				Foreground(colorTextMuted).
				Italic(true).
				Padding(0, 2)

	timestampStyle = lipgloss.NewStyle().
			Foreground(colorTextDark).
			Faint(true).
			PaddingTop(0).
			PaddingBottom(1)

	statusBarStyle = lipgloss.NewStyle().
			Background(colorStatusBar).
			Foreground(colorTextDark).
			Padding(0, 1).
			Height(1)

	agentPanelStyle = lipgloss.NewStyle().
			Background(colorBgLight).
			Foreground(colorText).
			Border(lipgloss.RoundedBorder(), true, false, false, true).
			BorderForeground(colorBorder).
			Padding(1, 2).
			Width(30)

	agentPanelTitleStyle = lipgloss.NewStyle().
				Bold(true).
				Foreground(colorText).
				MarginBottom(1)

	agentItemStyle = lipgloss.NewStyle().
			Foreground(colorTextMuted).
			MarginBottom(0)

	scrollIndicatorStyle = lipgloss.NewStyle().
				Foreground(colorTextDark).
				Faint(true)

	// Error popup styles
	errorPopupStyle = lipgloss.NewStyle().
			Background(colorErrorBg).
			Border(lipgloss.RoundedBorder()).
			BorderForeground(colorErrorBorder).
			Padding(2).
			Width(70)

	errorTitleStyle = lipgloss.NewStyle().
			Bold(true).
			Foreground(colorErrorBorder).
			MarginBottom(1)

	helpPopupStyle = lipgloss.NewStyle().
			Background(colorBgLight).
			Border(lipgloss.RoundedBorder()).
			BorderForeground(colorBorder).
			Padding(2).
			Width(60)
)

type SSEMsg models.SSEEvent
type ErrMsg error
type TickMsg time.Time

// Session item for list
type sessionItem struct {
	model models.Session
}

func (s sessionItem) Title() string {
	return fmt.Sprintf("Session %s", s.model.ID[:8])
}

func (s sessionItem) Description() string {
	return fmt.Sprintf("%d messages · %s", len(s.model.Messages), s.model.Status)
}

func (s sessionItem) FilterValue() string {
	return s.model.ID
}

func New(c *client.Client) Model {
	ti := textinput.New()
	ti.Placeholder = "Message Opus..."
	ti.Focus()
	ti.Width = 76
	ti.Prompt = ""

	h := help.New()
	h.ShowAll = true

	prog := progress.New(
		progress.WithDefaultGradient(),
		progress.WithWidth(40),
	)

	delegate := list.NewDefaultDelegate()
	delegate.Styles.NormalTitle = lipgloss.NewStyle().Foreground(colorText)
	delegate.Styles.NormalDesc = lipgloss.NewStyle().Foreground(colorTextMuted)
	l := list.New([]list.Item{}, delegate, 60, 20)
	l.Title = "Sessions"
	l.Styles.Title = lipgloss.NewStyle().Foreground(colorText).Bold(true)

	return Model{
		client:         c,
		mode:           ModeNormal,
		textInput:      ti,
		messages:       []models.Message{},
		agents:         []models.Agent{},
		status:         "Ready",
		showAgentPanel: false,
		inputFocused:   true,
		showErrorPopup: false,
		help:           h,
		keys:           defaultKeyMap(),
		sessionList:    l,
		sessions:       []models.Session{},
		progress:       prog,
		progressValue:  0,
		working:        false,
		eventChan:      make(chan models.SSEEvent, 100),
	}
}

func (m Model) Init() tea.Cmd {
	return tea.Batch(
		textinput.Blink,
		m.connectSSE(),
		m.tick(),
	)
}

func (m Model) tick() tea.Cmd {
	return tea.Tick(time.Second, func(t time.Time) tea.Msg {
		return TickMsg(t)
	})
}

func (m Model) connectSSE() tea.Cmd {
	return func() tea.Msg {
		go func() {
			if err := m.client.ConnectSSE(m.eventChan); err != nil {
				// Handle error silently
			}
		}()

		for event := range m.eventChan {
			return SSEMsg(event)
		}
		return nil
	}
}

func (m Model) Update(msg tea.Msg) (tea.Model, tea.Cmd) {
	var cmds []tea.Cmd

	switch msg := msg.(type) {
	case tea.WindowSizeMsg:
		m.width = msg.Width
		m.height = msg.Height

		if !m.ready {
			m.viewport = viewport.New(msg.Width-30, msg.Height-7)
			m.viewport.SetContent(m.renderMessages())
			m.ready = true
		} else {
			m.viewport.Width = msg.Width - 30
			m.viewport.Height = msg.Height - 7
		}

		m.textInput.Width = msg.Width - 4

	case tea.KeyMsg:
		// Handle mode-specific keys first
		if m.mode == ModeErrorPopup {
			switch msg.Type {
			case tea.KeyEsc, tea.KeyEnter:
				m.mode = ModeNormal
				m.showErrorPopup = false
				return m, nil
			}
		} else if m.mode == ModeHelp {
			switch msg.Type {
			case tea.KeyEsc, tea.KeyEnter, tea.KeyRunes:
				m.mode = ModeNormal
				return m, nil
			}
		} else if m.mode == ModeSessionList {
			switch msg.Type {
			case tea.KeyEsc:
				m.mode = ModeNormal
				return m, nil
			}
		}

		// Normal key handling
		switch msg.Type {
		case tea.KeyCtrlC, tea.KeyEsc:
			return m, tea.Quit

		case tea.KeyEnter:
			if m.textInput.Value() != "" {
				input := m.textInput.Value()
				m.textInput.SetValue("")

				// Send message asynchronously
				go func() {
					m.client.SendMessage(input)
				}()
			}

		case tea.KeyTab:
			m.showAgentPanel = !m.showAgentPanel
			// Update viewport width
			if m.ready {
				if m.showAgentPanel {
					m.viewport.Width = m.width - 32
				} else {
					m.viewport.Width = m.width
				}
			}

		case tea.KeyCtrlE:
			// Toggle error popup if there's an error
			if m.err != nil {
				m.mode = ModeErrorPopup
				m.showErrorPopup = !m.showErrorPopup
			}

		case tea.KeyRunes:
			if msg.String() == "?" || msg.String() == "f1" {
				m.mode = ModeHelp
			}

		case tea.KeyCtrlL:
			m.mode = ModeSessionList
		}

	case SSEMsg:
		event := models.SSEEvent(msg)
		m.handleSSEEvent(event)
		cmds = append(cmds, m.connectSSE())

		// Show agent panel when agents are active
		if len(m.agents) > 0 {
			m.showAgentPanel = true
		}

	case ErrMsg:
		m.err = msg

	case TickMsg:
		cmds = append(cmds, m.tick())
	}

	// Update viewport content
	if m.ready {
		m.viewport.SetContent(m.renderMessages())
		m.viewport.GotoBottom()
	}

	// Update text input
	var cmd tea.Cmd
	m.textInput, cmd = m.textInput.Update(msg)
	cmds = append(cmds, cmd)

	return m, tea.Batch(cmds...)
}

func (m *Model) handleSSEEvent(event models.SSEEvent) {
	switch event.Type {
	case "message":
		if msg, ok := event.Data.(map[string]interface{}); ok {
			content := getString(msg, "content")
			role := getString(msg, "role")

			// Skip empty messages and unknown roles
			if content == "" || role == "" {
				return
			}

			message := models.Message{
				ID:        getString(msg, "id"),
				Role:      role,
				Content:   content,
				Timestamp: getString(msg, "timestamp"),
				AgentType: getString(msg, "agentType"),
			}
			m.messages = append(m.messages, message)
		}

	case "agent":
		if agent, ok := event.Data.(map[string]interface{}); ok {
			newAgent := models.Agent{
				Type:   getString(agent, "type"),
				Status: getString(agent, "status"),
				Task:   getString(agent, "task"),
			}

			found := false
			for i, a := range m.agents {
				if a.Type == newAgent.Type {
					m.agents[i] = newAgent
					found = true
					break
				}
			}
			if !found {
				m.agents = append(m.agents, newAgent)
			}

			if len(m.agents) > 0 {
				m.showAgentPanel = true
			}

			activeAgents := 0
			for _, a := range m.agents {
				if a.Status == "active" || a.Status == "running" {
					activeAgents++
				}
			}
			m.working = activeAgents > 0
		}

	case "status":
		if data, ok := event.Data.(map[string]interface{}); ok {
			m.status = getString(data, "status")
		}

	case "token":
		if data, ok := event.Data.(map[string]interface{}); ok {
			if tokens, ok := data["tokens"].(float64); ok {
				m.tokens = int(tokens)
			}
		}

	case "error":
		if data, ok := event.Data.(map[string]interface{}); ok {
			m.err = fmt.Errorf(getString(data, "error"))
		}
	}
}

func getString(m map[string]interface{}, key string) string {
	if v, ok := m[key].(string); ok {
		return v
	}
	return ""
}

func (m Model) View() string {
	if !m.ready {
		return m.renderLoading()
	}

	// Render base view
	var content string
	if len(m.messages) == 0 {
		content = m.renderWelcomeScreen()
	} else {
		content = m.renderChatScreen()
	}

	// Overlay error popup if active
	if m.mode == ModeErrorPopup && m.err != nil {
		errorOverlay := m.renderErrorPopup()
		content = overlay(content, errorOverlay, m.width, m.height)
	}

	// Overlay help if active
	if m.mode == ModeHelp {
		helpOverlay := m.renderHelpPopup()
		content = overlay(content, helpOverlay, m.width, m.height)
	}

	// Overlay session list if active
	if m.mode == ModeSessionList {
		listOverlay := m.renderSessionList()
		content = overlay(content, listOverlay, m.width, m.height)
	}

	return content
}

func overlay(background, foreground string, width, height int) string {
	return lipgloss.Place(width, height, lipgloss.Center, lipgloss.Center,
		lipgloss.JoinVertical(lipgloss.Center, foreground),
		lipgloss.WithWhitespaceChars(" "),
		lipgloss.WithWhitespaceBackground(colorBg),
	)
}

func (m Model) renderLoading() string {
	return lipgloss.Place(m.width, m.height, lipgloss.Center, lipgloss.Center,
		lipgloss.NewStyle().Foreground(colorText).Render("Loading..."))
}

func (m Model) renderWelcomeScreen() string {
	// Title
	title := titleStyle.Render("🤖 Opus")

	// Subtitle
	subtitle := subtitleStyle.Render("What can I help you with today?")

	// Input box
	inputStyle := inputBoxStyle
	if m.inputFocused {
		inputStyle = inputBoxFocusedStyle
	}
	inputBox := inputStyle.Render(m.textInput.View())

	// Hint
	hint := lipgloss.NewStyle().
		Foreground(colorTextDark).
		Faint(true).
		MarginTop(1).
		Render("Press Tab to toggle agent panel · Ctrl+E to show error · Ctrl+C to exit")

	// Combine vertically
	content := lipgloss.JoinVertical(
		lipgloss.Center,
		title,
		subtitle,
		inputBox,
		hint,
	)

	// Status bar at bottom
	statusBar := m.renderStatusBar()

	// Place content in center, status at bottom
	mainContent := lipgloss.Place(m.width, m.height-1, lipgloss.Center, lipgloss.Center, content)

	return lipgloss.JoinVertical(
		lipgloss.Left,
		mainContent,
		statusBar,
	)
}

func (m Model) renderChatScreen() string {
	var mainContent string

	if m.working {
		progressBar := lipgloss.NewStyle().
			Width(m.width - 4).
			Align(lipgloss.Center).
			Render(m.progress.ViewAs(m.progressValue))

		chatContent := m.viewport.View()

		chatWidth := m.width - 4
		if m.showAgentPanel {
			chatWidth = m.width - 34
		}

		chatContainer := lipgloss.NewStyle().
			Width(chatWidth).
			Height(m.height - 6).
			Render(chatContent)

		if m.showAgentPanel {
			agentPanel := m.renderAgentPanel()
			mainContent = lipgloss.JoinHorizontal(lipgloss.Top, chatContainer, agentPanel)
		} else {
			mainContent = chatContainer
		}

		mainContent = lipgloss.JoinVertical(lipgloss.Left, progressBar, mainContent)
	} else {
		chatContent := m.viewport.View()

		chatWidth := m.width - 4
		if m.showAgentPanel {
			chatWidth = m.width - 34
		}

		chatContainer := lipgloss.NewStyle().
			Width(chatWidth).
			Height(m.height - 4).
			Render(chatContent)

		if m.showAgentPanel {
			agentPanel := m.renderAgentPanel()
			mainContent = lipgloss.JoinHorizontal(lipgloss.Top, chatContainer, agentPanel)
		} else {
			mainContent = chatContainer
		}
	}

	inputStyle := inputBoxStyle
	if m.inputFocused {
		inputStyle = inputBoxFocusedStyle
	}
	inputBox := lipgloss.NewStyle().
		Width(m.width).
		Align(lipgloss.Center).
		Padding(0, 2).
		Render(inputStyle.Render(m.textInput.View()))

	statusBar := m.renderStatusBar()

	return lipgloss.JoinVertical(
		lipgloss.Left,
		mainContent,
		inputBox,
		statusBar,
	)
}

func (m Model) renderErrorPopup() string {
	if m.err == nil {
		return ""
	}

	title := errorTitleStyle.Render("⚠️  Error Details")

	// Format error message with word wrap
	errMsg := m.err.Error()
	if len(errMsg) > 500 {
		errMsg = errMsg[:500] + "..."
	}

	content := lipgloss.NewStyle().
		Foreground(colorText).
		Width(66).
		Render(errMsg)

	hint := lipgloss.NewStyle().
		Foreground(colorTextMuted).
		Faint(true).
		MarginTop(1).
		Render("Press Enter or Esc to close")

	popup := lipgloss.JoinVertical(
		lipgloss.Left,
		title,
		"",
		content,
		"",
		hint,
	)

	return errorPopupStyle.Render(popup)
}

func (m Model) renderHelpPopup() string {
	title := lipgloss.NewStyle().
		Bold(true).
		Foreground(colorText).
		MarginBottom(1).
		Render("⌨️  Keyboard Shortcuts")

	helpContent := m.help.View(m.keys)

	hint := lipgloss.NewStyle().
		Foreground(colorTextMuted).
		Faint(true).
		MarginTop(1).
		Render("Press any key to close")

	popup := lipgloss.JoinVertical(
		lipgloss.Left,
		title,
		"",
		helpContent,
		"",
		hint,
	)

	return helpPopupStyle.Render(popup)
}

func (m Model) renderSessionList() string {
	if len(m.sessions) == 0 {
		title := lipgloss.NewStyle().
			Bold(true).
			Foreground(colorText).
			MarginBottom(1).
			Render("📁 Sessions")

		content := lipgloss.NewStyle().
			Foreground(colorTextMuted).
			Render("No sessions available")

		hint := lipgloss.NewStyle().
			Foreground(colorTextMuted).
			Faint(true).
			MarginTop(1).
			Render("Press Esc to close")

		popup := lipgloss.JoinVertical(
			lipgloss.Left,
			title,
			"",
			content,
			"",
			hint,
		)

		return helpPopupStyle.Render(popup)
	}

	var items []list.Item
	for _, session := range m.sessions {
		items = append(items, sessionItem{model: session})
	}

	sessionList := m.sessionList
	sessionList.SetItems(items)
	sessionList.SetSize(60, min(20, len(items)+5))

	hint := lipgloss.NewStyle().
		Foreground(colorTextMuted).
		Faint(true).
		MarginTop(1).
		Render("↑↓ to navigate · Enter to select · Esc to close")

	popup := lipgloss.JoinVertical(
		lipgloss.Left,
		sessionList.View(),
		hint,
	)

	return helpPopupStyle.Render(popup)
}

func (m Model) renderAgentPanel() string {
	if len(m.agents) == 0 {
		return agentPanelStyle.Render(
			agentPanelTitleStyle.Render("Active Agents") + "\n" +
				agentItemStyle.Render("No agents active"))
	}

	var b strings.Builder
	b.WriteString(agentPanelTitleStyle.Render("Active Agents") + "\n\n")

	for _, agent := range m.agents {
		statusEmoji := "⏳"
		switch agent.Status {
		case "completed":
			statusEmoji = "✅"
		case "error":
			statusEmoji = "❌"
		case "active", "running":
			statusEmoji = "⚡"
		}

		line := fmt.Sprintf("%s %s %s", getAgentEmoji(agent.Type), agent.Type, statusEmoji)
		if agent.Task != "" {
			line += fmt.Sprintf("\n   %s", lipgloss.NewStyle().Faint(true).Render(truncate(agent.Task, 20)))
		}
		b.WriteString(agentItemStyle.Render(line) + "\n\n")
	}

	return agentPanelStyle.Render(b.String())
}

func (m Model) renderStatusBar() string {
	var parts []string

	// Connection status
	statusIcon := "●"
	statusColor := colorUserBubble
	errorText := ""
	if m.err != nil {
		statusIcon = "✗"
		statusColor = lipgloss.Color("#ff4d4d")
		// Show helpful error message
		errStr := m.err.Error()
		if strings.Contains(errStr, "API key") || strings.Contains(errStr, "not set") {
			errorText = "✗ API Key Missing - Run 'bun run setup' in server/"
		} else if strings.Contains(errStr, "connect") || strings.Contains(errStr, "connection") {
			errorText = "✗ Server Not Running - Start with 'bun run server:dev'"
		} else {
			errorText = "✗ " + truncate(errStr, 50)
		}
		parts = append(parts, lipgloss.NewStyle().Foreground(statusColor).Render(errorText))
	} else {
		parts = append(parts, lipgloss.NewStyle().Foreground(statusColor).Render(statusIcon+" Connected"))
	}

	// Status message
	if m.status != "" && m.status != "Ready" {
		parts = append(parts, m.status)
	}

	// Token count
	if m.tokens > 0 {
		parts = append(parts, fmt.Sprintf("%d tokens", m.tokens))
	}

	// Model info
	parts = append(parts, "Opus")

	// Help hint
	parts = append(parts, "Tab: agents · ?: help · Ctrl+E: error")

	statusText := strings.Join(parts, " · ")

	return statusBarStyle.Width(m.width).Render(statusText)
}

func (m Model) renderMessages() string {
	var b strings.Builder

	for _, msg := range m.messages {
		var style lipgloss.Style
		var prefix string

		switch msg.Role {
		case "user":
			style = userBubbleStyle
			prefix = "You"
		case "assistant":
			style = assistantBubbleStyle
			prefix = "🤖 Assistant"
		case "agent":
			style = agentBubbleStyle
			prefix = fmt.Sprintf("%s %s", getAgentEmoji(msg.AgentType), msg.AgentType)
		case "system":
			style = lipgloss.NewStyle().Foreground(colorTextMuted)
			prefix = "⚙️ System"
		default:
			// Skip unknown/empty messages
			continue
		}

		// Skip empty content
		if strings.TrimSpace(msg.Content) == "" {
			continue
		}

		// Build message line
		var line string
		if msg.Role == "user" {
			// User messages on right
			bubble := style.Render(msg.Content)
			timestamp := timestampStyle.Render(msg.Timestamp)
			line = lipgloss.JoinVertical(lipgloss.Right, bubble, timestamp)
		} else if msg.Role == "assistant" {
			// Assistant messages on left with icon
			bubble := style.Render(msg.Content)
			timestamp := timestampStyle.Render(msg.Timestamp)
			line = lipgloss.JoinVertical(lipgloss.Left, bubble, timestamp)
		} else {
			// System/agent messages inline
			line = style.Render(fmt.Sprintf("[%s] %s: %s", msg.Timestamp, prefix, msg.Content))
		}

		b.WriteString(line + "\n\n")
	}

	return b.String()
}

func getAgentEmoji(agentType string) string {
	switch strings.ToLower(agentType) {
	case "explorer":
		return "🔍"
	case "coder":
		return "✏️"
	case "reviewer":
		return "✅"
	case "orchestrator":
		return "🎯"
	default:
		return "🤖"
	}
}

func truncate(s string, maxLen int) string {
	if len(s) <= maxLen {
		return s
	}
	return s[:maxLen-3] + "..."
}

func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}
