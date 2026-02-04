package main

import (
	"fmt"
	"os"

	tea "github.com/charmbracelet/bubbletea"
	"opus/internal/client"
	"opus/internal/tui"
)

func main() {
	// Discover server
	baseURL, err := client.DiscoverServer()
	if err != nil {
		fmt.Fprintf(os.Stderr, "❌ Error: %v\n", err)
		fmt.Fprintln(os.Stderr, "Please start the Opus server first:")
		fmt.Fprintln(os.Stderr, "  cd server && npm run dev")
		os.Exit(1)
	}

	fmt.Printf("🔌 Connected to Opus server at %s\n", baseURL)

	// Create client
	c := client.New(baseURL)

	// Create session
	session, err := c.CreateSession(getCwd())
	if err != nil {
		fmt.Fprintf(os.Stderr, "❌ Failed to create session: %v\n", err)
		os.Exit(1)
	}

	fmt.Printf("📁 Session created: %s\n", session.ID)

	// Run TUI
	m := tui.New(c)
	p := tea.NewProgram(m, tea.WithAltScreen())

	if _, err := p.Run(); err != nil {
		fmt.Fprintf(os.Stderr, "❌ Error running TUI: %v\n", err)
		os.Exit(1)
	}
}

func getCwd() string {
	cwd, err := os.Getwd()
	if err != nil {
		return "."
	}
	return cwd
}
