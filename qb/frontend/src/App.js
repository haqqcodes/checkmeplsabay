import { Navigate, Route, Routes, Outlet } from "react-router-dom";
import "./App.css";
import HomePage from "./pages/HomePage";
import AuthPage from "./pages/AuthPage";
import CreateQuizPage from "./pages/create-quiz/CreateQuizPage";
import JoinPage from "./pages/JoinPage";
import DashboardRouter from "./routers/DashboardRouter";
import ProfileRouter from "./routers/ProfileRouter";
import TeacherProfilePage from "./pages/TeacherProfilePage";
import ProtectedRoute from "./components/ProtectedRoute";
import StudentProfile from "./pages/StudentProfile";
import QuizLeaderboardPage from "./pages/QuizLeaderboardPage";
import GameControl from "./pages/host-game/GameControl";
import PlayerLobby from "./pages/player-game/PlayerLobby";
import HostLobby from "./pages/host-game/HostLobby";
import { GameSocketProvider } from "./context/GameSocketContext";
import PlayerGamePage from "./pages/player-game/PlayerGamePage";
import HostEndPage from "./pages/host-game/HostEndPage";
import PlayerEndPage from "./pages/player-game/PlayerEndPage";
import NonLiveQuizPage from "./pages/non-live-quiz/NonLiveQuizPage";
import SearchPage from "./pages/SearchPage";
import SearchUsers from "./pages/SearchUsers";
import GlobalLeaderboardPage from "./pages/GlobalLeaderboardPage";
import GameLeaderboardPage from "./pages/GameLeaderboardPage";

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<AuthPage />} />
      <Route path="/search" element={<SearchPage />} />
      <Route path="/search/users" element={<SearchUsers />} />
      <Route path="/teachers/:id" element={<TeacherProfilePage />} />
      <Route
        path="/quizzes/:id/leaderboard"
        element={<QuizLeaderboardPage />}
      />
      <Route path="/leaderboard/global" element={<GlobalLeaderboardPage />} />

      <Route
        path="/teacher/quizzes"
        element={<Navigate to="/dashboard" replace />}
      />

      <Route path="/teacher/quizzes/create" element={<CreateQuizPage />} />
      <Route path="/teacher/quizzes/:id/edit" element={<CreateQuizPage />} />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardRouter />
          </ProtectedRoute>
        }
      />

      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <ProfileRouter />
          </ProtectedRoute>
        }
      />

      <Route
        path="/quiz/:id"
        element={
          <ProtectedRoute allowedRole="STUDENT">
            <NonLiveQuizPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/students/:id"
        element={
          <ProtectedRoute>
            <StudentProfile />
          </ProtectedRoute>
        }
      />

      <Route
        element={
          <GameSocketProvider>
            <Outlet />
          </GameSocketProvider>
        }
      >
        <Route path="/join" element={<JoinPage />} />
        <Route path="/lobby" element={<PlayerLobby />} />
        <Route path="/game/:pin" element={<PlayerGamePage />} />
        <Route path="/host/lobby/:pin" element={<HostLobby />} />
        <Route path="/host/game/:pin" element={<GameControl />} />
        <Route
          path="/games/:pin/leaderboard"
          element={<GameLeaderboardPage />}
        />
      </Route>

      <Route path="/game/results/:pin" element={<PlayerEndPage />} />
      <Route path="/host/results/:pin" element={<HostEndPage />} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
