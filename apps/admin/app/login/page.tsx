"use client";
import { signInWithEmailAndPassword } from "firebase/auth";
import { Droplets, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { auth } from "@/lib/firebase-client";

export default function LoginPage() {
  const router = useRouter();
  const { user, isAdmin, loading, logout } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user && isAdmin) router.replace("/overview");
  }, [loading, user, isAdmin, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch {
      setError("Invalid email or password");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-br from-cyan-700 via-cyan-800 to-slate-900 p-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-2xl dark:bg-slate-900">
        <div className="mb-6 flex items-center gap-2">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-700 text-white">
            <Droplets size={22} />
          </div>
          <div>
            <p className="font-semibold">Califnco Admin</p>
            <p className="text-xs text-slate-500">Orders · Dealers · Service desk</p>
          </div>
        </div>

        {user && !isAdmin && !loading && (
          <div className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">
            {user.email} is not an admin.{" "}
            <button type="button" onClick={logout} className="underline">
              Sign out
            </button>
          </div>
        )}

        <label className="mb-1 block text-sm font-medium">Email</label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mb-4 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100 dark:border-slate-700 dark:bg-slate-800"
        />
        <label className="mb-1 block text-sm font-medium">Password</label>
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mb-4 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100 dark:border-slate-700 dark:bg-slate-800"
        />
        {error && <p className="mb-3 text-sm text-rose-600">{error}</p>}
        <button
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-700 py-2.5 font-medium text-white hover:bg-cyan-800 disabled:opacity-60"
        >
          {busy && <Loader2 className="animate-spin" size={16} />} Sign in
        </button>
      </form>
    </main>
  );
}
