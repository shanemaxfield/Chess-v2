// Chess game instance
let game = new Chess();
let board = null;
let canvas = null;
let ctx = null;

// Backend API URL
const API_URL = 'http://localhost:3000';

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    initBoard();
    initCanvas();
    initEventListeners();
    updateStatus();
    
    // Auto-evaluate starting position
    setTimeout(() => evaluatePosition(), 1000);
});

function initBoard() {
    const config = {
        draggable: true,
        position: 'start',
        onDragStart: onDragStart,
        onDrop: onDrop,
        onSnapEnd: onSnapEnd,
        pieceTheme: 'https://chessboardjs.com/img/chesspieces/wikipedia/{piece}.png',
        onError: function(error) {
            console.error('Chessboard error:', error);
        }
    };
    board = Chessboard('board', config);
    
    // Debug piece loading and retry if needed
    setTimeout(() => {
        console.log('Board position:', board.position());
        const pieceCount = document.querySelectorAll('#board .piece').length;
        console.log('Board pieces:', pieceCount);
        
        // If no pieces loaded, try multiple alternatives
        if (pieceCount === 0) {
            console.log('No pieces loaded, trying alternative themes...');
            board.destroy();
            
            const alternatives = [
                'https://unpkg.com/@chrisoakman/chessboardjs@1.0.0/dist/img/chesspieces/wikipedia/{piece}.png',
                'https://cdn.jsdelivr.net/npm/chessboardjs@1.0.0/img/chesspieces/wikipedia/{piece}.png',
                'https://chessboardjs.com/img/chesspieces/wikipedia/{piece}.png'
            ];
            
            let currentAlt = 0;
            const tryNext = () => {
                if (currentAlt < alternatives.length) {
                    console.log(`Trying alternative ${currentAlt + 1}:`, alternatives[currentAlt]);
                    const altConfig = {
                        ...config,
                        pieceTheme: alternatives[currentAlt]
                    };
                    board = Chessboard('board', altConfig);
                    currentAlt++;
                    
                    setTimeout(() => {
                        const newPieceCount = document.querySelectorAll('#board .piece').length;
                        if (newPieceCount === 0 && currentAlt < alternatives.length) {
                            tryNext();
                        } else if (newPieceCount > 0) {
                            console.log('Pieces loaded successfully!');
                        }
                    }, 1000);
                } else {
                    console.error('All piece themes failed to load');
                }
            };
            
            tryNext();
        }
    }, 1000);
}

function initCanvas() {
    canvas = document.getElementById('arrowCanvas');
    ctx = canvas.getContext('2d');
    canvas.width = 600;
    canvas.height = 600;
}

function onDragStart(source, piece, position, orientation) {
    if (game.game_over()) return false;
    
    if ((game.turn() === 'w' && piece.search(/^b/) !== -1) ||
        (game.turn() === 'b' && piece.search(/^w/) !== -1)) {
        return false;
    }
}

function onDrop(source, target) {
    const move = game.move({
        from: source,
        to: target,
        promotion: 'q'
    });
    
    if (move === null) return 'snapback';
    
    updateStatus();
    clearArrows();
    
    // Automatically evaluate position after each move
    evaluatePosition();
}

function onSnapEnd() {
    board.position(game.fen());
}

function updateStatus() {
    // Status updates are now handled by the evaluation bar
}

// Arrow drawing functions
function clearArrows() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function squareToCoords(square) {
    const file = square.charCodeAt(0) - 97; // a=0, b=1, etc.
    const rank = 8 - parseInt(square[1]); // 8=0, 7=1, etc.
    
    const squareSize = 600 / 8;
    const x = file * squareSize + squareSize / 2;
    const y = rank * squareSize + squareSize / 2;
    
    return { x, y };
}

