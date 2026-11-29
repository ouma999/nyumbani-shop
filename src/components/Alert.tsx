export function Alert({ error, ok }: { error?: string; ok?: string }) {
  if (error) return <div className="alert alert-error" role="alert">{error}</div>;
  if (ok) return <div className="alert alert-ok" role="status">{ok}</div>;
  return null;
}
