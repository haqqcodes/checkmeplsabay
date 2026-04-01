import { useState } from "react";
import CountdownTimer from "./CountdownTimer";
import "../PlayerQuestionPage.css";

const ANSWER_COLORS = ["#e63946", "#2a9d8f", "#e9c46a", "#457b9d"];

export default function MCQComponent({ question, onAnswer, duration, startTime, showResults }) {
  const [selected, setSelected] = useState([]);
  const [submitted, setSubmitted] = useState(false);

  if (!question) return null;

  const isPoll = question.question_type === "poll";
  const correctCount = isPoll ? 1 : question.correct_answer_count;

  const handleSelect = (answer) => {
    if (showResults || submitted) return;
    setSelected(prev => {
      if (prev.find(a => a.id === answer.id)) return prev.filter(a => a.id !== answer.id);
      if (prev.length >= correctCount) return prev;
      return [...prev, answer];
    });
  };

  const handleSubmit = () => {
    if (selected.length < correctCount) return;
    setSubmitted(true);
    onAnswer(selected.map(a => a.id));
  };

  const canSubmit = selected.length >= correctCount;

  return (
    <div className="player-page">
      <div className="player-card">
        <CountdownTimer duration={duration} startTime={startTime} />
        <h2 className="player-title">{question.question_text}</h2>

        <div className="mcq-grid">
          {question.answers.map((answer, i) => {
            const isSelected = selected.find(a => a.id === answer.id);
            const isDisabled = showResults || (!isSelected && selected.length >= correctCount);
            return (
              <button
                key={answer.id}
                onClick={() => handleSelect(answer)}
                className="mcq-answer-btn"
                style={{
                  background: ANSWER_COLORS[i % ANSWER_COLORS.length],
                  opacity: isDisabled && !isSelected ? 0.4 : 1,
                  transform: isSelected ? "scale(0.97)" : "scale(1)",
                  outline: isSelected ? "3px solid white" : "none",
                  cursor: isDisabled ? "not-allowed" : "pointer",
                }}
              >
                {answer.answer_text}
              </button>
            );
          })}
        </div>

        <div className="mcq-submit-wrapper">
          <button
            className="player-btn"
            onClick={handleSubmit}
            disabled={!canSubmit}
            style={{ opacity: canSubmit ? 1 : 0.4, cursor: canSubmit ? "pointer" : "not-allowed" }}
          >
            {isPoll
              ? `Vote (${selected.length}/1 required)`
              : `Submit (${selected.length}/${correctCount} required)`
            }
          </button>
        </div>

        {submitted && <p className="player-muted">Answer submitted — waiting for host...</p>}
      </div>
    </div>
  );
}