function drawArrow(from, to, color = '#4a9eff', lineWidth = 8) {
    const fromCoords = squareToCoords(from);
    const toCoords = squareToCoords(to);
    
    // Calculate arrow head
    const angle = Math.atan2(toCoords.y - fromCoords.y, toCoords.x - fromCoords.x);
    const headLength = 25;
    
    // Shorten the arrow so it doesn't overlap pieces
    const shortenBy = 35;
    const dx = toCoords.x - fromCoords.x;
    const dy = toCoords.y - fromCoords.y;
    const length = Math.sqrt(dx * dx + dy * dy);
    const ratio = (length - shortenBy) / length;
    
    const endX = fromCoords.x + dx * ratio;
    const endY = fromCoords.y + dy * ratio;
    
    const startX = fromCoords.x + dx * (shortenBy / length);
    const startY = fromCoords.y + dy * (shortenBy / length);
    
    // Draw line
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.8;
    
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    
    // Draw arrow head
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(endX, endY);
    ctx.lineTo(
        endX - headLength * Math.cos(angle - Math.PI / 6),
        endY - headLength * Math.sin(angle - Math.PI / 6)
    );
    ctx.lineTo(
        endX - headLength * Math.cos(angle + Math.PI / 6),
        endY - headLength * Math.sin(angle + Math.PI / 6)
    );
    ctx.closePath();
    ctx.fill();
    
    ctx.globalAlpha = 1.0;
}

function highlightSquare(square, color = '#4a9eff') {
    const coords = squareToCoords(square);
    const squareSize = 600 / 8;
    
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.6;
    
    ctx.strokeRect(
        coords.x - squareSize / 2 + 2,
        coords.y - squareSize / 2 + 2,
        squareSize - 4,
        squareSize - 4
    );
    
    ctx.globalAlpha = 1.0;
}

// Event listeners
function initEventListeners() {
    document.getElementById('resetBtn').addEventListener('click', function() {
        game.reset();
        board.start();
        updateStatus();
        clearArrows();
        updateEvaluation('0.0');
        
        // Auto-evaluate starting position
        setTimeout(() => evaluatePosition(), 100);
    });
    
    document.getElementById('flipBtn').addEventListener('click', function() {
        board.flip();
        clearArrows(); // Clear arrows as they won't align after flip
    });
    
    document.getElementById('clearArrowsBtn').addEventListener('click', clearArrows);
    
    document.getElementById('chatInput').addEventListener('keypress', function(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });
    
    document.getElementById('sendBtn').addEventListener('click', sendMessage);
    
    // Quick action buttons
    document.querySelectorAll('.quick-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const question = this.dataset.question;
            document.getElementById('chatInput').value = question;
            sendMessage();
        });
    });
}

async function sendMessage() {
    const input = document.getElementById('chatInput');
    const message = input.value.trim();
    
    if (!message) return;
    
    addMessage('You', message, 'user');
    input.value = '';
    
    const currentFEN = game.fen();
    const loadingId = addMessage('Coach', 'Analyzing with Stockfish...', 'loading');
    
    const sendBtn = document.getElementById('sendBtn');
    sendBtn.disabled = true;
    
    try {
        const response = await fetch(`${API_URL}/api/analyze`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                fen: currentFEN,
                question: message
            })
        });
        
        if (!response.ok) {
            throw new Error('Analysis failed');
        }
        
        const result = await response.json();
        removeMessage(loadingId);
        
        if (result.success) {
            displayAnalysis(result.data);
        } else {
            throw new Error(result.error);
        }
        
    } catch (error) {
        removeMessage(loadingId);
        addMessage('System', `Error: ${error.message}. Make sure the backend server is running on port 3000.`, 'assistant');
    } finally {
        sendBtn.disabled = false;
    }
}

function displayAnalysis(data) {
    // Draw arrow for best move
    clearArrows();
    drawArrow(data.move.from, data.move.to, '#4ade80', 10);
    highlightSquare(data.move.from, '#4ade80');
    highlightSquare(data.move.to, '#4ade80');
    
    // Update evaluation display
    updateEvaluation(data.evaluation);
    
    // Create interactive message
    const moveNotation = formatMove(data.move.from, data.move.to);
    const continuation = data.principalVariation.slice(0, 3).join(' ');
    
    let messageHTML = `
        <div class="analysis-card">
            <div class="best-move">
                <strong>🎯 Best Move:</strong> ${moveNotation}
                <span class="eval-badge">${formatEvaluation(data.evaluation)}</span>
            </div>
            <div class="explanation">${data.explanation}</div>
            <div class="quick-actions">
                <button class="action-btn" onclick="askQuestion('Show me alternatives')">🔄 Alternatives</button>
                <button class="action-btn" onclick="askQuestion('Explain the tactics')">⚔️ Tactics</button>
                <button class="action-btn" onclick="askQuestion('What should I watch for?')">👀 Watch For</button>
            </div>
            ${continuation ? `<div class="continuation">📈 Line: ${continuation}</div>` : ''}
        </div>
    `;
    
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message assistant';
    messageDiv.innerHTML = messageHTML;
    
    document.getElementById('chatMessages').appendChild(messageDiv);
    scrollToBottom();
}

