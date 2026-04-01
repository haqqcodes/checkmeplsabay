import "./StudentDashboardCard.css";

function StudentDashboardCard({ title, value, subtitle }) {
  return (
    <div className="s-card">
      <div className="s-card__title">{title}</div>
      <div className="s-card__value">{value}</div>
      {subtitle ? <div className="s-card__subtitle">{subtitle}</div> : null}
    </div>
  );
}

export default StudentDashboardCard;
