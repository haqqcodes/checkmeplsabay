import "./RecentActivitySection.css";
import RecentActivity from "./RecentActivity";

function RecentActivitySection({ activities, loading }) {
  return (
    <section className="recent-card big-card">
      <h2 className="recent-header">Recent Activity</h2>
      <div className="recent-content">
        <RecentActivity activities={activities} loading={loading} />
      </div>
    </section>
  );
}

export default RecentActivitySection;
