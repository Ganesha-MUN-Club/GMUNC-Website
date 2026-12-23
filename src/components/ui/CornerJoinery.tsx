export function CornerJoinery() {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 z-10 h-3.5 w-3.5 border-t-2 border-l-2 border-navy"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 z-10 h-3.5 w-3.5 border-t-2 border-r-2 border-navy"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 z-10 h-3.5 w-3.5 border-b-2 border-l-2 border-navy"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-0 z-10 h-3.5 w-3.5 border-r-2 border-b-2 border-navy"
      />
    </>
  );
}
