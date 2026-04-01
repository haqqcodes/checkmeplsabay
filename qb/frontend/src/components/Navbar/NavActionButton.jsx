export default function NavActionButton({
  tooltip,
  onClick,
  iconClass,
  className = "btn btn--primary tooltip",
}) {
  return (
    <button
      className={className}
      type="button"
      data-tooltip={tooltip}
      onClick={onClick}
      aria-label={tooltip}
    >
      <i className={iconClass}></i>
    </button>
  );
}
