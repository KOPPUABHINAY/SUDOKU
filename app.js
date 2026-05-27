const DIFFICULTIES = [
    { name: "Very Easy", cellsToRemove: 10, maxMistakes: 3, color: "cyan" },
    { name: "Easy", cellsToRemove: 35, maxMistakes: 3, color: "green" },
    { name: "Medium", cellsToRemove: 45, maxMistakes: 3, color: "yellow" },
    { name: "Hard", cellsToRemove: 55, maxMistakes: 3, color: "red" }
];

// App State
let state = {
    p1: { name: "", puzzle: null, solution: null, board: null, mistakes: 0, correctAnswers: 0, eliminated: false, elapsedMs: 0 },
    p2: { name: "", puzzle: null, solution: null, board: null, mistakes: 0, correctAnswers: 0, eliminated: false, elapsedMs: 0 },
    difficulty: DIFFICULTIES[0],
    currentPlayer: 1, // 1 or 2
    timerInterval: null,
    startTime: 0,
    selectedCell: null, // {r, c}
    totalEmpty: 0
};

// DOM Elements
const views = {
    home: document.getElementById('home-view'),
    intermission: document.getElementById('intermission-view'),
    game: document.getElementById('game-view'),
    results: document.getElementById('results-view')
};

function switchView(viewName) {
    Object.values(views).forEach(v => v.classList.remove('active'));
    views[viewName].classList.add('active');
}

// Format Time
function formatTime(ms) {
    let sec = Math.floor(ms / 1000);
    let min = Math.floor(sec / 60);
    sec = sec % 60;
    return `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
}

// Home View Logic
document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
        const btn = e.target;
        btn.classList.add('active');
        const diffIdx = parseInt(btn.getAttribute('data-diff'));
        state.difficulty = DIFFICULTIES[diffIdx];
    });
});
// Set default active diff
document.querySelector('.diff-btn[data-diff="0"]').classList.add('active');

document.getElementById('start-btn').addEventListener('click', () => {
    state.p1.name = document.getElementById('p1-name').value || "Player 1";
    state.p2.name = document.getElementById('p2-name').value || "Player 2";
    
    // Generate boards for both players based on chosen difficulty
    const cellsToRemove = state.difficulty.cellsToRemove;
    const { puzzle: p1pz, solution: p1sol } = generateSudoku(cellsToRemove);
    const { puzzle: p2pz, solution: p2sol } = generateSudoku(cellsToRemove);
    
    state.p1.puzzle = p1pz; state.p1.solution = p1sol; state.p1.board = p1pz.map(r => [...r]);
    state.p2.puzzle = p2pz; state.p2.solution = p2sol; state.p2.board = p2pz.map(r => [...r]);
    
    state.totalEmpty = totalEmptyCells(p1pz); // same for both
    
    state.currentPlayer = 1;
    showIntermission();
});

// Intermission Logic
function showIntermission() {
    const p = state.currentPlayer === 1 ? state.p1 : state.p2;
    document.getElementById('intermission-title').textContent = `${p.name}'s Turn`;
    document.getElementById('intermission-subtitle').innerHTML = `Difficulty: <span class="${state.difficulty.color}-text">${state.difficulty.name}</span><br>Max Mistakes: ${state.difficulty.maxMistakes}`;
    switchView('intermission');
}

document.getElementById('ready-btn').addEventListener('click', startGameplay);

// Game Logic
function startGameplay() {
    switchView('game');
    const p = state.currentPlayer === 1 ? state.p1 : state.p2;
    
    document.getElementById('current-player-name').textContent = p.name;
    const badge = document.getElementById('current-diff-badge');
    badge.textContent = state.difficulty.name;
    badge.style.color = `var(--${state.difficulty.color})`;
    badge.style.borderColor = `var(--${state.difficulty.color})`;
    
    state.selectedCell = null;
    renderBoard();
    updateStats();
    
    state.startTime = Date.now() - p.elapsedMs; // resume if paused, though normally it's 0
    clearInterval(state.timerInterval);
    state.timerInterval = setInterval(updateTimer, 1000);
    updateTimer();
}

function updateTimer() {
    const p = state.currentPlayer === 1 ? state.p1 : state.p2;
    p.elapsedMs = Date.now() - state.startTime;
    document.getElementById('game-timer').textContent = formatTime(p.elapsedMs);
}

function renderBoard() {
    const p = state.currentPlayer === 1 ? state.p1 : state.p2;
    const boardEl = document.getElementById('sudoku-board');
    boardEl.innerHTML = '';
    
    for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            cell.dataset.r = r;
            cell.dataset.c = c;
            
            const val = p.board[r][c];
            if (p.puzzle[r][c] !== 0) {
                cell.classList.add('clue');
                cell.textContent = val;
            } else if (val !== 0) {
                cell.classList.add('filled');
                cell.textContent = val;
            } else {
                cell.classList.add('empty');
                cell.textContent = '';
            }
            
            if (state.selectedCell && state.selectedCell.r === r && state.selectedCell.c === c) {
                cell.classList.add('selected');
            }
            
            cell.addEventListener('click', () => selectCell(r, c));
            boardEl.appendChild(cell);
        }
    }
}

