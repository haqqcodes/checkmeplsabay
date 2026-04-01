import RecentActivityItem from "./RecentActivityItem";

function RecentActivity({ activities, loading }) {
  if (loading) {
    return <p className="placeholder-text">Loading recent activity...</p>;
  }

  if (!activities || activities.length === 0) {
    return <p className="placeholder-text">No recent hosted quizzes yet.</p>;
  }

  return (
    <div className="recent-activity-list">
      {activities.map((activity) => (
        <RecentActivityItem key={activity.id} activity={activity} />
      ))}
    </div>
  );
}

export default RecentActivity;
