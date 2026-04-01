import { Link } from "react-router-dom";
import { VoteButtons } from "./VoteButtons";

export function QuizCard({ title, description, creatorUsername, linkTo, score, attemptedAt, rating, quizId, onVote, cardClassName = "quiz-box" }) {
  return (
    <div className={cardClassName}>
      <Link to={linkTo} style={{ textDecoration: 'none', color: 'inherit', flex: 1 }}>
        <div className="quiz-box-header">
          <h4>{title}</h4>
          {score !== undefined && <span>Score: <strong>{score}%</strong></span>}
        </div>
        <p className="quiz-description">{description}</p>
        <div className="quiz-metadata">
          <span>By: {creatorUsername}</span>
        </div>
        {attemptedAt && (
          <div className="quiz-footer">
            <span>Attempted: {new Date(attemptedAt).toLocaleDateString()}</span>
          </div>
        )}
      </Link>
      <VoteButtons quiz={{ id: quizId, rating }} onVote={onVote} />
    </div>
  );
}