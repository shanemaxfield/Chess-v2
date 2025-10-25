# Chess Tutor - Stockfish Edition

A chess coaching application that combines **Stockfish engine analysis** with **Claude AI explanations**. Ask for the best move in any position and see it demonstrated with arrows, plus get a clear explanation of why it's strong.

## Features

✅ **Stockfish Integration** - Top engine analysis (depth 15)  
✅ **Visual Move Demonstration** - Arrows show the best move  
✅ **AI Explanations** - Claude explains WHY the move is strong  
✅ **Position Evaluation** - Live eval bar  
✅ **Interactive Board** - Drag and drop pieces  
✅ **Quick Actions** - One-click common questions  

## Architecture

```
Frontend (HTML/CSS/JS)
├── Interactive chessboard
├── Canvas-based arrow rendering
└── Chat interface

Backend (Node.js + Express)
├── Stockfish engine
├── Claude API integration
└── REST API endpoint
```

## Setup Instructions

### Prerequisites

- Node.js 16+ installed
- Anthropic API key (get from https://console.anthropic.com/)

### Backend Setup

1. **Navigate to backend folder:**
   ```bash
   cd backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Create `.env` file:**
   ```bash
   cp .env.example .env
   ```

4. **Edit `.env` and add your API key:**
   ```
   ANTHROPIC_API_KEY=sk-ant-your-key-here
   PORT=3000
   ```

5. **Start the server:**
   ```bash
   npm start
   ```

   You should see:
   ```
   Initializing Stockfish...
   Stockfish initialized
   Server running on http://localhost:3000
   Stockfish ready for analysis
   ```

### Frontend Setup

1. **Navigate to frontend folder:**
   ```bash
   cd frontend
   ```

2. **Open `index.html` in your browser:**
   - Just double-click the file, OR
   - Use a local server: `python -m http.server 8080` or `npx serve`

3. **Access the app:**
   - Open `http://localhost:8080` (if using a server)
   - Or just open the HTML file directly

## How to Use

1. **Set up a position:**
   - Drag pieces on the board
   - OR start from the default position

2. **Ask for analysis:**
   - Click "Best Move" quick button
   - OR type "What's the best move?"
   - OR ask "Analyze this position"

3. **See the results:**
   - Green arrow shows the best move
   - Evaluation updates (+1.5, -0.3, etc.)
   - Chat explains WHY the move is strong
   - See the continuation line

## Example Questions

- "What's the best move?"
- "Analyze this position"
- "What should I be looking for?"
- "How should White continue?"
- "Is there a better plan?"

## API Endpoint

### POST `/api/analyze`

**Request:**
```json
{
  "fen": "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1",
  "question": "What's the best move?"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "move": {
      "uci": "e7e5",
      "from": "e7",
      "to": "e5",
      "promotion": null
    },
    "evaluation": 0.2,
    "principalVariation": ["e7e5", "g1f3", "b8c6", "f1c4"],
    "explanation": "e5 is the most principled response...",
    "depth": 15
  }
}
```

## Tech Stack

**Frontend:**
- Vanilla JavaScript (no frameworks)
- Chessboard.js - board UI
- Chess.js - move validation
- HTML5 Canvas - arrow rendering

**Backend:**
- Node.js + Express
- Stockfish.js - chess engine
- Anthropic Claude API - explanations

## Customization

### Adjust Stockfish Depth

In `server.js`, change the depth parameter:
```javascript
const analysis = await analyzePosition(fen, 20); // Deeper = slower but more accurate
```

### Change Arrow Colors

In `app.js`, modify the `drawArrow` function:
```javascript
drawArrow(data.move.from, data.move.to, '#ff6b6b', 10); // Red arrow
```

### Modify Explanation Style

Edit the system prompt in `server.js`:
```javascript
system: `You are an elite chess coach...`
```

## Troubleshooting

**"Error: Analysis failed"**
- Make sure backend server is running on port 3000
- Check that your API key is set in `.env`

**Arrows not showing**
- Try clicking "Clear Arrows" then asking again
- Check browser console for errors

**Slow analysis**
- Reduce Stockfish depth (default is 15)
- Analysis takes 1-3 seconds normally

## Next Steps

This is a working prototype. You can add:

1. **Multiple move suggestions** - Show top 3 moves
2. **Variation explorer** - Click to play out suggested lines
3. **Opening book** - Detect openings and explain them
4. **Saved positions** - Bookmark interesting positions
5. **User profiles** - Save ELO and preferences
6. **S3 Integration** - Add curated content by position type

## License

Do whatever you want with this code!
