import "../PlayerQuestionPage.css";

export default function HostDisconnectedPopup({ countdown }) {
  return (
    <div className="host-disconnect-overlay">
      <div className="host-disconnect-card">
        <p className="host-disconnect-title">Host disconnected</p>
        <p className="host-disconnect-sub">Waiting for host to reconnect... {countdown}s</p>
      </div>
    </div>
  );
}