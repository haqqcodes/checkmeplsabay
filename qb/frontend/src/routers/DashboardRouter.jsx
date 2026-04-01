import { useEffect, useState } from "react";
import { fetchCurrentUser } from "../api/auth";
import { getStoredToken } from "../api/httpClient";

import TeacherDashboardPage from "../pages/TeacherDashboardPage"
import StudentDashboardPage from "../pages/StudentDashboardPage"

export default function DashboardRouter() {
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const token = getStoredToken();
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const me = await fetchCurrentUser();
        setRole(me.role);
      } catch {
        setRole(null);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  if (loading) return null;

  if (role === "TEACHER") return <TeacherDashboardPage />;
  if (role === "STUDENT") return <StudentDashboardPage />;

  return <div>Unknown role</div>;
}
