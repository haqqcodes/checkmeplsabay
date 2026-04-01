import "./TeacherDashboardPage.css";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer";
import HostQuizPopup from "../components/TeacherDashboard/HostQuizPopup";
import ProfileStatsSection from "../components/TeacherDashboard/ProfileStatsSection";
import QuizzesSection from "../components/TeacherDashboard/QuizzesSection";
import RecentActivitySection from "../components/TeacherDashboard/RecentActivitySection";
import TopPicksSection from "../components/TeacherDashboard/TopPicksSection";
import DashboardActionsSection from "../components/TeacherDashboard/DashboardActionsSection";
import HostQuizCard from "../components/TeacherDashboard/HostQuizCard";
import useTeacherDashboard from "../hooks/useTeacherDashboard";

function TeacherDashboardPage() {
  const {
    navigate,
    quizzes,
    loading,
    busyId,
    error,
    search,
    setSearch,
    name,
    recentActivity,
    stats,
    filteredQuizzes,
    showHostPopup,
    setHostPopup,
    selectedQuizId,
    setSelectedQuizId,
    loadDashboard,
    handleHostQuiz,
    handleRandomHostQuiz,
    removeQuiz,
    closeHostPopup,
  } = useTeacherDashboard();

  return (
    <div className="page">
      <Navbar />

      <main className="dashboard-layout">
        <ProfileStatsSection name={name} stats={stats} />

        <QuizzesSection
          loading={loading}
          error={error}
          search={search}
          setSearch={setSearch}
          filteredQuizzes={filteredQuizzes}
          busyId={busyId}
          removeQuiz={removeQuiz}
          onCreateQuiz={() => navigate("/teacher/quizzes/create")}
        />

        <RecentActivitySection activities={recentActivity} loading={loading} />

        <TopPicksSection
          quizzes={quizzes}
          loading={loading}
          onHost={handleHostQuiz}
        />

        <DashboardActionsSection
          busyId={busyId}
          onRandomHost={handleRandomHostQuiz}
          onRefresh={loadDashboard}
        />

        <HostQuizCard
          busyId={busyId}
          onOpenHostPopup={() => setHostPopup(true)}
        />

        {showHostPopup && (
          <HostQuizPopup
            quizzes={quizzes}
            selectedQuizId={selectedQuizId}
            setSelectedQuizId={setSelectedQuizId}
            onClose={closeHostPopup}
            onHost={handleHostQuiz}
          />
        )}
      </main>

      <Footer />
    </div>
  );
}

export default TeacherDashboardPage;