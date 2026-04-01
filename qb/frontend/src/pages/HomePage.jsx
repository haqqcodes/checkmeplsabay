import React from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer";
import "./HomePage.css";
import { clearStoredTokens, getStoredToken } from "../api/httpClient";
import { fetchCurrentUser } from "../api/auth";

function HomePage() {
  const navigate = useNavigate();

  async function getCurrentUserRole() {
    const token = getStoredToken();
    if (!token) return null;

    try {
      const user = await fetchCurrentUser();
      return user.role || null;
    } catch {
      return null;
    }
  }



  async function handleLogin() {
    const role = await getCurrentUserRole();
  
    if (role === "STUDENT" || role === "TEACHER") {
      navigate("/dashboard");
    } else {
      clearStoredTokens();
      navigate("/login");
    }
  }
  

return (
    <div className="home-page">
      <Navbar />

      <main className="home-main">
        <section className="hero-section">
          <div className="hero-content">
            <p className="hero-badge">Computer Science Revision</p>
            <h1 className="hero-title">
              Live CS quizzes for real exam practice
            </h1>
            <p className="hero-subtitle">
              Practise Python, data structures, logic, networking and algorithm
              thinking through live quizzes built for GCSE and A Level computer
              science students.
            </p>

            <div className="hero-actions">
              <button
                className="btn btn--primary"
                type="button"
                onClick={() => navigate("/login")}
              >
                Get started
              </button>

              <button
                className="btn btn--secondary"
                type="button"
                onClick={() => navigate("/join")}
              >
                Join quiz
              </button>
            </div>
          </div>
        </section>

        <section className="role-section">
          <div className="role-card">
            <h2>For Teachers</h2>
            <p>
              Create GCSE and A Level computer science quizzes, set coding and
              algorithm questions, and run live classroom sessions from one place.
            </p>
            <button
              className="btn btn--primary"
              type="button"
              onClick={handleLogin}
            >
              Teacher login
            </button>
          </div>

          <div className="role-card">
            <h2>For Students</h2>
            <p>
              Revise Python, tracing, recursion, networks and problem solving by
              joining live quizzes or completing practice sets from your dashboard.
            </p>
            <button
              className="btn btn--secondary"
              type="button"
              onClick={handleLogin}
            >
              Student login
            </button>
          </div>
        </section>

        <section className="features-section">
          <div className="feature-card">
            <h3>Practise real CS topics</h3>
            <p>
              Revise Python, Boolean logic, networking, data structures and core
              algorithms in one place.
            </p>
          </div>

          <div className="feature-card">
            <h3>Go beyond basic multiple choice</h3>
            <p>
              Use coding, drag and drop and structured quiz formats to build real
              understanding, not just guesswork.
            </p>
          </div>

          <div className="feature-card">
            <h3>Run live revision sessions</h3>
            <p>
              Host fast classroom quizzes, track performance and keep students
              engaged with competitive live play.
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default HomePage;