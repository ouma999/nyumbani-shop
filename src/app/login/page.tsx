import Link from "next/link";
import { login } from "@/lib/auth-actions";
import { Alert } from "@/components/Alert";

export const metadata = { title: "Sign in" };

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const { error, next = "/account" } = await searchParams;
  return (
    <main className="wrap">
      <div className="auth">
        <h1>Sign in</h1>
        <p className="muted" style={{ marginTop: 0 }}>Karibu tena. Welcome back.</p>
        <form action={login} className="form">
          <Alert error={error} />
          <input type="hidden" name="next" value={next} />
          <div className="field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="email" required /></div>
          <div className="field">
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <label htmlFor="password">Password</label><Link href="/reset" style={{ fontSize: 14 }}>Forgot password?</Link>
            </div>
            <input id="password" name="password" type="password" autoComplete="current-password" required />
          </div>
          <button className="btn btn-block">Sign in</button>
          <div className="divider">or</div>
          <Link href="/cart" className="btn btn-outline btn-block">Check out as a guest</Link>
          <p style={{ margin: 0 }}>New here? <Link href="/signup" style={{ fontWeight: 600 }}>Create an account</Link></p>
        </form>
      </div>
    </main>
  );
}
