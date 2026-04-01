import { useState, useRef, useEffect } from "react";

export default function NavMobile({ actions, onNav, onLogout }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleNav = (path) => {
    setOpen(false);
    onNav(path);
  };
  const handleLogout = () => {
    setOpen(false);
    onLogout();
  };

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button
        className="navbar__hamburger"
        aria-label="Open menu"
        onClick={() => setOpen((o) => !o)}
      >
        <i className={open ? "fa-solid fa-xmark" : "fa-solid fa-bars"} />
      </button>

      {open && (
        <div className="navbar__drawer">
          {actions.map((a) => (
            <button
              key={a.key}
              className="btn btn--primary"
              data-tooltip={a.tooltip}
              aria-label={a.tooltip}
              onClick={() => handleNav(a.path)}
            >
              <i className={a.iconClass} />
            </button>
          ))}
          <button
            className="btn btn--logout"
            data-tooltip="Logout"
            aria-label="Logout"
            onClick={handleLogout}
          >
            <i className="fa-solid fa-arrow-right-from-bracket" />
          </button>
        </div>
      )}
    </div>
  );
}
