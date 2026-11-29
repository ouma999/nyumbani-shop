import Link from "next/link";
import { resetPassword } from "@/lib/auth-actions";
import { Alert } from "@/components/Alert";

export const metadata = { title: "Set a new password" };

export default async function NewPassword({ params, searchParams }: {
  params: Promise<{ token: string }>; searchParams: Promise<{ error?: string }>;
}) {
  const { token } = await params;
  const { error } = await searchParams;
  return (
    <main className="wrap">
      <div className="auth">
        <h1>Set a new password</h1>
        <form action={resetPassword} className="form">
          <Alert error={error} />
          <input type="hidden" name="token" value={token} />
          <div className="field">
            <label htmlFor="password">New password</label>
            <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
            <span className="muted" style={{ fontSize: 13 }}>At least 8 characters, including a number.</span>
          </div>
          <button className="btn btn-block">Save password</button>
          <p style={{ margin: 0 }}><Link href="/reset">Need a new link?</Link></p>
        </form>
      </div>
    </main>
  );
}
