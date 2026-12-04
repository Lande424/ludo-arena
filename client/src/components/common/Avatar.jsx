export default function Avatar({ emoji, size = 'md', ringColor }) {
  return (
    <span className={`avatar avatar--${size}`} style={ringColor ? { '--ring': ringColor } : undefined} aria-hidden="true">
      {emoji}
    </span>
  );
}
