import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { fetchCurrentUser } from "../../api/auth";
import { clearStoredTokens, getStoredToken } from "../../api/httpClient";
import { navActions } from "./navActions";
import NavDesktop from "./NavDesktop";
import NavMobile from "./NavMobile";
import "./Navbar.css";

function Navbar() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);

  useEffect(() => {
    async function loadUser() {
      const token = getStoredToken();
      if (!token) return setUser(null);
      try {
        const data = await fetchCurrentUser();
        setUser(data);
      } catch {
        setUser(null);
      }
    }
    loadUser();
  }, []);

  const actions = navActions(user);

  const handleNav = (path) => navigate(path);

  const handleLogout = () => {
    clearStoredTokens();
    setUser(null);
    navigate("/login");
  };

  return (
    <nav className="navbar">
      <h2>
        <Link to="/">eduPoll</Link>
      </h2>
      {user && (
        <>
          <NavDesktop
            actions={actions}
            onNav={handleNav}
            onLogout={handleLogout}
          />
          <NavMobile
            actions={actions}
            onNav={handleNav}
            onLogout={handleLogout}
          />
        </>
      )}
    </nav>
  );
}

export default Navbar;
