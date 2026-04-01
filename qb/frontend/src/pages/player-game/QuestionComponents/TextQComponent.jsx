import { useState } from "react";
import CountdownTimer from "./CountdownTimer";
import "../PlayerQuestionPage.css";

export default function TextQuestionComponent({ question, onAnswer, duration, startTime, showResults }) {
  const [value, setValue] = useState("");
  const [submitted, setSubmitted] = useState(false);

  if (!question) return null;

  const handleSubmit = () => {
    if (!value.trim() || submitted || showResults) return;
    setSubmitted(true);
    onAnswer([value.trim()]);
  };

  return (
    <div className="player-page">
      <div className="player-card">
        <CountdownTimer duration={duration} startTime={startTime} />
        <h2 className="player-title">{question.question_text}</h2>
        <textarea
          className="player-textarea"
          placeholder="Type your answer..."
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={submitted || showResults}
          rows={4}
        />
        <button
          className="player-btn"
          onClick={handleSubmit}
          disabled={!value.trim() || submitted || showResults}
        >
          {submitted ? "Submitted" : "Submit Answer"}
        </button>
        {submitted && <p className="player-muted">Answer submitted — waiting for host...</p>}
      </div>
    </div>
  );
}