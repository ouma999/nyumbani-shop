import Link from "next/link";
import { requestReset } from "@/lib/auth-actions";
import { Alert } from "@/components/Alert";

export const metadata = { title: "Reset password" };

export default async function Reset({ searchParams }: { searchParams: Promise<{ sent?: string }> }) {
  const { sent } = await searchParams;
  return (
    <main className="wrap">
      <div className="auth">
        <h1>Reset your password</h1>
        <p className="muted" style={{ marginTop: 0 }}>Enter your email and we&apos;ll send you a link to set a new password.</p>
        <form action={requestReset} className="form">
          <Alert ok={sent ? "If an account exists for that email, a reset link is on its way. Check your inbox and spam folder." : undefined} />
          <div className="field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="email" required /></div>
          <button className="btn btn-block">Send reset link</button>
          <p style={{ margin: 0 }}><Link href="/login">← Back to sign in</Link></p>
        </form>
      </div>
    </main>
  );
}
