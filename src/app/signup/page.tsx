import Link from "next/link";
import { signup } from "@/lib/auth-actions";
import { Alert } from "@/components/Alert";

export const metadata = { title: "Create account" };

export default async function Signup({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="wrap">
      <div className="auth">
        <h1>Create your account</h1>
        <p className="muted" style={{ marginTop: 0 }}>Save addresses and see all your orders.</p>
        <form action={signup} className="form">
          <Alert error={error} />
          <div className="row">
            <div className="field"><label htmlFor="firstName">First name</label><input id="firstName" name="firstName" autoComplete="given-name" required /></div>
            <div className="field"><label htmlFor="lastName">Last name</label><input id="lastName" name="lastName" autoComplete="family-name" required /></div>
          </div>
          <div className="field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="email" required /></div>
          <div className="field"><label htmlFor="phone">Phone (optional)</label><input id="phone" name="phone" type="tel" autoComplete="tel" /></div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
            <span className="muted" style={{ fontSize: 13 }}>At least 8 characters, including a number.</span>
          </div>
          <label className="check"><input type="checkbox" name="marketing" /> Email me when new stock lands from Kenya</label>
          <button className="btn btn-block">Create account</button>
          <p style={{ margin: 0 }}>Already have an account? <Link href="/login" style={{ fontWeight: 600 }}>Sign in</Link></p>
        </form>
      </div>
    </main>
  );
}
