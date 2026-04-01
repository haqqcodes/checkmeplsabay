import { useEffect, useState } from "react";
import "./SearchPage.css";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer";
import userIcon from "../assets/user-icon.png";
import { useNavigate } from "react-router-dom";
import httpClient from "../api/httpClient";
import SocialCenter from "../components/SocialCenter";

export default function UserSearchPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams();
    if (query) params.append("q", query);

    httpClient
      .get(`/search/users/?${params.toString()}`)
      .then((res) => {
        setResults(res.data);
      })
      .catch((err) => {
        console.error("Search error:", err);
        setResults([]);
      });
  }, [query]);

  return (
    <>
      <Navbar />

      <div className="search-page">
        <div className="search-container">
          <div className="social-section-wrapper">
            <SocialCenter />
          </div>

          <div className="search-header"></div>

          <div className="right-panel">
            <div className="top-controls">
              <div className="search-bar">
                <span className="search-icon">🔍</span>
                <input
                  className="search-input"
                  placeholder="Search users..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="search-results">
              {results.map((user) => (
                <div
                  key={user.id}
                  className="user-card"
                  onClick={() => {
                    if (user.role === "TEACHER") {
                      navigate(`/teachers/${user.id}`);
                    } else {
                      navigate(`/students/${user.id}`);
                    }
                  }}
                  style={{ cursor: "pointer" }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "14px",
                    }}
                  >
                  <img
                      src={userIcon}
                      alt=""
                      className="user-avatar"
                  />
                    <div className="user-info">
                      <div className="user-name">
                        {user.display_name || user.username}
                      </div>
                      <div className="user-username">@{user.username}</div>
                    </div>
                  </div>

                  <div
                    className={`role-badge ${
                      user.role === "TEACHER" ? "role-teacher" : "role-student"
                    }`}
                  >
                    {user.role === "TEACHER" ? "Teacher" : "Student"}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}