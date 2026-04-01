import { QuizCard } from "./QuizCard";

export function RecsModal({ quizzes, paginationInfo, currentPage, onPageChange, onClose, onVote }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h3>
          Recommended Quizzes{" "}
          <button className="see-all-btn" onClick={onClose}>Close</button>
        </h3>
        <div className="quiz-grid">
          {quizzes.map((quiz) => (
            <div key={quiz.id} onClick={onClose}>
              <QuizCard
                title={quiz.title}
                description={quiz.description}
                creatorUsername={quiz.creator_username}
                linkTo={`/quiz/${quiz.id}`}
                rating={quiz.rating}
                quizId={quiz.id}
                onVote={onVote}
                cardClassName="quiz-box recommended"
              />
            </div>
          ))}
        </div>

        {paginationInfo.total_pages > 1 && (
          <div className="pagination-controls">
            <button
              className="page-btn"
              onClick={() => onPageChange((p) => Math.max(p - 1, 1))}
              disabled={currentPage === 1}
            >
              &laquo; Previous
            </button>

            {[...Array(paginationInfo.total_pages)].map((_, i) => (
              <button
                key={i + 1}
                onClick={() => onPageChange(i + 1)}
                className={currentPage === i + 1 ? "active-page" : "page-btn"}
              >
                {i + 1}
              </button>
            ))}

            <button
              className="page-btn"
              onClick={() => onPageChange((p) => Math.min(p + 1, paginationInfo.total_pages))}
              disabled={currentPage === paginationInfo.total_pages}
            >
              Next &raquo;
            </button>
          </div>
        )}
      </div>
    </div>
  );
}