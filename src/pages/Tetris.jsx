import React, { useEffect, useRef, useState, memo } from "react";
import { motion, AnimatePresence } from "framer-motion";

const Rows = 20;
const Cols = 10;
const EMPTY_ROW = () => Array(Cols).fill(0);
const createEmptyGrid = () => Array.from({ length: Rows }, EMPTY_ROW);

const SHAPES = {
  I: [[1, 1, 1, 1]],
  O: [[2, 2], [2, 2]],
  T: [[0, 3, 0], [3, 3, 3]],
  L: [[4, 0, 0], [4, 4, 4]],
  J: [[0, 5, 0], [0, 5, 0], [5, 5, 0]],
  S: [[0, 6, 6], [6, 6, 0]],
  Z: [[7, 7, 0], [0, 7, 7]],
};

const PIECE_CLASSES = {
  1: "bg-gradient-to-br from-cyan-400 to-cyan-600 border-2 border-cyan-300 shadow-lg shadow-cyan-500/50 rounded-sm",
  2: "bg-gradient-to-br from-yellow-400 to-yellow-600 border-2 border-yellow-300 shadow-lg shadow-yellow-500/50 rounded-sm",
  3: "bg-gradient-to-br from-purple-400 to-purple-600 border-2 border-purple-300 shadow-lg shadow-purple-500/50 rounded-sm",
  4: "bg-gradient-to-br from-orange-400 to-orange-600 border-2 border-orange-300 shadow-lg shadow-orange-500/50 rounded-sm",
  5: "bg-gradient-to-br from-blue-400 to-blue-600 border-2 border-blue-300 shadow-lg shadow-blue-500/50 rounded-sm",
  6: "bg-gradient-to-br from-green-400 to-green-600 border-2 border-green-300 shadow-lg shadow-green-500/50 rounded-sm",
  7: "bg-gradient-to-br from-red-400 to-red-600 border-2 border-red-300 shadow-lg shadow-red-500/50 rounded-sm",
};
const EMPTY_CLASS = "bg-slate-800/30 border border-slate-700/50 backdrop-blur-sm";

function randomShape() {
  const keys = Object.keys(SHAPES);
  const key = keys[Math.floor(Math.random() * keys.length)];
  return JSON.parse(JSON.stringify(SHAPES[key]));
}

function rotateClockwise(matrix) {
  const r = matrix.length;
  const c = matrix[0].length;
  const res = Array.from({ length: c }, () => Array(r).fill(0));
  for (let i = 0; i < r; i++) {
    for (let j = 0; j < c; j++) {
      res[j][r - 1 - i] = matrix[i][j];
    }
  }
  return res;
}

function rotateCounterClockwise(matrix) {
  const r = matrix.length;
  const c = matrix[0].length;
  const res = Array.from({ length: c }, () => Array(r).fill(0));
  for (let i = 0; i < r; i++) {
    for (let j = 0; j < c; j++) {
      res[c - 1 - j][i] = matrix[i][j];
    }
  }
  return res;
}

function canMove(shape, pos, grid) {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (shape[r][c] !== 0) {
        const x = pos.x + c;
        const y = pos.y + r;
        if (x < 0 || x >= Cols || y >= Rows) return false;
        if (y >= 0 && grid[y][x] !== 0) return false;
      }
    }
  }
  return true;
}

// Memoized Cell for minimal grid re-render
const Cell = memo(function Cell({ value, cleared }) {
  return (
    <div
      className={`w-6 h-6 border ${value === 0 ? EMPTY_CLASS : PIECE_CLASSES[value]} ${cleared ? "animate-pulse bg-white/80" : ""}`}
      style={value !== 0 ? { transition: "transform 0.09s, opacity 0.09s", transform: "scale(1)", opacity: 1 } : {}}
    />
  );
});

