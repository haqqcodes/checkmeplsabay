import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import LeaderboardTable from "../components/LeaderboardTable";
import LeaderboardPageLayout from "../components/leaderboard/LeaderboardPageLayout";
import LeaderboardPagination from "../components/leaderboard/LeaderboardPagination";

import httpClient, {
  clearStoredTokens,
  getStoredToken,
} from "../api/httpClient";

function GameLeaderboardPage() {
  const { pin } = useParams();
  const navigate = useNavigate();

  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);

  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(count / pageSize));

  useEffect(() => {
    const fetchLeaderboard = async () => {
      const token = getStoredToken();

      if (!token) {
        navigate("/login");
        return;
      }

      try {
        setLoading(true);
        setError("");

        const response = await httpClient.get(`/games/${pin}/leaderboard/`, {
          params: { page, page_size: pageSize },
        });

        const data = response.data;
        setLeaderboard(Array.isArray(data.results) ? data.results : []);
        setCount(data.count || 0);
      } catch (err) {
        if (err?.response?.status === 401 || err?.response?.status === 403) {
          clearStoredTokens();
          navigate("/login");
          return;
        }

        setError(
          err?.response?.data?.detail ||
            err?.message ||
            "Failed to load session leaderboard."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, [navigate, pin, page]);

  return (
    <LeaderboardPageLayout
      title="Session Leaderboard"
      subtitle={`Game PIN: ${pin}`}
      onBack={() => navigate(-1)}
      loading={loading}
      error={error}
    >
      <>
        <LeaderboardTable leaderboard={leaderboard} />
        <LeaderboardPagination
          page={page}
          totalPages={totalPages}
          onPrevious={() => setPage((currentPage) => Math.max(1, currentPage - 1))}
          onNext={() => setPage((currentPage) => Math.min(totalPages, currentPage + 1))}
        />
      </>
    </LeaderboardPageLayout>
  );
}

export default GameLeaderboardPage;