import React, { useState, useEffect } from 'react'

const Score = ({ score }) => {
  const [highscore, setHighscore] = useState(0)
  const [isNewHighscore, setIsNewHighscore] = useState(false)
  
  useEffect(() => {
    // Get highscore from memory instead of localStorage
    const savedHighscore = parseInt(highscore) || 0
    
    if (score > savedHighscore) {
      setHighscore(score)
      setIsNewHighscore(true)
      // Flash effect duration
      setTimeout(() => setIsNewHighscore(false), 2000)
    } else {
      setHighscore(savedHighscore)
    }
  }, [score])

  return (
    <div className="bg-gradient-to-r from-slate-900 to-slate-800 p-6 rounded-2xl shadow-2xl border border-slate-600 backdrop-blur-sm">
      {/* Score Display */}
      <div className="space-y-4">
        {/* Current Score */}
        <div className="flex items-center justify-between bg-blue-900/30 p-4 rounded-xl border border-blue-500/30">
          <span className="text-blue-300 font-medium text-lg">Score</span>
          <span className="text-3xl font-bold text-white bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
            {score.toLocaleString()}
          </span>
        </div>

        {/* High Score */}
        <div className={`flex items-center justify-between p-4 rounded-xl border transition-all duration-500 ${
          isNewHighscore 
            ? 'bg-gradient-to-r from-yellow-900/50 to-orange-900/50 border-yellow-500/60 animate-pulse shadow-lg shadow-yellow-500/20' 
            : 'bg-purple-900/30 border-purple-500/30'
        }`}>
          <span className={`font-medium text-lg transition-colors duration-300 ${
            isNewHighscore ? 'text-yellow-300' : 'text-purple-300'
          }`}>
            Highscore
          </span>
          <div className="flex items-center gap-2">
            {isNewHighscore && (
              <span className="text-yellow-400 animate-bounce">🏆</span>
            )}
            <span className={`text-3xl font-bold transition-all duration-300 ${
              isNewHighscore 
                ? 'text-yellow-400 text-4xl drop-shadow-lg' 
                : 'text-white bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent'
            }`}>
              {highscore.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* New Highscore Celebration */}
      {isNewHighscore && (
        <div className="mt-4 text-center">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-yellow-500 to-orange-500 text-black px-4 py-2 rounded-full font-bold text-sm animate-bounce">
            <span>🎉</span>
            NEW HIGHSCORE!
            <span>🎉</span>
          </div>
        </div>
      )}

      {/* Progress Bar */}
      {highscore > 0 && (
        <div className="mt-4">
          <div className="text-xs text-gray-400 mb-2">Progress to beat highscore</div>
          <div className="w-full bg-gray-700 rounded-full h-2 overflow-hidden">
            <div 
              className="bg-gradient-to-r from-blue-500 to-cyan-500 h-2 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${Math.min((score / highscore) * 100, 100)}%` }}
            />
          </div>
        </div>
      )}
    </div>
  )
}

export default Score 