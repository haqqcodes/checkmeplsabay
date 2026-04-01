import "./StudentProfile.css";
import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import userIcon from "../assets/user-icon.png";
import add from "../assets/add.png";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer";
import StudentDashboardCard from "../components/StudentDashboardCard";
import httpClient from "../api/httpClient";
import RecentActivitySection from "../components/TeacherDashboard/RecentActivitySection";

function TeacherProfile(props) {
  const { id: paramId } = useParams();
  const id = paramId ?? props.myProfileId;

  const [stats, setStats] = useState(null);
  const [user, setUser] = useState(null);
  const [sendingFriendRequest, setSendingFriendRequest] = useState(false);
  const [friendRequestSent, setFriendRequestSent] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastVisible, setToastVisible] = useState(false);
  const [activity, setActivity] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await httpClient.get(`/teachers/${id}/stats/`);
        setStats(res.data);
        setActivity(res.data.recent_activity || []);
      } catch (err) {
        console.error("Failed to load teacher data", err);
      }
    };

    fetchData();
  }, [id]);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const res = await httpClient.get("/auth/me/");
        setUser(res.data);
      } catch {
        setUser(null);
      }
    };

    loadUser();
  }, []);

  const handleSendFriendRequest = async () => {
    if (sendingFriendRequest || friendRequestSent) return;

    setSendingFriendRequest(true);

    try {
      const res = await httpClient.post(`/friends/request/${id}/`);

      if (!res?.data && res?.status >= 400) {
        setToastMessage("Request failed");
        setToastVisible(true);
        setTimeout(() => setToastVisible(false), 2000);
        setTimeout(() => setToastMessage(""), 2500);
        return;
      }

      setFriendRequestSent(true);
      setToastMessage("Friend Request Sent");
      setToastVisible(true);
      setTimeout(() => setToastVisible(false), 2000);
      setTimeout(() => setToastMessage(""), 2500);
    } catch (err) {
      setToastMessage(err?.response?.data?.detail || "Failed to send request");
      setToastVisible(true);
      setTimeout(() => setToastVisible(false), 2000);
      setTimeout(() => setToastMessage(""), 2500);
    } finally {
      setSendingFriendRequest(false);
    }
  };

  return (
    <div className="page">
      <Navbar />

      <main className="page__main">
        <div
          style={{
            paddingTop: "40px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <img
              src={
                stats?.profile_picture
                  ? `http://localhost:8000${stats.profile_picture}`
                  : userIcon
              }
              alt="Profile"
              className="user-icon"
            />

            <div>
              <div style={{ fontSize: "30px" }} className="quiz-title">
                {stats?.display_name || "Teacher"}
              </div>
              <div style={{ fontSize: "18px" }} className="quiz-meta">
                @{stats?.username}
              </div>
            </div>
          </div>

          {user?.role === "TEACHER" && String(user.id) !== String(id) && (
            <button
              className="add-button"
              onClick={handleSendFriendRequest}
              disabled={sendingFriendRequest || friendRequestSent}
            >
              {friendRequestSent ? (
                "Sent"
              ) : (
                <img src={add} alt="Add" className="edit" />
              )}
            </button>
          )}
        </div>

        <section className="cards">
          <StudentDashboardCard
            title="Total Quizzes"
            value={stats?.total_quizzes ?? 0}
            subtitle="All Created"
          />
          <StudentDashboardCard
            title="Public Quizzes"
            value={stats?.public_quizzes ?? 0}
            subtitle="Visible to others"
          />
          <StudentDashboardCard
            title="Private Quizzes"
            value={stats?.private_quizzes ?? 0}
            subtitle="Hidden quizzes"
          />
        </section>

        <RecentActivitySection activities={activity} loading={!stats} />
      </main>

      {toastMessage && (
        <div className={`profile-toast ${toastVisible ? "show" : ""}`}>
          {toastMessage}
        </div>
      )}

      <Footer />
    </div>
  );
}

export default TeacherProfile;
