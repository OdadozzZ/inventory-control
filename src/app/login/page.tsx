
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import { Warehouse, Lock, User } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (username.trim() !== "admin") {
      setError("Username atau password salah.");
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: "admin@inventory.local",
      password,
    });

    setLoading(false);

    if (error) {
      setError("Username atau password salah.");
      return;
    }

    router.replace("/");
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
      <form
        onSubmit={handleLogin}
        className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8"
      >
        <div className="flex flex-col items-center mb-8">
          <div className="bg-blue-600 text-white p-4 rounded-2xl mb-4">
            <Warehouse size={36} />
          </div>
          <h1 className="text-2xl font-bold text-slate-800">
            Inventory Control
          </h1>
          <p className="text-slate-500 text-sm mt-2">
            Username: admin | Password: admin123
          </p>
        </div>

        <div className="mb-5">
          <label className="block text-sm font-medium mb-2 text-slate-700">
            Username
          </label>
          <div className="flex items-center border rounded-lg px-3">
            <User size={18} className="text-slate-400" />
            <input
              className="w-full p-3 outline-none text-slate-800"
              placeholder="Masukkan username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="mb-5">
          <label className="block text-sm font-medium mb-2 text-slate-700">
            Password
          </label>
          <div className="flex items-center border rounded-lg px-3">
            <Lock size={18} className="text-slate-400" />
            <input
              type="password"
              className="w-full p-3 outline-none text-slate-800"
              placeholder="Masukkan password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
        </div>

        {error && (
          <p className="text-red-600 text-sm mb-4">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg disabled:opacity-50"
        >
          {loading ? "Memproses..." : "Login"}
        </button>

        <p className="text-center text-xs text-slate-400 mt-6">
          Inventory Control © 2026
        </p>
      </form>
    </main>
  );
}
