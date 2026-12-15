export function FieldRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="ed-tight-stack">
      <span className="ed-input-caption">{label}</span>
      {children}
    </div>
  )
}
