import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./StudentDashboardPage.css";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar/Navbar";
import httpClient from "../api/httpClient";
import { FriendsLeaderboard } from "../components/StudentDashboard/FriendsLeaderboard";
import { useStudentDashboard } from "../hooks/useStudentDashboard";
import { AttemptsModal } from "../components/StudentDashboard/AttemptsModal";
import { RecsModal } from "../components/StudentDashboard/RecsModal";
import { FriendsQuizzes } from "../components/StudentDashboard/FriendsQuizzes";
import { RecommendedQuizzes } from "../components/StudentDashboard/RecommendedQuizzes";
import { RecentAttempts } from "../components/StudentDashboard/RecentAttempts";
import { WelcomeStats } from "../components/StudentDashboard/WelcomeStats";



function StudentDashboardPage() {
  const [showAttemptsModal, setShowAttemptsModal] = useState(false);
  const [showRecsModal, setShowRecsModal] = useState(false);
  const [user, setUser] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

const navigate = useNavigate();

const { stats, attempts, allAttempts, quizzes, friendsQuizzes, paginationInfo, leaderboard, error, handleVote, openAllAttemptsModal} = useStudentDashboard(currentPage);

useEffect(() => {
  httpClient.get("/auth/me/").then((res) => setUser(res.data)).catch(() => setUser(null));
}, []);

  const handleSeeAllAttempts = () => {
    openAllAttemptsModal().then(() => setShowAttemptsModal(true));
  };

  const closeRecsModal = () => {setShowRecsModal(false); setCurrentPage(1);};

  return (
    <div className="app-wrapper">
      <Navbar />
      <div className="student-dashboard">
        <main className="main-content">
          <WelcomeStats user={user} stats={stats} onJoin={() => navigate("/join")} />
          <div className="quizzes-section">
            {error && <p className="dashboard-error">{error}</p>}
            <RecentAttempts attempts={attempts} onSeeAll={handleSeeAllAttempts} onVote={handleVote} />
            <RecommendedQuizzes quizzes={quizzes} onSeeAll={() => setShowRecsModal(true)} onVote={handleVote} />
            <FriendsQuizzes quizzes={friendsQuizzes} onVote={handleVote} />
          </div>
          <FriendsLeaderboard leaderboard={leaderboard} />
        </main>

        {showAttemptsModal && (
          <AttemptsModal attempts={allAttempts} onClose={() => setShowAttemptsModal(false)} onVote={handleVote} />
        )}
        {showRecsModal && (
          <RecsModal
            quizzes={quizzes}
            paginationInfo={paginationInfo}
            currentPage={currentPage}
            onPageChange={setCurrentPage}
            onClose={closeRecsModal}
            onVote={handleVote}
          />
        )}
      </div>
      <Footer />
    </div>
  );
}

export default StudentDashboardPage;
