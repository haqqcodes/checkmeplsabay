import "./DashboardActionsSection.css";
function DashboardActionsSection({ busyId, onRandomHost, onRefresh }) {
  return (
    <>
      <section className="random-card big-card">
        <button onClick={onRandomHost} disabled={busyId !== null}>
          <i className="dashboard-icon fa-solid fa-dice"></i>
        </button>
        <p className="card-label">Random Quiz</p>
      </section>

      <section className="refresh-card big-card">
        <button onClick={onRefresh} disabled={busyId !== null}>
          <i className="dashboard-icon fa-solid fa-arrow-rotate-left"></i>
        </button>
        <p className="card-label">Refresh</p>
      </section>
    </>
  );
}

export default DashboardActionsSection;
