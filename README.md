# OPUS - AI Coding Agent

**Multi-agent coding assistant with zero-flicker Go TUI + TypeScript HTTP Server**

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    GO BUBBLE TEA TUI                       │
│                      ./cmd/opus                             │
│  • Zero flickering with Elm architecture                   │
│  • HTTP client with auto-discovery                         │
│  • SSE event streaming                                       │
└─────────────────────────────────────────────────────────────┘
                              │ HTTP + SSE
                              │ localhost:7373 (auto-detected)
                              ▼
┌─────────────────────────────────────────────────────────────┐
│           TYPESCRIPT HTTP SERVER                            │
│                      ./server                              │
│  • Express + AI SDK v6                                      │
│  • Multi-agent system (Orchestrator, Explorer, Coder)     │
│  • File tools + bash execution                               │
│  • Session persistence                                       │
└─────────────────────────────────────────────────────────────┘
```

## 🚀 Quick Start

### Prerequisites
- Node.js >= 20.0.0
- Go >= 1.21
- OpenAI API key

### Installation
```bash
npm run install:all
```

### Running

**Terminal 1 - Start Server:**
```bash
npm run server:dev
```

**Terminal 2 - Start TUI:**
```bash
npm run client:run
```

## 📁 Project Structure

```
opus/
├── server/              # TypeScript HTTP Server
│   ├── src/
│   │   ├── agents/     # Agent system
│   │   ├── tools/      # File tools
│   │   ├── sessions/   # Session management
│   │   └── index.ts    # Express server
│   └── package.json
│
├── cmd/opus/           # Go TUI Client
│   ├── internal/
│   │   ├── client/     # HTTP client
│   │   ├── models/     # Data models
│   │   └── tui/        # Bubble Tea UI
│   └── main.go
│
└── package.json        # Root monorepo config
```

## 🎯 Key Features

- **Zero Flicker**: Go Bubble Tea TUI with smooth rendering
- **Port Auto-Detection**: Server finds available port (7373-7399)
- **Session Storage**: Saves to `~/.opus/sessions/YYYY-MM-DD/`
- **Multi-Agent**: Orchestrator, Explorer, Coder, Reviewer
- **Real-Time**: SSE streaming for live updates
- **Tools**: read, write, edit, bash, list-dir

## 📡 API Endpoints

- `GET /health` - Health check
- `POST /sessions` - Create session
- `POST /chat` - Send message (returns SSE)
- `GET /events/:id` - SSE stream

## 📄 Documentation

- [IMPLEMENTATION.md](IMPLEMENTATION.md) - Technical details
- [subagent-report.md](subagent-report.md) - Build report

## ⚡ Tech Stack

**Client:** Go + Bubble Tea + Lipgloss  
**Server:** TypeScript + Express + AI SDK v6  
**Protocol:** HTTP + Server-Sent Events  
**Storage:** JSON files in ~/.opus/

---

**Built with ❤️ for developers who hate flickering TUIs**
