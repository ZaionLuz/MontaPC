export function BuilderSkeleton() {
  return (
    <div
      className="mx-auto grid w-full max-w-7xl gap-8 px-4 pt-6 lg:grid-cols-[minmax(0,1fr)_380px]"
      aria-busy="true"
    >
      <div className="flex flex-col gap-2">
        <div className="bg-surface-2 mb-5 h-9 w-56 rounded" />
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="border-line bg-surface h-16 rounded-[var(--radius)] border" />
        ))}
      </div>
      <div className="border-line bg-surface hidden h-96 rounded-[var(--radius)] border lg:block" />
    </div>
  );
}
