import "./css/HostQuizCard.css";
function HostQuizCard({ busyId, onOpenHostPopup }) {
  return (
    <section className="host-card">
      <button
        className="btn host-button"
        onClick={onOpenHostPopup}
        disabled={busyId !== null}
      >
        HOST GAME
      </button>
    </section>
  );
}

export default HostQuizCard;
