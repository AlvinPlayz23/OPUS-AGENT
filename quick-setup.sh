#!/bin/bash
# Quick setup script - creates config directly

CONFIG_DIR="$HOME/.opus"
CONFIG_FILE="$CONFIG_DIR/config.json"

mkdir -p "$CONFIG_DIR"

cat > "$CONFIG_FILE" << 'EOF'
{
  "provider": "openai",
  "model": "gpt-4",
  "apiKey": "YOUR_API_KEY_HERE",
  "bashApproval": "dangerous",
  "maxToolCalls": 50
}
EOF

echo "✅ Config created at: $CONFIG_FILE"
echo ""
echo "📝 EDIT THE FILE and replace YOUR_API_KEY_HERE with your actual OpenAI API key"
echo "   Get your key from: https://platform.openai.com/api-keys"
echo ""
echo "Example:"
echo '  "apiKey": "sk-abc123..."'
