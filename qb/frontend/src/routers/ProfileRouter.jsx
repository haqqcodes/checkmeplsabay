import { useEffect, useState } from "react";
import { fetchCurrentUser } from "../api/auth";
import { getStoredToken } from "../api/httpClient";

import TeacherProfilePage from "../pages/TeacherProfilePage"
import StudentProfile from "../pages/StudentProfile"

export default function ProfileRouter() {
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [id, setId] = useState(null);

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
        setId(me.id)
      } catch {
        setRole(null);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  if (loading) return null;

  if (role === "TEACHER") return <TeacherProfilePage myProfileId = {id}/>;
  if (role === "STUDENT") return <StudentProfile myProfileId = {id}/>;

  return <div>Unknown role</div>;
}
