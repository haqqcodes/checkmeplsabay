import "./leaderboard.css";

function LeaderboardPagination({ page, totalPages, onPrevious, onNext }) {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <div className="leaderboard-pagination">
      <button
        className="btn btn--secondary"
        onClick={onPrevious}
        disabled={page === 1}
      >
        Previous
      </button>

      <span className="leaderboard-pagination-text">
        Page {page} of {totalPages}
      </span>

      <button
        className="btn btn--secondary"
        onClick={onNext}
        disabled={page === totalPages}
      >
        Next
      </button>
    </div>
  );
}

export default LeaderboardPagination;