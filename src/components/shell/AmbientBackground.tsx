export function AmbientBackground() {
  return (
    <div className="ambient-root" aria-hidden="true">
      <div className="ambient-blob ambient-blob-a" />
      <div className="ambient-blob ambient-blob-b" />
      <div className="ambient-blob ambient-blob-c" />
      <div className="ambient-blob ambient-blob-d" />
      <svg
        className="ambient-mascot"
        viewBox="0 0 200 240"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <ellipse cx="100" cy="128" rx="72" ry="78" fill="#f4f4f6" />
        <ellipse cx="100" cy="62" rx="48" ry="42" fill="#f4f4f6" />
        <ellipse cx="78" cy="58" rx="6" ry="8" fill="#2f2f34" />
        <ellipse cx="122" cy="58" rx="6" ry="8" fill="#2f2f34" />
      </svg>
    </div>
  );
}
