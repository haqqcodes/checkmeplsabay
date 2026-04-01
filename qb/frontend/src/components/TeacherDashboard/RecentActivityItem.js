function RecentActivityItem({ activity }) {
  return (
    <div className="recent-activity-item">
      <p className="recent-activity-text">
        <strong>{activity.is_me ? "You" : activity.host_name}</strong> hosted{" "}
        <span className="activity-quiz-title">{activity.quiz_title}</span>
      </p>

      <p className="recent-activity-meta">
        Status: {activity.status} • PIN: {activity.pin}
      </p>
    </div>
  );
}

export default RecentActivityItem;