function formatMove(from, to) {
    // Simple move notation
    return `${from} → ${to}`;
}

function formatEvaluation(evaluation) {
    if (typeof evaluation === 'string' && evaluation.startsWith('M')) {
        return evaluation;
    }
    const numEval = parseFloat(evaluation);
    return numEval > 0 ? `+${numEval.toFixed(1)}` : numEval.toFixed(1);
}

function askQuestion(question) {
    document.getElementById('messageInput').value = question;
    sendMessage();
}

// Simple arrow key navigation
document.addEventListener('keydown', function(event) {
    // Only handle arrow keys when not typing in input fields
    if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') {
        return;
    }
    
    if (event.key === 'ArrowLeft') {
        event.preventDefault();
        // Undo last move
        game.undo();
        board.position(game.fen());
        updateStatus();
        clearArrows();
        evaluatePosition();
    } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        // This would require move history - for now just show a message
        console.log('Right arrow - would go forward if we had move history');
    }
});

// Auto-evaluate position after each move
async function evaluatePosition() {
    const currentFEN = game.fen();
    
    // Show loading state
    const evalText = document.getElementById('evalText');
    evalText.textContent = '...';
    evalText.className = 'loading';
    
    try {
        const response = await fetch(`${API_URL}/api/analyze`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                fen: currentFEN,
                question: "Evaluate this position"
            })
        });
        
        if (!response.ok) {
            throw new Error('Evaluation failed');
        }
        
        const result = await response.json();
        
        if (result.success) {
            // Update evaluation display only (no arrows for auto-evaluation)
            updateEvaluation(result.data.evaluation);
        }
        
    } catch (error) {
        console.error('Auto-evaluation error:', error);
        // Reset evaluation on error
        evalText.textContent = '0.0';
        evalText.className = '';
        document.getElementById('evalFill').style.height = '0%';
    }
}

function updateEvaluation(evaluation) {
    const evalText = document.getElementById('evalText');
    const evalFill = document.getElementById('evalFill');
    
    if (typeof evaluation === 'string' && evaluation.startsWith('M')) {
        evalText.textContent = evaluation;
        evalText.className = 'mate';
        evalFill.style.height = '0%';
        evalFill.style.background = '#dc2626';
        return;
    }
    
    const numEval = parseFloat(evaluation);
    const displayText = numEval > 0 ? `+${numEval.toFixed(1)}` : numEval.toFixed(1);
    evalText.textContent = displayText;
    evalText.className = '';
    
    // Calculate bar height (0-100% based on evaluation)
    // Cap at ±5.0 for visual purposes
    const cappedEval = Math.max(-5.0, Math.min(5.0, numEval));
    const percentage = Math.abs(cappedEval) * 10; // 5.0 = 50%
    
    if (numEval > 0) {
        // White advantage - fill from center upward
        evalFill.style.bottom = '50%';
        evalFill.style.height = `${percentage}%`;
        evalFill.style.background = 'linear-gradient(0deg, #10b981 0%, #34d399 100%)';
    } else if (numEval < 0) {
        // Black advantage - fill from center downward
        evalFill.style.bottom = `${50 - percentage}%`;
        evalFill.style.height = `${percentage}%`;
        evalFill.style.background = 'linear-gradient(0deg, #dc2626 0%, #f87171 100%)';
    } else {
        // Equal position
        evalFill.style.height = '0%';
        evalFill.style.background = '#6b7280';
    }
}

function updateEvaluationColor(evaluation) {
    const evalElement = document.getElementById('evaluation');
    evalElement.classList.remove('positive', 'negative', 'mate');
    
    if (typeof evaluation === 'number') {
        if (evaluation > 0.3) {
            evalElement.classList.add('positive');
        } else if (evaluation < -0.3) {
            evalElement.classList.add('negative');
        }
    }
}

function addMessage(sender, text, type) {
    const messagesDiv = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    const messageId = 'msg-' + Date.now();
    
    messageDiv.id = messageId;
    messageDiv.className = `message ${type}`;
    messageDiv.innerHTML = `<strong>${sender}:</strong> ${text}`;
    
    messagesDiv.appendChild(messageDiv);
    scrollToBottom();
    
    return messageId;
}

function removeMessage(messageId) {
    const message = document.getElementById(messageId);
    if (message) {
        message.remove();
    }
}

function scrollToBottom() {
    const messagesDiv = document.getElementById('chatMessages');
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}