// Score component stays animated for premium UX
const Score = ({ score }) => {
  const [highscore, setHighscore] = useState(0);
  const [isNewHighscore, setIsNewHighscore] = useState(false);

  useEffect(() => {
    if (score > highscore) {
      setHighscore(score);
      setIsNewHighscore(true);
      setTimeout(() => setIsNewHighscore(false), 2000);
    }
  }, [score, highscore]);

  return (
    <div className="bg-gradient-to-r from-slate-900 to-slate-800 p-4 rounded-xl border border-slate-600">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-blue-300 text-sm font-medium">Score</span>
          <span className="text-xl font-bold text-white">{score.toLocaleString()}</span>
        </div>
        <div className={`flex items-center justify-between ${isNewHighscore ? "text-yellow-400" : "text-purple-300"}`}>
          <span className="text-sm font-medium">Best</span>
          <span className="text-lg font-bold">{highscore.toLocaleString()}</span>
        </div>
      </div>
      {isNewHighscore && (
        <motion.div
          className="mt-2 text-center text-yellow-400 text-xs font-bold"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          🏆 NEW RECORD!
        </motion.div>
      )}
    </div>
  );
};

export default function Tetris() {
  const [grid, setGrid] = useState(() => createEmptyGrid());
  const [shape, setShape] = useState(() => randomShape());
  const [pos, setPos] = useState({ x: 3, y: 0 });
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [paused, setPaused] = useState(false);
  const [clearedRows, setClearedRows] = useState([]);
  const [level, setLevel] = useState(1);

  const gridRef = useRef(grid);
  const shapeRef = useRef(shape);
  const posRef = useRef(pos);
  const gameOverRef = useRef(gameOver);

  useEffect(() => { gridRef.current = grid; }, [grid]);
  useEffect(() => { shapeRef.current = shape; }, [shape]);
  useEffect(() => { posRef.current = pos; }, [pos]);
  useEffect(() => { gameOverRef.current = gameOver; }, [gameOver]);

  useEffect(() => {
    setLevel(Math.floor(score / 1000) + 1);
  }, [score]);

  // Compose grid for display (next piece ghosted in)
  const displayGrid = grid.map(row => [...row]);
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      const val = shape[r][c];
      if (!val) continue;
      const y = pos.y + r;
      const x = pos.x + c;
      if (y >= 0 && y < Rows && x >= 0 && x < Cols) {
        displayGrid[y][x] = val;
      }
    }
  }

  function lockPieceToGrid(currentShape, currentPos, baseGrid) {
    const newGrid = baseGrid.map(row => [...row]);
    for (let r = 0; r < currentShape.length; r++) {
      for (let c = 0; c < currentShape[r].length; c++) {
        const val = currentShape[r][c];
        if (!val) continue;
        const y = currentPos.y + r;
        const x = currentPos.x + c;
        if (y >= 0 && y < Rows && x >= 0 && x < Cols) {
          newGrid[y][x] = val;
        } else if (y < 0) {
          setGameOver(true);
        }
      }
    }
    return newGrid;
  }

  function clearFullRows(newGrid) {
    const kept = [];
    const clearedRowIndices = [];
    let cleared = 0;
    for (let r = 0; r < newGrid.length; r++) {
      if (newGrid[r].every(cell => cell !== 0)) {
        cleared++;
        clearedRowIndices.push(r);
      } else {
        kept.push(newGrid[r]);
      }
    }
    for (let i = 0; i < cleared; i++) {
      kept.unshift(EMPTY_ROW());
    }
    if (cleared > 0) {
      setClearedRows(clearedRowIndices);
      setTimeout(() => setClearedRows([]), 500);
    }
    return { grid: kept, cleared };
  }

  // Game loop - requestAnimationFrame throttle
  useEffect(() => {
    if (paused || gameOver) return;
    let animationFrameId = null;
    let lastTime = null;

    const loop = (time) => {
      if (!lastTime) lastTime = time;
      const speed = Math.max(100, 600 - (level - 1) * 50);
      if (time - lastTime >= speed) {
        const curShape = shapeRef.current;
        const curPos = posRef.current;
        const curGrid = gridRef.current;

        const nextPos = { x: curPos.x, y: curPos.y + 1 };
        if (canMove(curShape, nextPos, curGrid)) {
          setPos(prev => ({ ...prev, y: prev.y + 1 }));
        } else {
          const locked = lockPieceToGrid(curShape, curPos, curGrid);
          if (gameOverRef.current) {
            setGameOver(true);
            return;
          }
          const { grid: afterClear, cleared } = clearFullRows(locked);
          if (cleared > 0) setScore(s => s + cleared * 100 * level);
          setGrid(afterClear);

          const next = randomShape();
          const startX = Math.floor((Cols - next[0].length) / 2);
          setShape(next);
          setPos({ x: Math.max(0, startX), y: 0 });

          if (!canMove(next, { x: Math.max(0, startX), y: 0 }, afterClear)) {
            setGameOver(true);
          }
        }
        lastTime = time;
      }
      if (!gameOverRef.current && !paused) animationFrameId = requestAnimationFrame(loop);
    };
    animationFrameId = requestAnimationFrame(loop);

    return () => animationFrameId && cancelAnimationFrame(animationFrameId);
  }, [paused, gameOver, level]);

  // Keydown handler
  useEffect(() => {
    const handler = (e) => {
      if (gameOverRef.current || paused) return;

      const curShape = shapeRef.current;
      const curPos = posRef.current;
      const curGrid = gridRef.current;

      const tryMove = (newShape, newPos) => {
        if (canMove(newShape, newPos, curGrid)) {
          if (newShape !== curShape) setShape(newShape);
          setPos(newPos);
          return true;
        }
        return false;
      };

      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        tryMove(curShape, { x: curPos.x - 1, y: curPos.y });
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        tryMove(curShape, { x: curPos.x + 1, y: curPos.y });
      } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
        const rotated = rotateCounterClockwise(curShape);
        const kicks = [0, -1, 1, -2, 2];
        for (let k of kicks) {
          if (canMove(rotated, { x: curPos.x + k, y: curPos.y }, curGrid)) {
            setShape(rotated);
            setPos(p => ({ ...p, x: p.x + k }));
            break;
          }
        }
      } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        const rotated = rotateClockwise(curShape);
        const kicks = [0, -1, 1, -2, 2];
        for (let k of kicks) {
          if (canMove(rotated, { x: curPos.x + k, y: curPos.y }, curGrid)) {
            setShape(rotated);
            setPos(p => ({ ...p, x: p.x + k }));
            break;
          }
        }
      } else if (e.code === "Space") {
        if (canMove(curShape, { x: curPos.x, y: curPos.y + 1 }, curGrid)) {
          setPos(p => ({ ...p, y: p.y + 1 }));
        }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [paused]);

  const restart = () => {
    setGrid(createEmptyGrid());
    setShape(randomShape());
    setPos({ x: 3, y: 0 });
    setScore(0);
    setGameOver(false);
    setClearedRows([]);
  };

  const pause = () => {
    if (!gameOver) {
      setPaused(p => !p);
    }
  };

  // UI
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-indigo-900 p-6 flex items-center justify-center">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        {[...Array(15)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-white rounded-full opacity-30"
            initial={{ x: Math.random() * window.innerWidth, y: window.innerHeight }}
            animate={{ y: -100, opacity: [0.3, 0] }}
            transition={{
              duration: Math.random() * 8 + 8,
              repeat: Infinity,
              ease: "linear",
            }}
          />
        ))}
      </div>

      <div className="relative z-10 flex flex-col lg:flex-row gap-8 items-center">
        <motion.div
          className="space-y-4"
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="text-center">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent mb-2">
              TETRIS
            </h1>
            <div className="text-white/80 text-sm">
              Level {level} • Speed: {Math.max(100, 600 - (level - 1) * 50)}ms
            </div>
          </div>
          <Score score={score} />
          <div className="space-y-3">
            <motion.button
              onClick={restart}
              className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold py-3 px-6 rounded-xl transition-all duration-300"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              🔄 Restart
            </motion.button>
            <motion.button
              onClick={pause}
              className="w-full bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700 text-white font-bold py-3 px-6 rounded-xl transition-all duration-300 flex items-center justify-center gap-2"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              disabled={gameOver}
            >
              {paused ? "▶️ Resume" : "⏸️ Pause"}
            </motion.button>
          </div>
          <div className="bg-black/30 backdrop-blur-sm p-4 rounded-xl border border-white/20">
            <h3 className="text-white font-semibold mb-2">Controls</h3>
            <div className="text-xs text-white/80 space-y-1">
              <div>← → / A D: Move</div>
              <div>↑ / W: Rotate CW</div>
              <div>↓ / S: Rotate CCW</div>
              <div>Space: Soft Drop</div>
            </div>
          </div>
        </motion.div>

        {/* Game Board */}
        <motion.div
          className="relative"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <AnimatePresence>
            {gameOver && (
              <motion.div
                className="absolute inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 rounded-2xl"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <div className="text-center text-white">
                  <motion.div
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.2 }}
                  >
                    <h2 className="text-4xl font-bold text-red-400 mb-4">GAME OVER</h2>
                    <p className="text-xl mb-2">Final Score: {score.toLocaleString()}</p>
                    <p className="text-lg">Level Reached: {level}</p>
                  </motion.div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {paused && !gameOver && (
              <motion.div
                className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-40 rounded-2xl"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <div className="text-center text-white">
                  <div className="text-6xl mb-4">⏸️</div>
                  <h2 className="text-2xl font-bold">PAUSED</h2>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Game Grid */}
          <div
            className="bg-gradient-to-b from-slate-800 to-slate-900 p-4 rounded-2xl border-2 border-slate-600 shadow-2xl"
            style={{ lineHeight: 0, userSelect: "none" }}
          >
            {displayGrid.map((row, r) => (
              <div key={r} className="flex">
                {row.map((value, c) => (
                  <Cell key={c} value={value} cleared={clearedRows.includes(r)} />
                ))}
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          className="hidden lg:block"
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          <div className="bg-black/30 backdrop-blur-sm p-4 rounded-xl border border-white/20">
            <h3 className="text-white font-semibold mb-2">Statistics</h3>
            <div className="text-sm text-white/80 space-y-2">
              <div>Lines: {Math.floor(score / 100)}</div>
              <div>Level: {level}</div>
              <div>Speed: {Math.max(100, 600 - (level - 1) * 50)}ms</div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}























// import React, { useEffect, useRef, useState } from "react";
// import { motion, AnimatePresence } from "framer-motion";

// const Rows = 20;
// const Cols = 10;
// const EMPTY_ROW = () => Array(Cols).fill(0);
// const createEmptyGrid = () => Array.from({ length: Rows }, EMPTY_ROW);

// // Mock shapes data
// const SHAPES = {
//   I: [[1,1,1,1]],
//   O: [[2,2],[2,2]],
//   T: [[0,3,0],[3,3,3]],
//   L: [[4,0,0],[4,4,4]],
//   J: [[0,5,0],[0,5,0],[5,5,0]],
//   S: [[0,6,6],[6,6,0]],
//   Z: [[7,7,0],[0,7,7]]
// };

// // Mock Score component
// const Score = ({ score }) => {
//   const [highscore, setHighscore] = useState(0);
//   const [isNewHighscore, setIsNewHighscore] = useState(false);
  
//   useEffect(() => {
//     if (score > highscore) {
//       setHighscore(score);
//       setIsNewHighscore(true);
//       setTimeout(() => setIsNewHighscore(false), 2000);
//     }
//   }, [score, highscore]);

//   return (
//     <div className="bg-gradient-to-r from-slate-900 to-slate-800 p-4 rounded-xl border border-slate-600">
//       <div className="space-y-2">
//         <div className="flex items-center justify-between">
//           <span className="text-blue-300 text-sm font-medium">Score</span>
//           <span className="text-xl font-bold text-white">{score.toLocaleString()}</span>
//         </div>
//         <div className={`flex items-center justify-between ${isNewHighscore ? 'text-yellow-400' : 'text-purple-300'}`}>
//           <span className="text-sm font-medium">Best</span>
//           <span className="text-lg font-bold">{highscore.toLocaleString()}</span>
//         </div>
//       </div>
//       {isNewHighscore && (
//         <motion.div 
//           className="mt-2 text-center text-yellow-400 text-xs font-bold"
//           initial={{ opacity: 0, y: 10 }}
//           animate={{ opacity: 1, y: 0 }}
//         >
//           🏆 NEW RECORD!
//         </motion.div>
//       )}
//     </div>
//   );
// };

// // Enhanced piece styles with glow effects
// const PIECE_CLASSES = {
//   1: "bg-gradient-to-br from-cyan-400 to-cyan-600 border-2 border-cyan-300 shadow-lg shadow-cyan-500/50 rounded-sm",   // I
//   2: "bg-gradient-to-br from-yellow-400 to-yellow-600 border-2 border-yellow-300 shadow-lg shadow-yellow-500/50 rounded-sm",// O
//   3: "bg-gradient-to-br from-purple-400 to-purple-600 border-2 border-purple-300 shadow-lg shadow-purple-500/50 rounded-sm",// T
//   4: "bg-gradient-to-br from-orange-400 to-orange-600 border-2 border-orange-300 shadow-lg shadow-orange-500/50 rounded-sm",// L
//   5: "bg-gradient-to-br from-blue-400 to-blue-600 border-2 border-blue-300 shadow-lg shadow-blue-500/50 rounded-sm",    // J
//   6: "bg-gradient-to-br from-green-400 to-green-600 border-2 border-green-300 shadow-lg shadow-green-500/50 rounded-sm",  // S
//   7: "bg-gradient-to-br from-red-400 to-red-600 border-2 border-red-300 shadow-lg shadow-red-500/50 rounded-sm",      // Z
// };

// const EMPTY_CLASS = "bg-slate-800/30 border border-slate-700/50 backdrop-blur-sm";

// const randomShape = () => {
//   const keys = Object.keys(SHAPES);
//   const key = keys[Math.floor(Math.random() * keys.length)];
//   return JSON.parse(JSON.stringify(SHAPES[key])); // clone
// };

// function rotateClockwise(matrix) {
//   const r = matrix.length;
//   const c = matrix[0].length;
//   const res = Array.from({ length: c }, () => Array(r).fill(0));
//   for (let i = 0; i < r; i++) {
//     for (let j = 0; j < c; j++) {
//       res[j][r - 1 - i] = matrix[i][j];
//     }
//   }
//   return res;
// }

// function rotateCounterClockwise(matrix) {
//   const r = matrix.length;
//   const c = matrix[0].length;
//   const res = Array.from({ length: c }, () => Array(r).fill(0));
//   for (let i = 0; i < r; i++) {
//     for (let j = 0; j < c; j++) {
//       res[c - 1 - j][i] = matrix[i][j];
//     }
//   }
//   return res;
// }

// function canMove(shape, pos, grid) {
//   for (let r = 0; r < shape.length; r++) {
//     for (let c = 0; c < shape[r].length; c++) {
//       if (shape[r][c] !== 0) {
//         const x = pos.x + c;
//         const y = pos.y + r;
//         if (x < 0 || x >= Cols || y >= Rows) return false;
//         if (y >= 0 && grid[y][x] !== 0) return false;
//       }
//     }
//   }
//   return true;
// }

// export default function Tetris() {
//   const [grid, setGrid] = useState(() => createEmptyGrid());
//   const [shape, setShape] = useState(() => randomShape());
//   const [pos, setPos] = useState({ x: 3, y: 0 });
//   const [score, setScore] = useState(0);
//   const [gameOver, setGameOver] = useState(false);
//   const [paused, setPaused] = useState(false);
//   const [clearedRows, setClearedRows] = useState([]);
//   const [level, setLevel] = useState(1);

//   const gridRef = useRef(grid);
//   const shapeRef = useRef(shape);
//   const posRef = useRef(pos);
//   const gameOverRef = useRef(gameOver);

//   useEffect(() => { gridRef.current = grid; }, [grid]);
//   useEffect(() => { shapeRef.current = shape; }, [shape]);
//   useEffect(() => { posRef.current = pos; }, [pos]);
//   useEffect(() => { gameOverRef.current = gameOver; }, [gameOver]);

//   // Calculate level based on score
//   useEffect(() => {
//     setLevel(Math.floor(score / 1000) + 1);
//   }, [score]);

//   const displayGrid = grid.map(row => [...row]);
//   for (let r = 0; r < shape.length; r++) {
//     for (let c = 0; c < shape[r].length; c++) {
//       const val = shape[r][c];
//       if (!val) continue;
//       const y = pos.y + r;
//       const x = pos.x + c;
//       if (y >= 0 && y < Rows && x >= 0 && x < Cols) {
//         displayGrid[y][x] = val;
//       }
//     }
//   }

//   function lockPieceToGrid(currentShape, currentPos, baseGrid) {
//     const newGrid = baseGrid.map(row => [...row]);
//     for (let r = 0; r < currentShape.length; r++) {
//       for (let c = 0; c < currentShape[r].length; c++) {
//         const val = currentShape[r][c];
//         if (!val) continue;
//         const y = currentPos.y + r;
//         const x = currentPos.x + c;
//         if (y >= 0 && y < Rows && x >= 0 && x < Cols) {
//           newGrid[y][x] = val;
//         } else if (y < 0) {
//           setGameOver(true);
//         }
//       }
//     }
//     return newGrid;
//   }

//   function clearFullRows(newGrid) {
//     const kept = [];
//     const clearedRowIndices = [];
//     let cleared = 0;
//     for (let r = 0; r < newGrid.length; r++) {
//       if (newGrid[r].every(cell => cell !== 0)) {
//         cleared++;
//         clearedRowIndices.push(r);
//       } else {
//         kept.push(newGrid[r]);
//       }
//     }
//     for (let i = 0; i < cleared; i++) {
//       kept.unshift(EMPTY_ROW());
//     }
    
//     if (cleared > 0) {
//       setClearedRows(clearedRowIndices);
//       setTimeout(() => setClearedRows([]), 500);
//     }
    
//     return { grid: kept, cleared };
//   }

//   useEffect(() => {
//     if (paused || gameOver) return;
//     const tick = () => {
//       const curShape = shapeRef.current;
//       const curPos = posRef.current;
//       const curGrid = gridRef.current;

//       const nextPos = { x: curPos.x, y: curPos.y + 1 };
//       if (canMove(curShape, nextPos, curGrid)) {
//         setPos(prev => ({ ...prev, y: prev.y + 1 }));
//       } else {
//         const locked = lockPieceToGrid(curShape, curPos, curGrid);
//         if (gameOverRef.current) {
//           setGameOver(true);
//           return;
//         }
//         const { grid: afterClear, cleared } = clearFullRows(locked);
//         if (cleared > 0) setScore(s => s + cleared * 100 * level);
//         setGrid(afterClear);

//         const next = randomShape();
//         const startX = Math.floor((Cols - next[0].length) / 2);
//         setShape(next);
//         setPos({ x: Math.max(0, startX), y: 0 });

//         if (!canMove(next, { x: Math.max(0, startX), y: 0 }, afterClear)) {
//           setGameOver(true);
//         }
//       }
//     };

//     const speed = Math.max(100, 600 - (level - 1) * 50);
//     const id = setInterval(tick, speed);
//     return () => clearInterval(id);
//   }, [paused, gameOver, level]);

//   useEffect(() => {
//     const handler = (e) => {
//       if (gameOverRef.current) return;

//       const curShape = shapeRef.current;
//       const curPos = posRef.current;
//       const curGrid = gridRef.current;

//       const tryMove = (newShape, newPos) => {
//         if (canMove(newShape, newPos, curGrid)) {
//           if (newShape !== curShape) setShape(newShape);
//           setPos(newPos);
//           return true;
//         }
//         return false;
//       };

//       if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
//         tryMove(curShape, { x: curPos.x - 1, y: curPos.y });
//       } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
//         tryMove(curShape, { x: curPos.x + 1, y: curPos.y });
//       } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
//         const rotated = rotateCounterClockwise(curShape);
//         const kicks = [0, -1, 1, -2, 2];
//         for (let k of kicks) {
//           if (canMove(rotated, { x: curPos.x + k, y: curPos.y }, curGrid)) {
//             setShape(rotated);
//             setPos(p => ({ ...p, x: p.x + k }));
//             break;
//           }
//         }
//       } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
//         const rotated = rotateClockwise(curShape);
//         const kicks = [0, -1, 1, -2, 2];
//         for (let k of kicks) {
//           if (canMove(rotated, { x: curPos.x + k, y: curPos.y }, curGrid)) {
//             setShape(rotated);
//             setPos(p => ({ ...p, x: p.x + k }));
//             break;
//           }
//         }
//       } else if (e.code === "Space") {
//         if (canMove(curShape, { x: curPos.x, y: curPos.y + 1 }, curGrid)) {
//           setPos(p => ({ ...p, y: p.y + 1 }));
//         }
//       }
//     };

//     window.addEventListener("keydown", handler);
//     return () => window.removeEventListener("keydown", handler);
//   }, []);

//   const restart = () => {
//     setGrid(createEmptyGrid());
//     setShape(randomShape());
//     setPos({ x: 3, y: 0 });
//     setScore(0);
//     setGameOver(false);
//     setClearedRows([]);
//   };

//   const pause = () => {
//     if (!gameOver) {
//       setPaused(p => !p)
//     }
//   }

//   return (
//     <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-indigo-900 p-6 flex items-center justify-center">
//       {/* Background Effects */}
//       <div className="fixed inset-0 overflow-hidden pointer-events-none">
//         {[...Array(15)].map((_, i) => (
//           <motion.div
//             key={i}
//             className="absolute w-1 h-1 bg-white rounded-full opacity-30"
//             initial={{ x: Math.random() * window.innerWidth, y: window.innerHeight }}
//             animate={{ y: -100, opacity: [0.3, 0] }}
//             transition={{
//               duration: Math.random() * 8 + 8,
//               repeat: Infinity,
//               ease: "linear"
//             }}
//           />
//         ))}
//       </div>

//       <div className="relative z-10 flex flex-col lg:flex-row gap-8 items-center">
//         {/* Game Info Panel */}
//         <motion.div 
//           className="space-y-4"
//           initial={{ opacity: 0, x: -50 }}
//           animate={{ opacity: 1, x: 0 }}
//           transition={{ duration: 0.5 }}
//         >
//           <div className="text-center">
//             <h1 className="text-4xl font-bold bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent mb-2">
//               TETRIS
//             </h1>
//             <div className="text-white/80 text-sm">
//               Level {level} • Speed: {Math.max(100, 600 - (level - 1) * 50)}ms
//             </div>
//           </div>

//           <Score score={score} />

//           <div className="space-y-3">
//             <motion.button
//               onClick={restart}
//               className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold py-3 px-6 rounded-xl transition-all duration-300"
//               whileHover={{ scale: 1.05 }}
//               whileTap={{ scale: 0.95 }}
//             >
//               🔄 Restart
//             </motion.button>

//             <motion.button 
//               onClick={pause}
//               className="w-full bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700 text-white font-bold py-3 px-6 rounded-xl transition-all duration-300 flex items-center justify-center gap-2"
//               whileHover={{ scale: 1.05 }}
//               whileTap={{ scale: 0.95 }}
//               disabled={gameOver}
//             >
//               {paused ? "▶️ Resume" : "⏸️ Pause"}
//             </motion.button>
//           </div>

//           {/* Controls Guide */}
//           <div className="bg-black/30 backdrop-blur-sm p-4 rounded-xl border border-white/20">
//             <h3 className="text-white font-semibold mb-2">Controls</h3>
//             <div className="text-xs text-white/80 space-y-1">
//               <div>← → / A D: Move</div>
//               <div>↑ / W: Rotate CW</div>
//               <div>↓ / S: Rotate CCW</div>
//               <div>Space: Soft Drop</div>
//             </div>
//           </div>
//         </motion.div>

//         {/* Game Board */}
//         <motion.div 
//           className="relative"
//           initial={{ opacity: 0, scale: 0.9 }}
//           animate={{ opacity: 1, scale: 1 }}
//           transition={{ duration: 0.5, delay: 0.2 }}
//         >
//           {/* Game Over Overlay */}
//           <AnimatePresence>
//             {gameOver && (
//               <motion.div 
//                 className="absolute inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 rounded-2xl"
//                 initial={{ opacity: 0 }}
//                 animate={{ opacity: 1 }}
//                 exit={{ opacity: 0 }}
//               >
//                 <div className="text-center text-white">
//                   <motion.div
//                     initial={{ scale: 0.5, opacity: 0 }}
//                     animate={{ scale: 1, opacity: 1 }}
//                     transition={{ delay: 0.2 }}
//                   >
//                     <h2 className="text-4xl font-bold text-red-400 mb-4">GAME OVER</h2>
//                     <p className="text-xl mb-2">Final Score: {score.toLocaleString()}</p>
//                     <p className="text-lg">Level Reached: {level}</p>
//                   </motion.div>
//                 </div>
//               </motion.div>
//             )}
//           </AnimatePresence>

//           {/* Pause Overlay */}
//           <AnimatePresence>
//             {paused && !gameOver && (
//               <motion.div 
//                 className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-40 rounded-2xl"
//                 initial={{ opacity: 0 }}
//                 animate={{ opacity: 1 }}
//                 exit={{ opacity: 0 }}
//               >
//                 <div className="text-center text-white">
//                   <div className="text-6xl mb-4">⏸️</div>
//                   <h2 className="text-2xl font-bold">PAUSED</h2>
//                 </div>
//               </motion.div>
//             )}
//           </AnimatePresence>

//           {/* Game Grid */}
//           <div
//             className="bg-gradient-to-b from-slate-800 to-slate-900 p-4 rounded-2xl border-2 border-slate-600 shadow-2xl"
//             style={{ lineHeight: 0, userSelect: "none" }}
//           >
//             {displayGrid.map((row, r) => (
//               <div key={r} className="flex">
//                 {row.map((value, c) => (
//                   <motion.div
//                     key={c}
//                     className={`w-6 h-6 border-slate-700/50 border ${
//                       value === 0 ? EMPTY_CLASS : PIECE_CLASSES[value]
//                     } ${clearedRows.includes(r) ? 'animate-pulse bg-white/80' : ''}`}
//                     initial={value !== 0 ? { scale: 0.8, opacity: 0.8 } : {}}
//                     animate={value !== 0 ? { scale: 1, opacity: 1 } : {}}
//                     transition={{ duration: 0.1 }}
//                   />
//                 ))}
//               </div>
//             ))}
//           </div>
//         </motion.div>

//         {/* Next Piece Preview (Future Enhancement) */}
//         <motion.div 
//           className="hidden lg:block"
//           initial={{ opacity: 0, x: 50 }}
//           animate={{ opacity: 1, x: 0 }}
//           transition={{ duration: 0.5, delay: 0.4 }}
//         >
//           <div className="bg-black/30 backdrop-blur-sm p-4 rounded-xl border border-white/20">
//             <h3 className="text-white font-semibold mb-2">Statistics</h3>
//             <div className="text-sm text-white/80 space-y-2">
//               <div>Lines: {Math.floor(score / 100)}</div>
//               <div>Level: {level}</div>
//               <div>Speed: {Math.max(100, 600 - (level - 1) * 50)}ms</div>
//             </div>
//           </div>
//         </motion.div>
//       </div>
//     </div>
//   );
// }

