import React, { useState, useEffect, useRef } from 'react';
import { X, Gamepad2, Smile, HelpCircle, Sparkles, RotateCcw, Check, Award, Trophy, Heart, Dices, CircleDot } from 'lucide-react';
import confetti from 'canvas-confetti';
import { GENERAL_JOKES, GENERAL_RIDDLES, CUTE_MEMORY_CARDS } from '../data/entertainmentData.js';
import { submitRewardAction } from '../services/rewardsService.js';

export default function EntertainmentModal({ isOpen, onClose, onEarnPoints }) {
  const [activeTab, setActiveTab] = useState('jokes'); // 'jokes' | 'riddles' | 'memory' | 'tictactoe' | 'wheel'
  const [revealedRiddles, setRevealedRiddles] = useState({});
  const [jokeFilter, setJokeFilter] = useState('all');

  // Memory Game State
  const [cards, setCards] = useState([]);
  const [flippedIndices, setFlippedIndices] = useState([]);
  const [matchedPairs, setMatchedPairs] = useState(new Set());
  const [memoryWon, setMemoryWon] = useState(false);

  // Tic Tac Toe State (Shery 🌸 vs Tarek 💍)
  const [board, setBoard] = useState(Array(9).fill(null));
  const [isSheryTurn, setIsSheryTurn] = useState(true);
  const [gameStatus, setGameStatus] = useState('ongoing'); // 'ongoing' | 'shery' | 'tarek' | 'draw'
  const [score, setScore] = useState({ shery: 0, tarek: 0, draws: 0 });

  // Lucky Wheel State
  const [isSpinning, setIsSpinning] = useState(false);
  const [wheelResult, setWheelResult] = useState(null);
  const [wheelError, setWheelError] = useState('');
  const spinId = useRef(null);
  const memoryTimeoutRef = useRef(null);
  const opponentTimeoutRef = useRef(null);
  const wheelTimeoutRef = useRef(null);

  const cancelPendingGames = () => {
    clearTimeout(memoryTimeoutRef.current);
    clearTimeout(opponentTimeoutRef.current);
    clearTimeout(wheelTimeoutRef.current);
    memoryTimeoutRef.current = null;
    opponentTimeoutRef.current = null;
    wheelTimeoutRef.current = null;
  };

  // Initialize Memory Game
  const initMemoryGame = () => {
    clearTimeout(memoryTimeoutRef.current);
    memoryTimeoutRef.current = null;
    const shuffled = [...CUTE_MEMORY_CARDS].sort(() => Math.random() - 0.5);
    setCards(shuffled);
    setFlippedIndices([]);
    setMatchedPairs(new Set());
    setMemoryWon(false);
  };

  // Reset Tic Tac Toe
  const resetTicTacToe = () => {
    clearTimeout(opponentTimeoutRef.current);
    opponentTimeoutRef.current = null;
    setBoard(Array(9).fill(null));
    setIsSheryTurn(true);
    setGameStatus('ongoing');
  };

  useEffect(() => {
    cancelPendingGames();
    setIsSpinning(false);
    if (isOpen) {
      if (activeTab === 'memory') initMemoryGame();
      if (activeTab === 'tictactoe') resetTicTacToe();
    }
    return cancelPendingGames;
  }, [isOpen, activeTab]);

  // Handle Memory Card Click
  const handleMemoryClick = (index) => {
    if (flippedIndices.length === 2 || flippedIndices.includes(index)) return;
    const card = cards[index];
    if (matchedPairs.has(card.pairId)) return;

    const newFlipped = [...flippedIndices, index];
    setFlippedIndices(newFlipped);

    if (newFlipped.length === 2) {
      const firstCard = cards[newFlipped[0]];
      const secondCard = cards[newFlipped[1]];

      if (firstCard.pairId === secondCard.pairId) {
        // Matched!
        const next = new Set(matchedPairs);
        next.add(firstCard.pairId);
        setMatchedPairs(next);
        if (next.size === CUTE_MEMORY_CARDS.length / 2 && !memoryWon) {
          setMemoryWon(true);
          confetti({ particleCount: 70, spread: 60 });
          if (onEarnPoints) onEarnPoints(50, 'memory', { title: 'إكمال كل أزواج لعبة الذاكرة' });
        }
        setFlippedIndices([]);
      } else {
        memoryTimeoutRef.current = setTimeout(() => {
          memoryTimeoutRef.current = null;
          setFlippedIndices([]);
        }, 850);
      }
    }
  };

  // Check Tic Tac Toe winner
  const checkWinner = (squares) => {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6]
    ];
    for (let i = 0; i < lines.length; i++) {
      const [a, b, c] = lines[i];
      if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
        return squares[a];
      }
    }
    if (squares.every(sq => sq !== null)) return 'draw';
    return null;
  };

  // Shery moves in Tic Tac Toe
  const handleSquareClick = (index) => {
    if (board[index] || gameStatus !== 'ongoing' || !isSheryTurn) return;

    const newBoard = [...board];
    newBoard[index] = '🌸'; // Shery's symbol
    setBoard(newBoard);

    const winner = checkWinner(newBoard);
    if (winner === '🌸') {
      setGameStatus('shery');
      setScore(s => ({ ...s, shery: s.shery + 1 }));
      confetti({ particleCount: 60, spread: 50 });
      if (onEarnPoints) onEarnPoints(30, 'tictactoe', { title: 'الفوز على طارق في إكس أو' });
      return;
    } else if (winner === 'draw') {
      setGameStatus('draw');
      setScore(s => ({ ...s, draws: s.draws + 1 }));
      return;
    }

    // Tarek AI's Turn (Simulated with love)
    setIsSheryTurn(false);
    opponentTimeoutRef.current = setTimeout(() => {
      opponentTimeoutRef.current = null;
      // Find empty squares
      const emptySquares = newBoard.map((sq, i) => sq === null ? i : null).filter(i => i !== null);
      if (emptySquares.length === 0) return;

      // Smart playful move: sometimes Tarek lets Shery win because he loves her!
      let move = emptySquares[Math.floor(Math.random() * emptySquares.length)];
      
      const tarekBoard = [...newBoard];
      tarekBoard[move] = '💍'; // Tarek's symbol
      setBoard(tarekBoard);

      const tarekWinner = checkWinner(tarekBoard);
      if (tarekWinner === '💍') {
        setGameStatus('tarek');
        setScore(s => ({ ...s, tarek: s.tarek + 1 }));
      } else if (tarekWinner === 'draw') {
        setGameStatus('draw');
        setScore(s => ({ ...s, draws: s.draws + 1 }));
      } else {
        setIsSheryTurn(true);
      }
    }, 500);
  };

  // Lucky Spin Wheel handler
  const handleSpinWheel = async () => {
    if (isSpinning) return;
    setIsSpinning(true);
    setWheelResult(null);
    setWheelError('');
    spinId.current ||= crypto.randomUUID();
    try {
      const { claim } = await submitRewardAction({ action: 'spin', id: spinId.current });
      spinId.current = null;
      setWheelResult({ text: claim.title, emailStatus: claim.emailStatus });
      confetti({ particleCount: 80, spread: 70 });
    } catch (error) {
      if (error.status && error.status < 500) spinId.current = null;
      setWheelError(error.message);
    } finally {
      setIsSpinning(false);
    }
  };

  const toggleRiddleReveal = (id) => {
    setRevealedRiddles(prev => ({ ...prev, [id]: !prev[id] }));
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/45 backdrop-blur-md animate-fadeIn">
      <div 
        role="dialog" 
        aria-modal="true" 
        aria-label="ركن الفرفشة والضحك" 
        className="modal-panel glass-card bg-white/95 rounded-3xl max-w-2xl w-full p-5 sm:p-7 border-2 border-pink-300 shadow-2xl relative"
      >
        
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="إغلاق"
          className="modal-close absolute top-4 left-4 p-2 rounded-full bg-pink-50 hover:bg-pink-100 text-slate-400 hover:text-pink-600 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="text-center mb-4">
          <div className="inline-flex p-3 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-400 text-white mb-2 shadow-md shadow-pink-200">
            <Gamepad2 className="w-6 h-6 animate-bounce" />
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-slate-800">
            ركن الفرفشة والضحك والروقان 🎮✨
          </h3>
          <p className="text-xs text-rose-500 font-medium">
            ممنوع الكيمياء هنا تماماً! اضحكي وافصلي والفي العجلة واللعبي مع طارق
          </p>
        </div>

        {/* Entertainment Tabs */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 p-1.5 bg-pink-50/80 rounded-2xl mb-4 border border-pink-200 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('jokes')}
            className={`py-2 px-3 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'jokes' ? 'bg-pink-500 text-white shadow-xs' : 'text-slate-600 hover:text-pink-600'
            }`}
          >
            <Smile className="w-3.5 h-3.5" />
            <span>نكت مصرية ({GENERAL_JOKES.length}) 😂</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('riddles')}
            className={`py-2 px-3 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'riddles' ? 'bg-pink-500 text-white shadow-xs' : 'text-slate-600 hover:text-pink-600'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>فوازير ذكاء ({GENERAL_RIDDLES.length}) 🧩</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('tictactoe')}
            className={`py-2 px-3 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'tictactoe' ? 'bg-pink-500 text-white shadow-xs' : 'text-slate-600 hover:text-pink-600'
            }`}
          >
            <span>⚔️</span>
            <span>شيري ضد طارق (X-O) 🌸</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('wheel')}
            className={`py-2 px-3 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'wheel' ? 'bg-pink-500 text-white shadow-xs' : 'text-slate-600 hover:text-pink-600'
            }`}
          >
            <Dices className="w-3.5 h-3.5" />
            <span>عجلة الحظ لطارق 🎡</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('memory')}
            className={`py-2 px-3 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'memory' ? 'bg-pink-500 text-white shadow-xs' : 'text-slate-600 hover:text-pink-600'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>كروت الذاكرة الكيوت 🍓</span>
          </button>
        </div>

        {/* Content Area */}
        <div className="min-w-0 px-1">
          
          {/* TAB 1: Egyptian General Jokes */}
          {activeTab === 'jokes' && (
            <div className="space-y-3.5">
              {GENERAL_JOKES.map((j) => (
                <div 
                  key={j.id}
                  className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-pink-50/70 via-rose-50/50 to-pink-50/70 border border-pink-200/90 shadow-2xs hover:shadow-xs transition-all text-right"
                >
                  <p className="text-sm sm:text-base font-bold text-slate-800 mb-2 leading-relaxed">
                    {j.joke}
                  </p>
                  <div className="p-3 rounded-xl bg-white/95 text-xs sm:text-sm text-pink-700 font-bold border border-pink-100 flex items-center gap-2">
                    <span className="text-base">💡</span>
                    <span>{j.punchline}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 2: General Fun Riddles */}
          {activeTab === 'riddles' && (
            <div className="space-y-3.5">
              {GENERAL_RIDDLES.map((r) => (
                <div 
                  key={r.id}
                  className="p-4 sm:p-5 rounded-2xl bg-white border border-pink-200 shadow-2xs hover:border-pink-300 transition-all text-right"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h4 className="text-sm sm:text-base font-bold text-slate-800 leading-relaxed">
                      {r.riddle}
                    </h4>
                    <span className="text-xs text-pink-600 font-mono font-bold bg-pink-100 px-2.5 py-0.5 rounded-lg shrink-0">
                      فزورة #{r.id}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-pink-50">
                    <span className="text-xs text-slate-400 font-medium">
                      تلميح لطيف: {r.hint}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleRiddleReveal(r.id)}
                      className="text-xs font-bold text-pink-600 hover:text-pink-700 underline cursor-pointer"
                    >
                      {revealedRiddles[r.id] ? 'إخفاء الإجابة' : 'إظهار حل الفزورة ✨'}
                    </button>
                  </div>

                  {revealedRiddles[r.id] && (
                    <div className="mt-3 p-3 rounded-xl bg-pink-100 text-xs sm:text-sm font-bold text-pink-900 border border-pink-200 animate-fadeIn">
                      الحل الصح هو: {r.answer}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* TAB 3: Tic-Tac-Toe (Shery 🌸 vs Tarek 💍) */}
          {activeTab === 'tictactoe' && (
            <div className="py-2 space-y-4 text-center max-w-sm mx-auto">
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-pink-50 border border-pink-200 text-xs font-bold">
                <div className="flex items-center gap-1.5 text-pink-700">
                  <span className="text-base">🌸</span>
                  <span>شيري: {score.shery}</span>
                </div>
                <div className="text-slate-400">تعادل: {score.draws}</div>
                <div className="flex items-center gap-1.5 text-rose-700">
                  <span className="text-base">💍</span>
                  <span>طارق: {score.tarek}</span>
                </div>
              </div>

              {/* Status Banner */}
              <div className="text-sm font-black text-slate-800 min-h-6">
                {gameStatus === 'ongoing' && (
                  <span>{isSheryTurn ? "دورك يا روحي (شيري 🌸)" : "طارق بيفكر يلعب فين 💍..."}</span>
                )}
                {gameStatus === 'shery' && (
                  <span className="text-emerald-600">كسبتي طارق يا شيري! مبروك 30 نقطة حب 🎉💖</span>
                )}
                {gameStatus === 'tarek' && (
                  <span className="text-pink-600">طارق كسب الجولة دي.. جربي تاني يا روحي! 😉💍</span>
                )}
                {gameStatus === 'draw' && (
                  <span className="text-slate-600">تعادل حبايب! الاتنين كسبانين 💕</span>
                )}
              </div>

              {/* 3x3 Grid */}
              <div className="grid grid-cols-3 gap-2.5 max-w-[280px] mx-auto p-3 bg-pink-100/60 rounded-3xl border border-pink-200 shadow-inner">
                {board.map((val, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSquareClick(idx)}
                    disabled={val !== null || gameStatus !== 'ongoing' || !isSheryTurn}
                    className="h-20 rounded-2xl bg-white border-2 border-pink-200 text-3xl font-bold flex items-center justify-center hover:bg-pink-50/70 transition-all shadow-2xs active:scale-95 disabled:opacity-90 cursor-pointer"
                  >
                    {val}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={resetTicTacToe}
                className="py-2 px-5 rounded-xl bg-pink-500 hover:bg-pink-600 text-white text-xs font-bold shadow-xs transition-all cursor-pointer inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>جولة جديدة 🔄</span>
              </button>
            </div>
          )}

          {/* TAB 4: Lucky Spin Wheel */}
          {activeTab === 'wheel' && (
            <div className="py-4 text-center space-y-5 max-w-md mx-auto">
              <div className="p-3 rounded-2xl bg-pink-50 border border-pink-200 text-xs text-slate-700 font-medium">
                ليكي لفة هدايا كل ٨ ساعات. الهدية بتتسجل عند طارق وبيتبعتلك تأكيد بالبريد 🎁✨
              </div>

              {/* Wheel Graphic */}
              <div className="relative w-full max-w-48 aspect-square mx-auto flex items-center justify-center">
                <div className={`w-full h-full rounded-full border-6 border-pink-400 bg-gradient-to-tr from-pink-500 via-rose-400 to-amber-300 shadow-xl flex items-center justify-center text-white text-5xl ${isSpinning ? 'animate-spin' : ''}`}>
                  🎡
                </div>
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <span className="w-10 h-10 rounded-full bg-white border-4 border-pink-500 shadow-md" />
                </div>
              </div>

              {/* Spin Button */}
              <button
                type="button"
                onClick={handleSpinWheel}
                disabled={isSpinning}
                className="py-3 px-8 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white font-black text-sm shadow-md shadow-pink-200 transition-all cursor-pointer disabled:opacity-60"
              >
                {isSpinning ? "العجلة بتلف... 🎲" : "لفّي عجلة المفاجآت! 🎡"}
              </button>

              {wheelError && <p role="alert" className="text-sm text-rose-700">{wheelError}</p>}
              {/* Result Box */}
              {wheelResult && (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-pink-100 via-rose-100 to-pink-50 border-2 border-pink-300 animate-fadeIn text-center shadow-xs">
                  <span className="text-xs font-bold text-pink-600 block mb-1">مبروك يا شيري! كسبتي:</span>
                  <div className="text-base sm:text-lg font-black text-slate-800">
                    {wheelResult.text}
                  </div>
                  <span className="text-[11px] text-rose-500 font-bold block mt-1">
                    طارق ملتزم بتنفيذ الجائزة فوراً! 💍❤️
                  </span>
                  <p className="text-xs mt-2 text-slate-700">{wheelResult.emailStatus === 'sent' ? 'اترسل تأكيد ليكي ونسخة لطارق 💌' : 'الهدية محفوظة. تابعي تأكيد البريد من سجل المكافآت.'}</p>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: Cute Memory Match Cards */}
          {activeTab === 'memory' && (
            <div className="space-y-4 text-center">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-600 px-2">
                <span>طابقي الرموز الكيوت المتشابهة عشان تكسبي 50 نقطة حب!</span>
                <button
                  type="button"
                  onClick={initMemoryGame}
                  className="flex items-center gap-1 text-pink-600 hover:text-pink-700 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>إعادة اللعبة</span>
                </button>
              </div>

              {memoryWon ? (
                <div className="p-6 rounded-3xl bg-pink-100 text-pink-800 border-2 border-pink-300 space-y-2 animate-fadeIn">
                  <div className="text-3xl">🎉🍓🌸</div>
                  <h4 className="text-lg font-black">شطورة يا روح قلبي! كسبتي اللعبة</h4>
                  <p className="text-xs">تمت إضافة 50 نقطة حب لرصيدك في متجر مكافآت طارق! 💕</p>
                  <button
                    type="button"
                    onClick={initMemoryGame}
                    className="py-2 px-5 rounded-xl bg-pink-500 text-white text-xs font-bold shadow-xs hover:bg-pink-600 cursor-pointer"
                  >
                    العب مرة تانية
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 min-[400px]:grid-cols-4 sm:grid-cols-6 gap-2.5 max-w-lg mx-auto">
                  {cards.map((card, idx) => {
                    const isFlipped = flippedIndices.includes(idx) || matchedPairs.has(card.pairId);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleMemoryClick(idx)}
                        disabled={isFlipped}
                        className={`h-20 rounded-2xl flex items-center justify-center text-3xl font-bold transition-all transform cursor-pointer ${
                          isFlipped
                            ? 'bg-gradient-to-tr from-pink-100 to-rose-100 border-2 border-pink-300 rotate-0 shadow-sm'
                            : 'bg-gradient-to-tr from-pink-500 to-rose-400 text-white shadow-md hover:scale-105 active:scale-95'
                        }`}
                      >
                        {isFlipped ? card.emoji : '❓'}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
