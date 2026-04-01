import TeacherDashboardCard from "./TeacherDashboardCard";
import "./css/ProfileStatsSection.css";

function ProfileStatsSection({ name, stats }) {
  return (
    <section className="profile-card big-card">
      <h2 className="welcome-title">
        Welcome back, <strong>{name}</strong>
      </h2>

      <TeacherDashboardCard
        title="Total Quizzes"
        value={stats.total_quizzes}
        subtitle="Created by you"
      />

      <TeacherDashboardCard
        title="Public Quizzes"
        value={stats.public_quizzes}
        subtitle="Visible to students and other teachers"
      />

      <TeacherDashboardCard
        title="Private Quizzes"
        value={stats.private_quizzes}
        subtitle="Hidden quizzes"
      />
    </section>
  );
}

export default ProfileStatsSection;
