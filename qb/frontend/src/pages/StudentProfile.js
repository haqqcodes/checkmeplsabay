import "./StudentProfile.css";
import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import userIcon from "../assets/user-icon.png";
import edit from "../assets/edit.png";
import add from "../assets/add.png";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer";
import StudentDashboardCard from "../components/StudentDashboardCard";
import httpClient, { getStoredToken } from "../api/httpClient";

function StudentProfile(props) {
  const navigate = useNavigate();
  const { id: paramId } = useParams();
  const id = paramId ?? props.myProfileId;

  const [student, setStudent] = useState(null);
  const [user, setUser] = useState(null);
  const isOwnProfile = user && String(user.id) === String(id);
  const [showEditModal, setShowEditModal] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [toastMessage, setToastMessage] = useState("");
  const [toastVisible, setToastVisible] = useState(false);
  const [sendingFriendRequest, setSendingFriendRequest] = useState(false);
  const [friendRequestSent, setFriendRequestSent] = useState(false);

  useEffect(() => {
    const loadUser = async () => {
      const token = getStoredToken();
      if (!token) {
        setUser(null);
        return;
      }

      try {
        const data = await httpClient.get("/auth/me/");
        setUser(data.data);
      } catch {
        setUser(null);
      }
    };

    loadUser();
  }, []);

  const openEditModal = () => {
    setDisplayName(student?.display_name || "");
    setUsername(student?.username || "");
    setShowEditModal(true);
  };

  const handleSaveProfile = async () => {
    const token = getStoredToken();
    const data = new FormData();
    data.append("display_name", displayName);
    data.append("username", username);

    try {
      const response = await fetch(
        `http://localhost:8000/api/students/${id}/`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: data,
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const updatedStudent = await response.json();
      setStudent(updatedStudent);
      setShowEditModal(false);

      setToastMessage("Profile updated");
      setToastVisible(true);

      setTimeout(() => {
        setToastVisible(false);
      }, 2000);
      setTimeout(() => {
        setToastMessage("");
      }, 2500);
    } catch (error) {
      console.error("Failed to update profile:", error);
    }
  };

  const handleSendFriendRequest = async () => {
    setSendingFriendRequest(true);
    const token = localStorage.getItem("token");
    const url = `http://localhost:8000/api/friend-request/${id}/`;

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        setToastMessage("Request already sent or failed");
        setToastVisible(true);

        setTimeout(() => {
          setToastVisible(false);
        }, 2000);
        setTimeout(() => {
          setToastMessage("");
        }, 2500);
        return;
      }

      setFriendRequestSent(true);
      setToastMessage("Friend Request Sent");
      setToastVisible(true);

      setTimeout(() => {
        setToastVisible(false);
      }, 2000);
      setTimeout(() => {
        setToastMessage("");
      }, 2500);
    } catch (error) {
      setToastMessage("Failed to send request");
    } finally {
      setSendingFriendRequest(false);
    }
  };

  useEffect(() => {
    const token = getStoredToken();
    const url = `http://localhost:8000/api/students/${id}/`;

    fetch(url, {
      headers: token
        ? {
            Authorization: `Bearer ${token}`,
          }
        : {},
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        return response.json();
      })
      .then((data) => {
        setStudent(data);
      })
      .catch((error) => {
        console.error("Failed to fetch student profile:", error);
      });
  }, [id]);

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
            <img src={userIcon} alt="Profile" className="user-icon" />

            <div>
              <div style={{ fontSize: "30px" }} className="quiz-title">
                {student?.display_name}
              </div>
              <div style={{ fontSize: "18px" }} className="quiz-meta">
                @{student?.username}
              </div>
            </div>
          </div>

          {isOwnProfile ? (
            <button className="icon-button" onClick={openEditModal}>
              <img src={edit} alt="Edit" className="edit" />
            </button>
          ) : user?.role === "STUDENT" ? (
            <button className="add-button" onClick={handleSendFriendRequest}>
              <img src={add} alt="Add" className="edit" />
            </button>
          ) : null}
        </div>

        <section className="cards">
          <StudentDashboardCard
            title="Total Quizzes Joined"
            value={student?.quizzes_attempted ?? 0}
            subtitle="All Attempted"
          />
          <StudentDashboardCard
            title="Total Quizzes Completed"
            value={student?.quizzes_completed ?? 0}
            subtitle="Completed"
          />
          <StudentDashboardCard
            title="Average Score"
            value={`${Math.round(student?.average_percentage ?? 0)}%`}
            subtitle="Average Score From All Quizzes"
          />
        </section>

        <section className="panel">
          <h2 className="panel__title">Recently Joined Quiz</h2>

          <div className="quiz-list">
            {!student?.joined_quizzes || student.joined_quizzes.length === 0 ? (
              <div className="quiz-row">
                <div>
                  <div className="quiz-title">None completed</div>
                </div>
              </div>
            ) : (
              student.joined_quizzes.map((quiz) => (
                <div key={quiz.id} className="quiz-row">
                  <div>
                    <div className="quiz-title">{quiz.title}</div>
                    <div className="quiz-meta">
                      Created {new Date(quiz.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  <button
                    className="btn btn--secondary"
                    onClick={() => navigate(`/quiz/${quiz.quiz_id || quiz.id}`)}
                  >
                    Open
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </main>

      {showEditModal && (
        <div>
          <div className="modal-overlay">
            <div className="modal">
              <h2>Edit Profile</h2>

              <label>Display Name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />

              <label>Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />

              <div className="modal-actions">
                <button
                  className="btn btn--secondary"
                  type="button"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button
                  className="btn btn--primary"
                  type="button"
                  onClick={handleSaveProfile}
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toastMessage && (
        <div className={`profile-toast ${toastVisible ? "show" : ""}`}>
          {toastMessage}
        </div>
      )}

      <Footer />
    </div>
  );
}
export default StudentProfile;
