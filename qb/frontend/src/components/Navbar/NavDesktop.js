import NavActionButton from "./NavActionButton";

export default function NavDesktop({ actions, onNav, onLogout }) {
  return (
    <div className="navbar__actions">
      {actions.map(({ key, path, ...rest }) => (
        <NavActionButton key={key} {...rest} onClick={() => onNav(path)} />
      ))}
      <NavActionButton
        tooltip="Logout"
        iconClass="fa-solid fa-arrow-right-from-bracket"
        className="btn btn--logout tooltip"
        onClick={onLogout}
      />
    </div>
  );
}
