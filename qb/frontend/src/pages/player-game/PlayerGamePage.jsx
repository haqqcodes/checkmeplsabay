import { useParams } from "react-router-dom";
import LeaderboardComponent from "../host-game/EndScreenComponents/LeaderboardComponent";
import PollResultsComponent from "../host-game/EndScreenComponents/PollResultsComponent";
import PlayerQuestionPage from "./PlayerQuestionPage";
import HostDisconnectedPopup from "./QuestionComponents/HostDisconnectPopUp";
import usePlayerGame from "./hooks/usePlayerGame";
import "./PlayerGame.css";

export default function PlayerGamePage() {
  const { pin } = useParams();
  const {
    gameStatus, currentQuestion, duration, startTime,
    hostDisconnected, countdown, leaderboard,
    breakdown, questionType, answers, submitAnswer,
  } = usePlayerGame(pin);

  if (gameStatus === "waiting") return (
    <>
      {hostDisconnected && <HostDisconnectedPopup countdown={countdown} />}
      <div className="player-page player-page--light">
        <div className="player-card player-card--centered player-card--padded">
          <div className="player-spinner" />
          <p className="player-title">Waiting for host to start...</p>
          <p className="player-subtitle">The game will begin shortly</p>
        </div>
      </div>
    </>
  );

  if (gameStatus === "question_ended") return (
    <>
      {hostDisconnected && <HostDisconnectedPopup countdown={countdown} />}
      <div className="player-page">
        <div style={{ width: "100%", maxWidth: 560 }}>
          {questionType === "poll"
            ? <PollResultsComponent breakdown={breakdown} answers={answers} />
            : <LeaderboardComponent leaderboard={leaderboard} />
          }
        </div>
      </div>
    </>
  );

  return (
    <>
      {hostDisconnected && <HostDisconnectedPopup countdown={countdown} />}
      <PlayerQuestionPage
        key={currentQuestion?.id}
        question={currentQuestion}
        onAnswer={submitAnswer}
        showResults={gameStatus === "results"}
        duration={duration}
        startTime={startTime}
      />
    </>
  );
}