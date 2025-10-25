require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const Stockfish = require('stockfish');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Rate limiting
const limiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 20 // 20 requests per minute
});
app.use('/api/', limiter);

// Initialize Stockfish
let stockfish = null;

function initStockfish() {
    return new Promise((resolve) => {
        stockfish = Stockfish();
        stockfish.onmessage = (message) => {
            if (message === 'uciok') {
                console.log('Stockfish initialized');
                resolve();
            }
        };
        stockfish.postMessage('uci');
    });
}

// Analyze position with Stockfish
function analyzePosition(fen, depth = 15) {
    return new Promise((resolve) => {
        let bestMove = null;
        let evaluation = null;
        let principalVariation = [];
        let topMoves = [];

        const messageHandler = (message) => {
            // Parse evaluation
            if (message.includes('score cp')) {
                const match = message.match(/score cp (-?\d+)/);
                if (match) {
                    evaluation = parseInt(match[1]) / 100; // Convert centipawns to pawns
                }
            }
            
            if (message.includes('score mate')) {
                const match = message.match(/score mate (-?\d+)/);
                if (match) {
                    evaluation = `M${match[1]}`; // Mate in X moves
                }
            }

            // Parse principal variation
            if (message.includes('pv')) {
                const pvMatch = message.match(/pv (.+)/);
                if (pvMatch) {
                    principalVariation = pvMatch[1].split(' ').slice(0, 5); // First 5 moves
                }
            }

            // Parse best move
            if (message.startsWith('bestmove')) {
                const parts = message.split(' ');
                bestMove = parts[1];
                
                stockfish.onmessage = null;
                
                resolve({
                    bestMove,
                    evaluation,
                    principalVariation,
                    depth
                });
            }
        };

        stockfish.onmessage = messageHandler;
        
        // Send position to Stockfish
        stockfish.postMessage('ucinewgame');
        stockfish.postMessage(`position fen ${fen}`);
        stockfish.postMessage(`go depth ${depth}`);
    });
}

// Convert UCI move to human readable
function uciToReadable(uciMove) {
    const from = uciMove.substring(0, 2);
    const to = uciMove.substring(2, 4);
    const promotion = uciMove.length > 4 ? uciMove[4] : null;
    
    return { from, to, promotion };
}

// Call OpenAI API
async function explainMove(fen, moveData, userQuestion) {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.ANTHROPIC_API_KEY}`
        },
        body: JSON.stringify({
            model: 'gpt-4o',
            max_tokens: 200,
            messages: [{
                role: 'system',
                content: `You are an elite chess coach. Give BRIEF, actionable chess advice.

RESPONSE FORMAT:
1. **Best Move**: [Move] - [1 sentence explanation]
2. **Why Strong**: [Key tactical/positional reason]
3. **Explore**: [2-3 alternative moves to consider]

Keep responses under 50 words. Focus on practical insights, not theory.

Evaluation guide:
- 0.0 = equal position
- +1.0 = White is up about a pawn  
- -1.0 = Black is up about a pawn
- M5 = Mate in 5 moves`
            }, {
                role: 'user',
                content: `Position: ${fen}
Best Move: ${moveData.bestMove} (${moveData.from}→${moveData.to})
Eval: ${moveData.evaluation}
Line: ${moveData.principalVariation.slice(0, 3).join(' ')}

Question: ${userQuestion}

Give a brief, structured analysis.`
            }]
        })
    });

    if (!response.ok) {
        const errorText = await response.text();
        console.error('OpenAI API error:', response.status, errorText);
        throw new Error(`OpenAI API request failed: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
}

// Main endpoint
app.post('/api/analyze', async (req, res) => {
    try {
        const { fen, question = "What's the best move?" } = req.body;

        if (!fen) {
            return res.status(400).json({ error: 'FEN position required' });
        }

        // Analyze with Stockfish
        console.log('Analyzing position:', fen);
        const analysis = await analyzePosition(fen, 15);
        
        // Convert UCI to readable format
        const moveInfo = uciToReadable(analysis.bestMove);
        
        // Get explanation from Claude
        const explanation = await explainMove(fen, {
            ...analysis,
            ...moveInfo
        }, question);

        // Return structured response
        res.json({
            success: true,
            data: {
                move: {
                    uci: analysis.bestMove,
                    from: moveInfo.from,
                    to: moveInfo.to,
                    promotion: moveInfo.promotion
                },
                evaluation: analysis.evaluation,
                principalVariation: analysis.principalVariation,
                explanation: explanation,
                depth: analysis.depth
            }
        });

    } catch (error) {
        console.error('Analysis error:', error);
        res.status(500).json({ 
            success: false,
            error: error.message 
        });
    }
});

// Health check
app.get('/health', (req, res) => {
    res.json({ 
        status: 'ok',
        stockfish: stockfish ? 'initialized' : 'not initialized'
    });
});

// Start server
async function startServer() {
    console.log('Initializing Stockfish...');
    await initStockfish();
    
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
        console.log('Stockfish ready for analysis');
    });
}

startServer();