function selectCell(r, c) {
    const p = state.currentPlayer === 1 ? state.p1 : state.p2;
    if (p.puzzle[r][c] !== 0 || p.board[r][c] !== 0) return; // Cannot select clues or filled correctly
    
    state.selectedCell = {r, c};
    renderBoard();
}

// Input Handling
document.querySelectorAll('.num-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        handleInput(parseInt(e.target.getAttribute('data-val')));
    });
});

window.addEventListener('keydown', (e) => {
    if (views.game.classList.contains('active') && e.key >= '1' && e.key <= '9') {
        handleInput(parseInt(e.key));
    }
});

function handleInput(num) {
    if (!state.selectedCell) return;
    const {r, c} = state.selectedCell;
    const p = state.currentPlayer === 1 ? state.p1 : state.p2;
    
    if (p.solution[r][c] === num) {
        // Correct
        p.board[r][c] = num;
        p.correctAnswers++;
        state.selectedCell = null;
        renderBoard();
        updateStats();
        checkWinCondition();
    } else {
        // Wrong
        p.mistakes++;
        updateStats();
        
        // Show error animation
        const index = r * 9 + c;
        const cellEl = document.getElementById('sudoku-board').children[index];
        cellEl.textContent = num;
        cellEl.classList.add('error-anim');
        setTimeout(() => {
            if (p.board[r][c] === 0) {
                cellEl.textContent = '';
            }
            cellEl.classList.remove('error-anim');
            checkWinCondition(); // Check after animation to allow seeing the mistake
        }, 500);
    }
}

function updateStats() {
    const p = state.currentPlayer === 1 ? state.p1 : state.p2;
    document.getElementById('correct-count').textContent = `${p.correctAnswers} / ${state.totalEmpty}`;
    document.getElementById('mistake-count').textContent = `${p.mistakes} / ${state.difficulty.maxMistakes}`;
    
    const percent = (p.correctAnswers / state.totalEmpty) * 100;
    document.getElementById('progress-bar').style.width = `${percent}%`;
}

function checkWinCondition() {
    const p = state.currentPlayer === 1 ? state.p1 : state.p2;
    let turnOver = false;
    
    if (p.correctAnswers === state.totalEmpty) {
        // Won
        clearInterval(state.timerInterval);
        turnOver = true;
    } else if (p.mistakes >= state.difficulty.maxMistakes) {
        // Eliminated
        p.eliminated = true;
        clearInterval(state.timerInterval);
        turnOver = true;
    }
    
    if (turnOver) {
        setTimeout(endTurn, 600);
    }
}

function endTurn() {
    if (state.currentPlayer === 1) {
        state.currentPlayer = 2;
        showIntermission();
    } else {
        showResults();
    }
}

// Back to Home logic from Game
document.getElementById('back-btn').addEventListener('click', () => {
    if(confirm("Are you sure you want to quit? Current game progress will be lost.")) {
        clearInterval(state.timerInterval);
        location.reload(); 
    }
});

// Results View Logic
function showResults() {
    switchView('results');
    const {p1, p2} = state;
    
    document.getElementById('r-p1-name').textContent = p1.name;
    document.getElementById('r-p1-time').textContent = formatTime(p1.elapsedMs);
    document.getElementById('r-p1-status').innerHTML = p1.eliminated ? '<span class="red-text">Eliminated</span>' : '<span class="green-text">Completed</span>';
    
    document.getElementById('r-p2-name').textContent = p2.name;
    document.getElementById('r-p2-time').textContent = formatTime(p2.elapsedMs);
    document.getElementById('r-p2-status').innerHTML = p2.eliminated ? '<span class="red-text">Eliminated</span>' : '<span class="green-text">Completed</span>';
    
    const winnerText = document.getElementById('winner-text');
    if (!p1.eliminated && !p2.eliminated) {
        if (p1.elapsedMs < p2.elapsedMs) {
            winnerText.textContent = `Winner: ${p1.name}!`;
        } else if (p2.elapsedMs < p1.elapsedMs) {
            winnerText.textContent = `Winner: ${p2.name}!`;
        } else {
            winnerText.textContent = "It's a Draw!";
            winnerText.style.color = "var(--yellow)";
        }
    } else if (!p1.eliminated && p2.eliminated) {
        winnerText.textContent = `Winner: ${p1.name}!`;
    } else if (p1.eliminated && !p2.eliminated) {
        winnerText.textContent = `Winner: ${p2.name}!`;
    } else {
        winnerText.textContent = "No Winner — Both Eliminated!";
        winnerText.style.color = "var(--red)";
    }
}

document.getElementById('play-again-btn').addEventListener('click', () => {
    location.reload();
});
