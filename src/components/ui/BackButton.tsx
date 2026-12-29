export function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label="Back"
      onClick={onClick}
      className="btn-quiet -ml-1 grid size-11 shrink-0 place-items-center rounded-full"
    >
      <svg
        viewBox="0 0 12 20"
        width="11"
        height="18"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M9.5 2.5 2.5 10l7 7.5" />
      </svg>
    </button>
  );
}
