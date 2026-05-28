import React, { useState, useEffect, useCallback, useRef } from 'react';
import cards from './cards';
import './App.css';

const ROUND_TIME = 60;

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Register service worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

export default function App() {
  const [screen, setScreen] = useState('home'); // home | setup | game | roundEnd | final
  const [teams, setTeams] = useState([
    { name: 'Team Pandava', score: 0, color: '#f5c842' },
    { name: 'Team Kaurava', score: 0, color: '#e84393' }
  ]);
  const [rounds, setRounds] = useState(3);
  const [currentTeam, setCurrentTeam] = useState(0);
  const [currentRound, setCurrentRound] = useState(1);
  const [deck, setDeck] = useState([]);
  const [cardIndex, setCardIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_TIME);
  const [roundScore, setRoundScore] = useState(0);
  const [skipsLeft, setSkipsLeft] = useState(3);
  const [isRunning, setIsRunning] = useState(false);
  const [wrongCards, setWrongCards] = useState([]);
  const [correctCards, setCorrectCards] = useState([]);
  const [flash, setFlash] = useState(null); // 'correct' | 'wrong' | 'skip'
  const [teamName, setTeamName] = useState('');
  const [editingTeam, setEditingTeam] = useState(null);
  const timerRef = useRef(null);
  const flashRef = useRef(null);

  const triggerFlash = (type) => {
    setFlash(type);
    clearTimeout(flashRef.current);
    flashRef.current = setTimeout(() => setFlash(null), 600);
  };

  const startRound = useCallback(() => {
    setDeck(shuffle(cards));
    setCardIndex(0);
    setRoundScore(0);
    setSkipsLeft(3);
    setWrongCards([]);
    setCorrectCards([]);
    setTimeLeft(ROUND_TIME);
    setIsRunning(true);
    setScreen('game');
  }, []);

  useEffect(() => {
    if (isRunning && timeLeft > 0) {
      timerRef.current = setTimeout(() => setTimeLeft(t => t - 1), 1000);
    } else if (isRunning && timeLeft === 0) {
      setIsRunning(false);
      setTeams(prev => {
        const updated = [...prev];
        updated[currentTeam] = {
          ...updated[currentTeam],
          score: updated[currentTeam].score + roundScore
        };
        return updated;
      });
      setScreen('roundEnd');
    }
    return () => clearTimeout(timerRef.current);
  }, [isRunning, timeLeft, currentTeam, roundScore]);

  const handleCorrect = () => {
    if (!isRunning) return;
    triggerFlash('correct');
    setCorrectCards(prev => [...prev, deck[cardIndex]]);
    setRoundScore(s => s + 1);
    setCardIndex(i => i + 1);
  };

  const handleWrong = () => {
    if (!isRunning) return;
    triggerFlash('wrong');
    setWrongCards(prev => [...prev, deck[cardIndex]]);
    setRoundScore(s => Math.max(0, s - 1));
    setCardIndex(i => i + 1);
  };

  const handleSkip = () => {
    if (!isRunning || skipsLeft <= 0) return;
    triggerFlash('skip');
    setSkipsLeft(s => s - 1);
    setCardIndex(i => i + 1);
  };

  const handleNextTurn = () => {
    const nextTeam = (currentTeam + 1) % teams.length;
    setCurrentTeam(nextTeam);
    if (nextTeam === 0) {
      if (currentRound >= rounds) {
        setScreen('final');
        return;
      }
      setCurrentRound(r => r + 1);
    }
    setScreen('setup');
  };

  const currentCard = deck[cardIndex] || null;
  const timerPercent = (timeLeft / ROUND_TIME) * 100;
  const timerColor = timeLeft > 20 ? '#00c9b1' : timeLeft > 10 ? '#f5c842' : '#ff3b3b';

  const winner = (() => {
    if (screen !== 'final') return null;
    const max = Math.max(...teams.map(t => t.score));
    const winners = teams.filter(t => t.score === max);
    return winners.length === 1 ? winners[0] : null;
  })();

  return (
    <div className={`app ${flash ? `flash-${flash}` : ''}`}>
      <div className="om-bg" aria-hidden="true">
        {Array.from({ length: 6 }).map((_, i) => (
          <span key={i} className="om-symbol" style={{ '--i': i }}>ॐ</span>
        ))}
      </div>

      {/* HOME SCREEN */}
      {screen === 'home' && (
        <div className="screen home-screen">
          <div className="home-content">
            <div className="title-block">
              <span className="title-symbol">🪈</span>
              <h1 className="game-title">Krishna<br /><span>Taboo</span></h1>
              <p className="subtitle">The Sacred Word Game</p>
            </div>
            <div className="divider" />
            <div className="team-setup">
              <h2 className="section-title">Teams</h2>
              {teams.map((team, i) => (
                <div key={i} className="team-row">
                  {editingTeam === i ? (
                    <div className="team-edit">
                      <input
                        autoFocus
                        value={teamName}
                        onChange={e => setTeamName(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            if (teamName.trim()) {
                              setTeams(prev => {
                                const t = [...prev];
                                t[i] = { ...t[i], name: teamName.trim() };
                                return t;
                              });
                            }
                            setEditingTeam(null);
                          }
                        }}
                        maxLength={20}
                        placeholder="Team name…"
                        className="team-input"
                        style={{ '--tc': team.color }}
                      />
                      <button className="btn-icon" onClick={() => {
                        if (teamName.trim()) {
                          setTeams(prev => {
                            const t = [...prev];
                            t[i] = { ...t[i], name: teamName.trim() };
                            return t;
                          });
                        }
                        setEditingTeam(null);
                      }}>✓</button>
                    </div>
                  ) : (
                    <button
                      className="team-name-btn"
                      style={{ '--tc': team.color }}
                      onClick={() => { setTeamName(team.name); setEditingTeam(i); }}
                    >
                      <span className="team-dot" style={{ background: team.color }} />
                      <span>{team.name}</span>
                      <span className="edit-hint">✎</span>
                    </button>
                  )}
                </div>
              ))}
              <div className="rounds-row">
                <span className="rounds-label">Rounds</span>
                <div className="rounds-control">
                  {[1, 2, 3, 4, 5].map(n => (
                    <button
                      key={n}
                      className={`round-btn ${rounds === n ? 'active' : ''}`}
                      onClick={() => setRounds(n)}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <button className="btn-primary" onClick={() => { setCurrentTeam(0); setCurrentRound(1); setTeams(t => t.map(x => ({...x, score: 0}))); setScreen('setup'); }}>
              <span>Begin Game</span>
              <span className="btn-icon-right">→</span>
            </button>
            <p className="card-count">75 Sacred Cards · Bhagavad Gita & Krishna Lore</p>
          </div>
        </div>
      )}

      {/* SETUP / READY SCREEN */}
      {screen === 'setup' && (
        <div className="screen setup-screen">
          <div className="setup-content">
            <div className="round-badge">Round {currentRound} of {rounds}</div>
            <div className="team-turn-card" style={{ '--tc': teams[currentTeam].color }}>
              <span className="team-turn-label">It's your turn</span>
              <h2 className="team-turn-name">{teams[currentTeam].name}</h2>
              <div className="scores-mini">
                {teams.map((t, i) => (
                  <div key={i} className="score-mini-item" style={{ '--tc': t.color }}>
                    <span>{t.name}</span>
                    <strong>{t.score}</strong>
                  </div>
                ))}
              </div>
            </div>
            <ul className="rules-list">
              <li>🎯 Get your team to say the <strong>target word</strong></li>
              <li>🚫 Never use the <strong>5 forbidden words</strong></li>
              <li>⏩ You have <strong>3 skips</strong> this round</li>
              <li>❌ Wrong buzzes cost <strong>1 point</strong></li>
              <li>⏱ You have <strong>60 seconds</strong></li>
            </ul>
            <button className="btn-primary" onClick={startRound}>
              <span>Start Timer!</span>
              <span className="btn-icon-right">🕐</span>
            </button>
          </div>
        </div>
      )}

      {/* GAME SCREEN */}
      {screen === 'game' && (
        <div className="screen game-screen">
          {/* Timer bar */}
          <div className="timer-bar-wrap">
            <div
              className="timer-bar"
              style={{ width: `${timerPercent}%`, background: timerColor }}
            />
          </div>

          <div className="game-top">
            <div className="game-meta">
              <span className="team-indicator" style={{ color: teams[currentTeam].color }}>
                {teams[currentTeam].name}
              </span>
              <div className="timer-display" style={{ color: timerColor }}>
                {timeLeft}s
              </div>
            </div>
            <div className="live-score">
              <span className="ls-label">Score</span>
              <span className="ls-value">{roundScore}</span>
              <span className="ls-skips">⏩ {skipsLeft}</span>
            </div>
          </div>

          {currentCard ? (
            <div className="card-area">
              <div className="card">
                <div className="card-word">{currentCard.word}</div>
                <div className="card-divider">
                  <span>FORBIDDEN</span>
                </div>
                <ul className="taboo-words">
                  {currentCard.taboo.map((w, i) => (
                    <li key={i} className="taboo-word">
                      <span className="taboo-bullet">✕</span>{w}
                    </li>
                  ))}
                </ul>
                <div className="card-number">{cardIndex + 1} / {deck.length}</div>
              </div>

              <div className="action-buttons">
                <button className="btn-wrong" onClick={handleWrong} aria-label="Wrong / Taboo word used">
                  <span className="action-icon">✕</span>
                  <span>Taboo!</span>
                </button>
                <button
                  className={`btn-skip ${skipsLeft <= 0 ? 'disabled' : ''}`}
                  onClick={handleSkip}
                  disabled={skipsLeft <= 0}
                  aria-label="Skip card"
                >
                  <span className="action-icon">⏩</span>
                  <span>Skip</span>
                </button>
                <button className="btn-correct" onClick={handleCorrect} aria-label="Correct!">
                  <span className="action-icon">✓</span>
                  <span>Got it!</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="deck-empty">
              <p>All cards played!</p>
              <p className="deck-empty-sub">Wait for time to finish…</p>
            </div>
          )}
        </div>
      )}

      {/* ROUND END SCREEN */}
      {screen === 'roundEnd' && (
        <div className="screen roundend-screen">
          <div className="roundend-content">
            <div className="whistle-icon">🕉️</div>
            <h2 className="roundend-title">Time's Up!</h2>
            <div className="team-result" style={{ '--tc': teams[currentTeam].color }}>
              <span>{teams[currentTeam].name}</span>
              <div className="round-points">
                <strong>+{roundScore}</strong>
                <span>points this round</span>
              </div>
            </div>

            <div className="scoreboard">
              {teams.map((t, i) => (
                <div key={i} className="sb-row" style={{ '--tc': t.color }}>
                  <span className="sb-dot" style={{ background: t.color }} />
                  <span className="sb-name">{t.name}</span>
                  <span className="sb-score">{t.score}</span>
                </div>
              ))}
            </div>

            {correctCards.length > 0 && (
              <div className="card-review correct-review">
                <h3>✓ Correct ({correctCards.length})</h3>
                <div className="review-chips">
                  {correctCards.map(c => <span key={c.id} className="chip chip-correct">{c.word}</span>)}
                </div>
              </div>
            )}
            {wrongCards.length > 0 && (
              <div className="card-review wrong-review">
                <h3>✕ Taboo Used ({wrongCards.length})</h3>
                <div className="review-chips">
                  {wrongCards.map(c => <span key={c.id} className="chip chip-wrong">{c.word}</span>)}
                </div>
              </div>
            )}

            <button className="btn-primary" onClick={handleNextTurn}>
              {currentRound >= rounds && currentTeam === teams.length - 2
                ? <span>See Final Results 🏆</span>
                : <span>Next Turn →</span>}
            </button>
          </div>
        </div>
      )}

      {/* FINAL SCREEN */}
      {screen === 'final' && (
        <div className="screen final-screen">
          <div className="final-content">
            <div className="final-symbol">🏆</div>
            <h2 className="final-title">
              {winner ? `${winner.name} Wins!` : "It's a Tie! 🤝"}
            </h2>
            <div className="final-scores">
              {[...teams].sort((a, b) => b.score - a.score).map((t, i) => (
                <div key={t.name} className={`final-score-row ${i === 0 && winner ? 'winner-row' : ''}`} style={{ '--tc': t.color }}>
                  <span className="final-rank">{i === 0 && winner ? '👑' : `#${i + 1}`}</span>
                  <span className="final-team">{t.name}</span>
                  <span className="final-pts">{t.score} pts</span>
                </div>
              ))}
            </div>
            <blockquote className="gita-quote">
              "Let right deeds be thy motive, not the fruit which comes from them."
              <cite>— Bhagavad Gita</cite>
            </blockquote>
            <button className="btn-primary" onClick={() => {
              setTeams(t => t.map(x => ({ ...x, score: 0 })));
              setCurrentRound(1);
              setCurrentTeam(0);
              setScreen('home');
            }}>
              Play Again 🪈
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
