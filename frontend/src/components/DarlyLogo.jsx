export function DarlyLogo({ iconOnly = false, className = "" }) {
  return (
    <div
      className={`inline-flex items-center gap-2.5 select-none ${className}`}
    >
      <svg
        width="32"
        height="32"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Geometric D Monogram */}
        <path
          d="M4 4H18C26.8366 4 34 11.1634 34 20C34 28.8366 26.8366 36 18 36H4V4Z"
          fill="#171717"
        />
        {/* Riad Arch Doorway Cutout */}
        <path
          d="M13 36V22C13 18.2 15.3 15.5 18 14.5C20.7 15.5 23 18.2 23 22V36H13Z"
          fill="#FFFFFF"
        />
        {/* Terracotta Key / Sun Accent */}
        <circle cx="18" cy="23.5" r="2.2" fill="#C85A32" />
      </svg>

      {!iconOnly && (
        <span className="text-xl font-bold tracking-tight text-neutral-900">
          Darly
        </span>
      )}
    </div>
  );
}

export default DarlyLogo;
