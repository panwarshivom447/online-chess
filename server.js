const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { Chess } = require('chess.js');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// --- FRONTEND CODE ---
const frontendCode = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Multiplayer Chess</title>
    <script src="https://code.jquery.com/jquery-3.6.0.min.js"></script>
    <link rel="stylesheet" href="https://unpkg.com/@chrisoakman/chessboardjs@1.0.0/dist/chessboard-1.0.0.min.css">
    <style>
        :root {
            --light-square: #ebecd0;
            --dark-square: #739552;
            --bg-color: #312e2b;
            --panel-bg: #262421;
        }
        
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background-color: var(--bg-color);
            color: #fff;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            margin: 0;
            padding: 20px;
            box-sizing: border-box;
        }
        
        #ui-container {
            background-color: var(--panel-bg);
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 4px 10px rgba(0,0,0,0.5);
            text-align: center;
            min-width: 350px;
        }

        /* Override Chessboard.js default colors */
        .white-1e1d7 { background-color: var(--light-square) !important; color: var(--dark-square) !important; }
        .black-3c85d { background-color: var(--dark-square) !important; color: var(--light-square) !important; }
        .premove-square { background-color: rgba(243, 40, 40, 0.7) !important; }

        button {
            background-color: #7fa650;
            color: white;
            border: none;
            padding: 12px 15px;
            margin: 5px 0;
            border-radius: 5px;
            cursor: pointer;
            font-size: 16px;
            font-weight: bold;
            width: 100%;
            transition: background-color 0.2s;
        }
        button:hover { background-color: #8cb759; }
        
        input[type="text"], select {
            padding: 12px;
            border: none;
            border-radius: 5px;
            width: 100%;
            font-size: 16px;
            background: #403d39;
            color: white;
            outline: none;
            box-sizing: border-box;
        }
        
        #status-message { color: #f39c12; margin-top: 15px; font-weight: bold; }
        #game-status { font-size: 20px; font-weight: bold; text-align: center; margin-bottom: 15px; }

        /* Game Layout container */
        #game-layout {
            display: flex;
            gap: 30px;
            align-items: stretch;
            justify-content: center;
            flex-wrap: wrap;
        }

        /* Lichess style Resizable Board */
        #board-wrapper {
            width: 450px;
            min-width: 250px;
            max-width: 800px;
            resize: both;
            overflow: hidden;
            aspect-ratio: 1 / 1;
            margin: 10px 0;
            box-shadow: 0 4px 10px rgba(0,0,0,0.5);
            border-radius: 3px;
        }
        #board { width: 100%; height: 100%; }

        /* Timers and Info */
        .player-info {
            display: flex;
            justify-content: space-between;
            align-items: center;
            background: #1f1e1b;
            padding: 10px 15px;
            border-radius: 5px;
            font-size: 18px;
            font-weight: bold;
        }
        .timer-box {
            background: #3c3a38;
            padding: 5px 10px;
            border-radius: 4px;
            font-family: monospace;
            font-size: 20px;
        }
        .btn-give-time {
            background-color: #403d39;
            width: auto;
            padding: 5px 10px;
            font-size: 12px;
            margin: 0 10px;
        }
        .btn-give-time:hover { background-color: #555; }

        /* Sidebar for Chat & Settings */
        #sidebar {
            display: flex;
            flex-direction: column;
            width: 320px;
            background-color: var(--panel-bg);
            border-radius: 10px;
            box-shadow: 0 4px 10px rgba(0,0,0,0.5);
            overflow: hidden;
        }

        /* Chat System */
        #chat-container {
            display: flex;
            flex-direction: column;
            height: 300px;
            flex-grow: 1;
        }
        #chat-messages {
            flex-grow: 1;
            background: #1f1e1b;
            padding: 15px;
            overflow-y: auto;
            font-size: 14px;
            display: flex;
            flex-direction: column;
            gap: 8px;
        }
        .msg { padding: 5px 8px; border-radius: 5px; max-width: 85%; word-wrap: break-word; }
        .msg-self { background: #739552; align-self: flex-end; }
        .msg-opp { background: #403d39; align-self: flex-start; }
        .msg-sys { background: transparent; color: #f39c12; align-self: center; font-style: italic; font-size: 12px; }
        
        #emoji-bar {
            display: flex;
            justify-content: space-around;
            padding: 8px;
            background: #2a2826;
            border-top: 1px solid #403d39;
        }
        .emoji-btn {
            background: none;
            font-size: 20px;
            padding: 0;
            width: auto;
            margin: 0;
        }
        .emoji-btn:hover { background: none; transform: scale(1.2); }
        
        #chat-input-area {
            display: flex;
            padding: 10px;
            background: #2a2826;
        }
        #chat-input { margin-right: 5px; }

        /* Settings inside sidebar */
        #settings-panel {
            padding: 15px;
            border-top: 2px solid #1f1e1b;
            background: #262421;
        }
        .setting-group { margin-bottom: 10px; }
        .setting-group label { display: block; margin-bottom: 5px; font-size: 13px; color: #ccc; }
    </style>
</head>
<body>
    <!-- MAIN MENU -->
    <div id="ui-container">
        <h1>Online Chess</h1>
        
        <div id="menu">
            <div style="margin-bottom: 15px; text-align: left;">
                <label style="color: #ccc; font-size: 14px; margin-bottom: 5px; display: block;">Select Time Control:</label>
                <select id="time-control" style="cursor: pointer;">
                    <option value="60">Bullet (1 min)</option>
                    <option value="180">Blitz (3 min)</option>
                    <option value="300">Blitz (5 min)</option>
                    <option value="600" selected>Rapid (10 min)</option>
                    <option value="1800">Classical (30 min)</option>
                </select>
            </div>

            <button id="btn-create-room">Create Room (Play with Friend)</button>
            <button id="btn-play-random">Play Random Opponent</button>
            
            <div style="margin: 15px 0; display: flex;">
                <input type="text" id="input-room-code" placeholder="Enter Room Code" style="margin-right: 10px;" />
                <button id="btn-join-room" style="margin: 0; width: 120px;">Join Room</button>
            </div>
            
            <div id="status-message"></div>
            
            <div id="invite-link-container" style="display: none; margin-top: 20px; background: #1f1e1b; padding: 10px; border-radius: 5px;">
                <p style="margin-top: 0;">Share this link or code with your friend:</p>
                <input type="text" id="invite-link" readonly style="margin-bottom: 5px;" />
                <strong id="invite-code-display" style="color: #7fa650;"></strong>
            </div>
        </div>
    </div>

    <!-- GAME LAYOUT -->
    <div id="game-container" style="display: none;">
        <div id="game-status">Connecting...</div>
        
        <div id="game-layout">
            <!-- Left Side: Board and Timers -->
            <div id="left-column">
                <div class="player-info" id="opponent-box">
                    <span>Opponent</span>
                    <div>
                        <button class="btn-give-time" id="btn-give-time">+15s</button>
                        <span class="timer-box" id="timer-opp">00:00</span>
                    </div>
                </div>
                
                <div id="board-wrapper">
                    <div id="board"></div>
                </div>
                
                <div class="player-info" id="my-box">
                    <span>You</span>
                    <span class="timer-box" id="timer-me">00:00</span>
                </div>
                <p style="font-size: 12px; color: #888; text-align: center; margin-top: 5px;">
                    Drag the bottom-right corner of the board to resize it.<br>
                    Right-click the board to cancel a premove.
                </p>
            </div>

            <!-- Right Side: Chat and Settings -->
            <div id="sidebar">
                <div id="chat-container">
                    <div id="chat-messages"></div>
                    <div id="emoji-bar">
                        <button class="emoji-btn" onclick="sendChat('👍')">👍</button>
                        <button class="emoji-btn" onclick="sendChat('😮')">😮</button>
                        <button class="emoji-btn" onclick="sendChat('😂')">😂</button>
                        <button class="emoji-btn" onclick="sendChat('👏')">👏</button>
                        <button class="emoji-btn" onclick="sendChat('🤬')">🤬</button>
                    </div>
                    <div id="chat-input-area">
                        <input type="text" id="chat-input" placeholder="Message..." />
                        <button id="btn-send-chat" style="width: 60px; margin: 0; padding: 8px;">Send</button>
                    </div>
                </div>

                <div id="settings-panel">
                    <div class="setting-group">
                        <label>Board Color</label>
                        <select id="board-color">
                            <option value="green">Chess.com Green</option>
                            <option value="wood">Classic Wood</option>
                            <option value="blue">Ocean Blue</option>
                            <option value="gray">Dark Gray</option>
                        </select>
                    </div>
                    <div class="setting-group" style="margin-bottom:0;">
                        <label>Piece Design</label>
                        <select id="piece-style">
                            <option value="neo">Neo</option>
                            <option value="classic">Classic</option>
                            <option value="wood">Wood</option>
                            <option value="glass">Glass</option>
                            <option value="gothic">Gothic</option>
                        </select>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- Scripts -->
    <script src="https://unpkg.com/@chrisoakman/chessboardjs@1.0.0/dist/chessboard-1.0.0.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/chess.js/0.10.3/chess.min.js"></script>
    <script src="/socket.io/socket.io.js"></script>
    <script>
        const socket = io();
        let board = null;
        let game = new Chess();
        let playerColor = null;
        let currentRoomId = null;
        let premove = null;
        let currentPieceStyle = 'neo';

        // Sounds
        const soundMove = new Audio('https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/move-self.mp3');
        const soundCapture = new Audio('https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/capture.mp3');
        const soundStart = new Audio('https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/game-start.mp3');
        const soundEnd = new Audio('https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/game-end.mp3');

        // DOM Elements
        const uiContainer = document.getElementById('ui-container');
        const gameContainer = document.getElementById('game-container');
        const statusMessage = document.getElementById('status-message');
        const gameStatus = document.getElementById('game-status');
        const inviteLinkContainer = document.getElementById('invite-link-container');
        const inviteLinkInput = document.getElementById('invite-link');
        const chatMessages = document.getElementById('chat-messages');
        const chatInput = document.getElementById('chat-input');
        const timeControlSelect = document.getElementById('time-control');
        
        // Auto-join via URL
        const urlParams = new URLSearchParams(window.location.search);
        const roomFromUrl = urlParams.get('room');
        if (roomFromUrl) {
            socket.emit('join_room', roomFromUrl);
            statusMessage.innerText = 'Joining room ' + roomFromUrl + '...';
        }

        // --- Customization & UI Logic ---
        
        // Lichess Style Resize Observer
        new ResizeObserver(() => {
            if (board) board.resize();
        }).observe(document.getElementById('board-wrapper'));

        // Board Colors
        const boardColors = {
            green: ['#ebecd0', '#739552'], wood: ['#f0d9b5', '#b58863'],
            blue: ['#dee3e6', '#8ca2ad'], gray: ['#cccccc', '#888888']
        };
        document.getElementById('board-color').addEventListener('change', (e) => {
            const [light, dark] = boardColors[e.target.value];
            document.documentElement.style.setProperty('--light-square', light);
            document.documentElement.style.setProperty('--dark-square', dark);
        });

        // Pieces
        document.getElementById('piece-style').addEventListener('change', (e) => {
            currentPieceStyle = e.target.value;
            if (board) initBoard(); 
        });

        function getPieceTheme(piece) {
            return 'https://images.chesscomfiles.com/chess-themes/pieces/' + currentPieceStyle + '/150/' + piece.toLowerCase() + '.png';
        }

        function initBoard() {
            const config = {
                draggable: true,
                position: game.fen() || 'start',
                orientation: playerColor,
                pieceTheme: getPieceTheme,
                onDragStart: onDragStart,
                onDrop: onDrop,
                onSnapEnd: onSnapEnd
            };
            board = Chessboard('board', config);
        }

        // --- Menus ---
        document.getElementById('btn-create-room').addEventListener('click', () => {
            const selectedTime = parseInt(timeControlSelect.value);
            socket.emit('create_room', selectedTime);
        });
        
        document.getElementById('btn-play-random').addEventListener('click', () => {
            const selectedTime = parseInt(timeControlSelect.value);
            socket.emit('play_random', selectedTime);
        });
        
        document.getElementById('btn-join-room').addEventListener('click', () => {
            const code = document.getElementById('input-room-code').value.trim().toUpperCase();
            if (code) socket.emit('join_room', code);
        });

        // --- Chat System ---
        function sendChat(msgText) {
            const text = msgText || chatInput.value.trim();
            if (text && currentRoomId) {
                socket.emit('chat_message', { roomId: currentRoomId, message: text });
                appendMessage('You', text, 'msg-self');
                chatInput.value = '';
            }
        }
        document.getElementById('btn-send-chat').addEventListener('click', () => sendChat());
        chatInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') sendChat(); });

        function appendMessage(sender, text, className) {
            const div = document.createElement('div');
            div.className = 'msg ' + className;
            div.innerText = text;
            chatMessages.appendChild(div);
            chatMessages.scrollTop = chatMessages.scrollHeight;
        }

        socket.on('receive_chat', (msg) => {
            appendMessage('Opponent', msg, 'msg-opp');
        });

        // --- Timer System ---
        function formatTime(seconds) {
            const m = Math.floor(seconds / 60);
            const s = seconds % 60;
            return m + ':' + (s < 10 ? '0' : '') + s;
        }

        socket.on('time_update', (timers) => {
            if (playerColor === 'white') {
                document.getElementById('timer-me').innerText = formatTime(timers.w);
                document.getElementById('timer-opp').innerText = formatTime(timers.b);
            } else {
                document.getElementById('timer-me').innerText = formatTime(timers.b);
                document.getElementById('timer-opp').innerText = formatTime(timers.w);
            }
        });

        document.getElementById('btn-give-time').addEventListener('click', () => {
            socket.emit('give_time', currentRoomId);
            appendMessage('System', 'You gave the opponent 15 seconds.', 'msg-sys');
        });

        socket.on('time_given', () => {
            appendMessage('System', 'Opponent gave you 15 seconds!', 'msg-sys');
        });

        // --- Socket Game Logic ---
        socket.on('room_created', (roomId) => {
            currentRoomId = roomId;
            inviteLinkInput.value = window.location.origin + '/?room=' + roomId;
            document.getElementById('invite-code-display').innerText = 'Room Code: ' + roomId;
            inviteLinkContainer.style.display = 'block';
            statusMessage.innerText = 'Waiting for friend to join...';
        });

        socket.on('waiting_for_opponent', (timeControl) => {
            const mins = timeControl / 60;
            statusMessage.innerText = 'Waiting for a random opponent (' + mins + ' min)...';
        });
        
        socket.on('error_message', (msg) => {
            statusMessage.innerText = msg;
            if (window.location.search) window.history.replaceState({}, document.title, "/");
        });

        socket.on('game_started', ({ color, roomId }) => {
            currentRoomId = roomId;
            playerColor = color;
            uiContainer.style.display = 'none';
            gameContainer.style.display = 'block';
            
            soundStart.play().catch(e => console.log("Audio prevented:", e));
            appendMessage('System', 'Game started! You play as ' + color + '.', 'msg-sys');
            
            initBoard();
            updateStatus();
            if (window.location.search) window.history.replaceState({}, document.title, "/");
        });

        socket.on('update_board', ({ fen, lastMove }) => {
            game.load(fen);
            board.position(fen);
            updateStatus();

            if (lastMove && lastMove.includes('x')) soundCapture.play().catch(e=>{});
            else if (lastMove) soundMove.play().catch(e=>{});

            if (premove && game.turn() === playerColor[0]) {
                const moveAttempt = game.move(premove);
                if (moveAttempt) socket.emit('move', { roomId: currentRoomId, move: moveAttempt.san });
                clearPremove(); 
            } else if (game.turn() !== playerColor[0]) {
                clearPremove(); 
            }
        });

        socket.on('game_over', ({ in_checkmate, in_draw, timeout, turn }) => {
            soundEnd.play().catch(e=>{});
            if (timeout) {
                const winner = turn === 'w' ? 'Black' : 'White';
                gameStatus.innerText = 'Time out! ' + winner + ' wins.';
            } else if (in_checkmate) {
                const winner = turn === 'w' ? 'Black' : 'White';
                gameStatus.innerText = 'Checkmate! ' + winner + ' wins.';
            } else if (in_draw) {
                gameStatus.innerText = 'Game Over - Draw!';
            }
            clearPremove();
        });

        socket.on('opponent_disconnected', () => {
            soundEnd.play().catch(e=>{});
            gameStatus.innerText = 'Opponent disconnected. You win!';
            appendMessage('System', 'Opponent abandoned the match.', 'msg-sys');
            clearPremove();
        });

        // --- Chess Mechanics & Premoves ---
        function clearPremove() {
            premove = null;
            $('.square-55d63').removeClass('premove-square');
        }
        function highlightPremove(source, target) {
            clearPremove();
            $('.square-' + source).addClass('premove-square');
            $('.square-' + target).addClass('premove-square');
        }
        document.addEventListener('contextmenu', (e) => {
            if (premove) { e.preventDefault(); clearPremove(); }
        });

        function onDragStart(source, piece) {
            if ((playerColor === 'white' && piece.search(/^b/) !== -1) ||
                (playerColor === 'black' && piece.search(/^w/) !== -1)) return false;
            if (game.game_over()) return false;
        }

        function onDrop(source, target) {
            if (source === target) return 'snapback';
            if (game.turn() === playerColor[0]) {
                let move = game.move({ from: source, to: target, promotion: 'q' });
                if (move === null) return 'snapback';
                socket.emit('move', { roomId: currentRoomId, move: move.san });
            } else {
                premove = { from: source, to: target, promotion: 'q' };
                highlightPremove(source, target);
                return 'snapback'; 
            }
        }
        function onSnapEnd() { board.position(game.fen()); }

        function updateStatus() {
            if (game.game_over()) return;
            let moveColor = game.turn() === 'w' ? 'White' : 'Black';
            if ((game.turn() === 'w' && playerColor === 'white') || 
                (game.turn() === 'b' && playerColor === 'black')) {
                gameStatus.innerText = 'Your turn';
            } else {
                gameStatus.innerText = "Opponent's turn";
            }
            if (game.in_check()) gameStatus.innerText += ' - ' + moveColor + ' is in check!';
        }
    </script>
</body>
</html>
`;

// Serve the frontend
app.get('/', (req, res) => res.send(frontendCode));


// --- BACKEND LOGIC ---
const rooms = {}; 
const waitingRandom = {}; // Now a dictionary to separate players by time control e.g. { '600': socketId, '180': socketId }

function generateRoomCode() {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
}

// Global Timer Loop (Ticks every 1 second)
setInterval(() => {
    for (const roomId in rooms) {
        const room = rooms[roomId];
        // Only run timer if game is active and has two players
        if (room.active && room.players.black && room.players.white) {
            const currentTurn = room.game.turn(); // 'w' or 'b'
            room.timers[currentTurn]--;

            io.to(roomId).emit('time_update', room.timers);

            // Check for timeout
            if (room.timers[currentTurn] <= 0) {
                room.active = false;
                io.to(roomId).emit('game_over', { 
                    in_checkmate: false, 
                    in_draw: false, 
                    timeout: true,
                    turn: currentTurn 
                });
            }
        }
    }
}, 1000);

io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('create_room', (timeControlInSeconds) => {
        // Default to 10 mins (600s) if invalid
        const timeControl = parseInt(timeControlInSeconds) || 600; 
        const roomId = generateRoomCode();
        
        rooms[roomId] = {
            game: new Chess(),
            players: { white: socket.id, black: null },
            timers: { w: timeControl, b: timeControl },
            active: true
        };
        
        socket.join(roomId);
        socket.emit('room_created', roomId);
    });

    socket.on('join_room', (roomId) => {
        const room = rooms[roomId];
        if (room && !room.players.black && room.players.white !== socket.id) {
            room.players.black = socket.id;
            socket.join(roomId);
            
            // Instantly send initial timers so they render before the first tick
            io.to(roomId).emit('time_update', room.timers);
            
            socket.emit('game_started', { color: 'black', roomId });
            io.to(room.players.white).emit('game_started', { color: 'white', roomId });
        } else {
            socket.emit('error_message', 'Room is full or does not exist.');
        }
    });

    socket.on('play_random', (timeControlInSeconds) => {
        const timeControl = parseInt(timeControlInSeconds) || 600;
        
        // Check if someone is already waiting for THIS specific time control
        if (waitingRandom[timeControl] && waitingRandom[timeControl].id !== socket.id) {
            const roomId = generateRoomCode();
            const opponentSocket = waitingRandom[timeControl];
            waitingRandom[timeControl] = null; // Clear the queue for this time control
            
            rooms[roomId] = {
                game: new Chess(),
                players: { white: opponentSocket.id, black: socket.id },
                timers: { w: timeControl, b: timeControl },
                active: true
            };
            
            socket.join(roomId);
            opponentSocket.join(roomId);
            
            io.to(roomId).emit('time_update', rooms[roomId].timers);
            
            opponentSocket.emit('game_started', { color: 'white', roomId });
            socket.emit('game_started', { color: 'black', roomId });
        } else {
            // Put user in queue for this specific time control
            waitingRandom[timeControl] = socket;
            socket.emit('waiting_for_opponent', timeControl);
        }
    });

    // Handle Moves
    socket.on('move', ({ roomId, move }) => {
        const room = rooms[roomId];
        if (room && room.active) {
            const game = room.game;
            const activePlayerId = game.turn() === 'w' ? room.players.white : room.players.black;
            
            if (socket.id === activePlayerId) {
                const result = game.move(move);
                if (result) {
                    io.to(roomId).emit('update_board', { fen: game.fen(), lastMove: move });
                    if (game.game_over()) {
                        room.active = false;
                        io.to(roomId).emit('game_over', { 
                            in_checkmate: game.in_checkmate(),
                            in_draw: game.in_draw(),
                            timeout: false,
                            turn: game.turn()
                        });
                    }
                }
            }
        }
    });

    // Handle Chat
    socket.on('chat_message', ({ roomId, message }) => {
        socket.to(roomId).emit('receive_chat', message);
    });

    // Handle Give Time (+15s)
    socket.on('give_time', (roomId) => {
        const room = rooms[roomId];
        if (room && room.active) {
            // Determine who is sending this, give time to the OTHER color
            const opponentColor = (socket.id === room.players.white) ? 'b' : 'w';
            room.timers[opponentColor] += 15;
            // Instantly send update to room to reflect time jump
            io.to(roomId).emit('time_update', room.timers);
            // Notify opponent in chat
            socket.to(roomId).emit('time_given');
        }
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
        
        // Remove from waiting list if they disconnect while queuing
        for (const timeControl in waitingRandom) {
            if (waitingRandom[timeControl] === socket) {
                waitingRandom[timeControl] = null;
            }
        }
        
        // Forfeit active games
        for (const roomId in rooms) {
            const room = rooms[roomId];
            if (room.players.white === socket.id || room.players.black === socket.id) {
                room.active = false; // Stop timer
                io.to(roomId).emit('opponent_disconnected');
                delete rooms[roomId];
            }
        }
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
