const SIZE = 9;

function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

function isValid(board, row, col, num) {
    for (let i = 0; i < SIZE; i++) {
        if (board[row][i] === num || board[i][col] === num) {
            return false;
        }
    }

    let sr = Math.floor(row / 3) * 3;
    let sc = Math.floor(col / 3) * 3;

    for (let r = sr; r < sr + 3; r++) {
        for (let c = sc; c < sc + 3; c++) {
            if (board[r][c] === num) {
                return false;
            }
        }
    }

    return true;
}

function solveSudoku(board) {
    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            if (board[r][c] === 0) {
                let nums = [1, 2, 3, 4, 5, 6, 7, 8, 9];
                shuffle(nums);
                for (let num of nums) {
                    if (isValid(board, r, c, num)) {
                        board[r][c] = num;
                        if (solveSudoku(board)) {
                            return true;
                        }
                        board[r][c] = 0;
                    }
                }
                return false;
            }
        }
    }
    return true;
}

function generateSudoku(cellsToRemove) {
    // Initialize empty board
    let solution = Array(SIZE).fill().map(() => Array(SIZE).fill(0));
    
    // Fill completely to get solution
    solveSudoku(solution);
    
    // Deep copy to create puzzle
    let puzzle = solution.map(row => [...row]);
    
    // Get all cell coordinates
    let cells = [];
    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            cells.push({r, c});
        }
    }
    
    shuffle(cells);
    
    let removed = 0;
    for (let cell of cells) {
        if (removed >= cellsToRemove) break;
        puzzle[cell.r][cell.c] = 0;
        removed++;
    }
    
    return { puzzle, solution };
}

function totalEmptyCells(puzzle) {
    let count = 0;
    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            if (puzzle[r][c] === 0) count++;
        }
    }
    return count;
}
