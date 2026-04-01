import { useEffect, useState } from "react";
import { createGame } from "../hooks/games";
import { useNavigate } from "react-router-dom";
import { fetchCurrentUser } from "../api/auth";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowUp,
  faArrowDown,
  faSearch,
} from "@fortawesome/free-solid-svg-icons";
import httpClient from "../api/httpClient";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer";
import "./SearchPage.css";

export default function SearchPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [tags, setTags] = useState([]);
  const [selectedTags, setSelectedTags] = useState([]);
  const [results, setResults] = useState([]);
  const [sortBy, setSortBy] = useState("newest");

  useEffect(() => {
    httpClient
      .get("/tags/")
      .then((res) => {
        setTags(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => {
        console.error("Error fetching tags:", err);
        setTags([]); // fallback
      });
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (query) params.append("q", query);
    selectedTags.forEach((t) => params.append("tags", t));
    params.append("sort", sortBy);

    httpClient
      .get(`/search/?${params.toString()}`)
      .then((res) => {
        setResults(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => {
        console.error("Search error:", err);
        setResults([]);
      });
  }, [query, selectedTags, sortBy]);

  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    fetchCurrentUser()
      .then((user) => {
        console.log(user); // check the shape here
        setCurrentUser(user);
      })
      .catch((err) => console.error(err));
  }, []);

  const toggleTag = (tag) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleVote = (e, quizId, type) => {
    e.stopPropagation();
    httpClient
      .post(`/quizzes/${quizId}/${type}/`)
      .then((res) => {
        setResults((prev) =>
          prev.map((q) =>
            q.id === quizId ? { ...q, rating: res.data.rating } : q
          )
        );
      })
      .catch((err) => console.error("Vote error:", err));
  };

  const teacherHostQuiz = async (quizId) => {
    try {
      const { pin } = await createGame(quizId);
      sessionStorage.setItem("hostPin", pin);
      sessionStorage.setItem("hostWsUrl", `/ws/host/${pin}/`);
      navigate(`/host/lobby/${pin}`);
    } catch (err) {
      console.error("Failed to create game:", err);
    }
  };

  return (
    <>
      <Navbar />
      <div className="search-page">
        <div className="search-container">
          <header className="search-header">
            <h1 className="search-title">Browse Quizzes</h1>
            <p className="search-subtitle">
              Search and filter quizzes by topic
            </p>
          </header>

          <div className="search-layout">
            <aside className="left-panel">
              <h3 className="tags-title">Filter by Tags</h3>
              <div className="search-tags">
                {tags.map((tag) => (
                  <button
                    key={tag}
                    className={`tag-pill ${
                      selectedTags.includes(tag) ? "selected" : ""
                    }`}
                    onClick={() => toggleTag(tag)}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </aside>

            <main className="right-panel">
              <div className="top-controls">
                <div className="search-bar">
                  <FontAwesomeIcon icon={faSearch} className="search-icon" />
                  <input
                    className="search-input"
                    placeholder="Search quizzes..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </div>

                <div className="sort-buttons">
                  {["newest", "popular", "recommended"].map((mode) => (
                    <button
                      key={mode}
                      className={sortBy === mode ? "active" : ""}
                      onClick={() => setSortBy(mode)}
                    >
                      {mode.charAt(0).toUpperCase() + mode.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="search-results">
                {results.map((quiz) => (
                  <div
                    key={quiz.id}
                    className="quiz-card"
                    onClick={() =>
                      currentUser?.role === "TEACHER"
                        ? teacherHostQuiz(quiz.id)
                        : navigate(`/quiz/${quiz.id}`)
                    }
                  >
                    <div className="quiz-content">
                      <h3 className="quiz-title">{quiz.title}</h3>
                      <p className="quiz-desc">{quiz.description}</p>
                      <div className="quiz-tags">
                        {quiz.tags.map((tag) => (
                          <span key={tag} className="tag-pill small">
                            {tag}
                          </span>
                        ))}
                      </div>
                      <span className="quiz-creator">By {quiz.creator}</span>
                    </div>

                    <div className="vote-controls">
                      <button
                        className="vote-controls-btn upvote"
                        onClick={(e) => handleVote(e, quiz.id, "upvote")}
                      >
                        <FontAwesomeIcon icon={faArrowUp} /> {quiz.rating}
                      </button>
                      <button
                        className="vote-controls-btn downvote"
                        onClick={(e) => handleVote(e, quiz.id, "downvote")}
                      >
                        <FontAwesomeIcon icon={faArrowDown} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </main>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
