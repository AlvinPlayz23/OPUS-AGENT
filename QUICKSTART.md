## ✅ OPUS is Ready! Here's how to use it:

### 🚀 First Time Setup (REQUIRED)

You need to configure the API key before using OPUS:

```bash
# 1. Go to server directory
cd server

# 2. Run setup wizard
bun run setup
```

**Setup will ask:**
1. Provider (OpenAI or OpenAI-compatible like Groq)
2. API Key (get from https://platform.openai.com/api-keys)
3. Model (gpt-4, gpt-4-turbo, etc.)
4. Safety settings

### 🎯 Running OPUS

**Terminal 1 - Start Server:**
```bash
npm run server:dev
```

**Terminal 2 - Start TUI:**
```bash
npm run client:run
```

### 🐛 If You See "Error"

The error message now tells you exactly what's wrong:
- **"API Key Missing"** → Run `bun run setup` in server/
- **"Server Not Running"** → Start server first with `bun run server:dev`

### 📁 Project Structure

```
opus/
├── server/              # TypeScript HTTP Server
│   ├── src/
│   │   ├── setup.ts     # ← Setup wizard
│   │   └── index.ts     # Main server
│   └── package.json     # Has "setup" script
├── cmd/opus/           # Go TUI Client
└── README.md
```

### 🔧 What Was Fixed

1. ✅ Setup wizard created at `server/src/setup.ts`
2. ✅ Setup script added to `package.json`
3. ✅ TUI now shows **helpful error messages** instead of just "Error"
4. ✅ Server reads config from `~/.opus/config.json`

### 🎨 About Bubbles Components

You mentioned using more bubbles components! The TUI already uses:
- `viewport` - Scrollable chat
- `textinput` - Input field
- `spinner` - Loading indicator

**Can add:**
- `list` - For session history
- `help` - For keyboard shortcuts
- `progress` - For long operations
- `table` - For file listings

Want me to add more bubble components to make it even better?
