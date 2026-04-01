import { useParams } from "react-router-dom";
import "./GameControl.css";
import CountdownTimer from "../player-game/QuestionComponents/CountdownTimer";
import LeaderboardComponent from "./EndScreenComponents/LeaderboardComponent";
import PollResultsComponent from "./EndScreenComponents/PollResultsComponent";
import useGameControl from "./hooks/useGameControl";

export default function GameControl() {
  const { pin } = useParams();

  const {
    question,
    questionIndex,
    totalQuestions,
    answeredCount,
    totalPlayers,
    gamePhase,
    duration,
    startTime,
    leaderboard,
    breakdown,
    questionType,
    answers,
    shouldAutoEnd,
    sendEvent,
  } = useGameControl(pin);

  const answerProgress = totalPlayers > 0 ? (answeredCount / totalPlayers) * 100 : 0;

  return (
    <div className="gc-page">
      <header className="gc-topbar">
        <div className="gc-pin-badge">PIN: {pin}</div>
        <div className="gc-progress-label">
          {gamePhase !== "waiting" ? `${questionIndex + 1} / ${totalQuestions}` : ""}
        </div>
        <button className="gc-end-game-btn" onClick={() => sendEvent("end_game")}>
          End Game
        </button>
      </header>

      <main className="gc-main">
        {gamePhase === "waiting" && (
          <div className="gc-waiting">
            <p className="gc-waiting-text">Ready when you are</p>
            <button className="gc-next-btn" onClick={() => sendEvent("next_question")}>
              Start First Question
            </button>
          </div>
        )}

        {gamePhase === "question_active" && question && (
          <div className="gc-question-wrap">
            <CountdownTimer
              duration={duration}
              startTime={startTime}
              autoFire={shouldAutoEnd}
              onTimeUp={() => sendEvent("end_question")}
            />

            <p className="gc-question-type">
              {question.question_type?.replace("_", " ").toUpperCase()}
            </p>

            <h2 className="gc-question-text">{question.question_text}</h2>

            {question.question_type === "code_analysis" && question.code_snippet && (
              <div className="gc-code-block">
                <div className="gc-code-header">
                  <span className="gc-code-badge">{question.language}</span>
                  <span className="gc-code-type">{question.analysis_type}</span>
                </div>
                <pre className="gc-code-pre">
                  <code>{question.code_snippet}</code>
                </pre>
              </div>
            )}

            {question.answers && (
              <div className="gc-answers">
                {question.answers.map((a, i) => (
                  <div key={a.id} className="gc-answer-chip">
                    <span className="gc-answer-letter">{String.fromCharCode(65 + i)}</span>
                    <span className="gc-answer-text">{a.answer_text}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="gc-count-section">
              <div className="gc-count-row">
                <span className="gc-count-text">
                  {answeredCount} of {totalPlayers} answered
                </span>
                <span className="gc-count-pct">{Math.round(answerProgress)}%</span>
              </div>
              <div className="gc-progress-track">
                <div
                  className="gc-progress-fill"
                  style={{ width: `${answerProgress}%` }}
                />
              </div>
            </div>

            <button
              className="gc-end-question-btn"
              onClick={() => sendEvent("end_question")}
            >
              End Question
            </button>
          </div>
        )}

        {gamePhase === "question_ended" && (
          <div className="gc-ended-wrap">
            <p className="gc-ended-label">Question ended</p>

            {questionType === "poll" ? (
              <PollResultsComponent breakdown={breakdown} answers={answers} />
            ) : (
              <LeaderboardComponent leaderboard={leaderboard} />
            )}

            <div className="gc-ended-actions">
              <button className="gc-next-btn" onClick={() => sendEvent("next_question")}>
                Next Question
              </button>
              <button
                className="gc-end-game-btn-lg"
                onClick={() => sendEvent("end_game")}
              >
                End Game
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}