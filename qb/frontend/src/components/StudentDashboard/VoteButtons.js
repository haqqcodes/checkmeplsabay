import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowUp, faArrowDown } from '@fortawesome/free-solid-svg-icons';

export function VoteButtons({ quiz, onVote }) {
  return (
    <div className="vote-buttons">
      <button className="vote-btn upvote" onClick={(e) => {
        e.stopPropagation();
        onVote(quiz.id, "upvote");
      }}>
        <FontAwesomeIcon icon={faArrowUp} /> {quiz.rating}
      </button>
      <button className="vote-btn downvote" onClick={(e) => {
        e.stopPropagation();
        onVote(quiz.id, "downvote");
      }}>
        <FontAwesomeIcon icon={faArrowDown} />
      </button>
    </div>
  );
}