import { useState } from "react";

const API = "http://localhost:5000";

export default function Login({ onLogin }) {
  const [mode, setMode] = useState("login"); // "login" | "signup"
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    setError("");
    if (!form.email || !form.password) return setError("Please fill in all fields.");
    if (mode === "signup" && !form.name) return setError("Please enter your name.");

    setLoading(true);
    try {
      const res = await fetch(`${API}/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Something went wrong.");
      onLogin({ token: data.token, name: data.name, email: data.email });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #0d0b1e 0%, #0f1029 50%, #0a1628 100%)",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: "'DM Sans', sans-serif",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@700;800&family=DM+Sans:wght@400;500;600&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        input::placeholder { color: rgba(255,255,255,0.2); }
        input:focus { outline: none; border-color: #6366f1 !important; box-shadow: 0 0 0 3px rgba(99,102,241,0.15); }
        @keyframes fadeUp { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
      `}</style>

      {/* Glow blobs */}
      <div style={{ position:"fixed", top:"10%", left:"15%", width:300, height:300, borderRadius:"50%", background:"rgba(99,102,241,0.08)", filter:"blur(80px)", pointerEvents:"none" }} />
      <div style={{ position:"fixed", bottom:"10%", right:"15%", width:250, height:250, borderRadius:"50%", background:"rgba(45,212,191,0.07)", filter:"blur(80px)", pointerEvents:"none" }} />

      <div style={{
        width: 420, animation: "fadeUp 0.5s ease",
        background: "rgba(255,255,255,0.03)",
        border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: 24, padding: "40px 36px",
        backdropFilter: "blur(20px)",
      }}>
        {/* Logo */}
        <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:32 }}>
          <div style={{
            width:44, height:44, borderRadius:12,
            background:"linear-gradient(135deg,#6366f1,#2dd4bf)",
            display:"flex", alignItems:"center", justifyContent:"center",
            fontSize:22, fontWeight:800, color:"#fff",
            fontFamily:"'Sora',sans-serif",
            boxShadow:"0 4px 20px rgba(99,102,241,0.4)"
          }}>S</div>
          <div>
            <div style={{ fontFamily:"'Sora',sans-serif", fontWeight:800, fontSize:18, color:"#fff" }}>StudentSaver</div>
            <div style={{ fontSize:11, color:"rgba(255,255,255,0.3)", letterSpacing:"0.05em" }}>BUDGET PRO</div>
          </div>
        </div>

        {/* Title */}
        <div style={{ marginBottom:28 }}>
          <h1 style={{ fontFamily:"'Sora',sans-serif", fontSize:22, fontWeight:800, color:"#fff", marginBottom:6 }}>
            {mode === "login" ? "Welcome back 👋" : "Create account 🚀"}
          </h1>
          <p style={{ color:"rgba(255,255,255,0.35)", fontSize:13 }}>
            {mode === "login" ? "Log in to your dashboard" : "Start tracking your finances"}
          </p>
        </div>

        {/* Fields */}
        <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
          {mode === "signup" && (
            <div>
              <label style={{ fontSize:11, color:"rgba(255,255,255,0.45)", fontWeight:600, letterSpacing:"0.08em", textTransform:"uppercase", display:"block", marginBottom:6 }}>Full Name</label>
              <input
                type="text" placeholder="Elmon Dev"
                value={form.name} onChange={e => update("name", e.target.value)}
                style={inputStyle}
              />
            </div>
          )}
          <div>
            <label style={{ fontSize:11, color:"rgba(255,255,255,0.45)", fontWeight:600, letterSpacing:"0.08em", textTransform:"uppercase", display:"block", marginBottom:6 }}>Email</label>
            <input
              type="email" placeholder="you@email.com"
              value={form.email} onChange={e => update("email", e.target.value)}
              style={inputStyle}
            />
          </div>
          <div>
            <label style={{ fontSize:11, color:"rgba(255,255,255,0.45)", fontWeight:600, letterSpacing:"0.08em", textTransform:"uppercase", display:"block", marginBottom:6 }}>Password</label>
            <input
              type="password" placeholder="••••••••"
              value={form.password} onChange={e => update("password", e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleSubmit()}
              style={inputStyle}
            />
          </div>

          {error && (
            <div style={{ background:"rgba(248,113,113,0.1)", border:"1px solid rgba(248,113,113,0.3)", borderRadius:10, padding:"10px 14px", color:"#f87171", fontSize:12 }}>
              {error}
            </div>
          )}

          <button onClick={handleSubmit} disabled={loading} style={{
            width:"100%", padding:"13px", borderRadius:12,
            background: loading ? "rgba(99,102,241,0.5)" : "linear-gradient(135deg,#6366f1,#4f46e5)",
            color:"#fff", fontSize:14, fontWeight:700,
            border:"none", cursor: loading ? "not-allowed" : "pointer",
            boxShadow:"0 4px 20px rgba(99,102,241,0.35)",
            transition:"all 0.2s", marginTop:4,
            fontFamily:"'DM Sans',sans-serif",
          }}>
            {loading ? "Please wait..." : mode === "login" ? "Log In" : "Create Account"}
          </button>
        </div>

        {/* Toggle */}
        <div style={{ textAlign:"center", marginTop:22, fontSize:13, color:"rgba(255,255,255,0.35)" }}>
          {mode === "login" ? "Don't have an account? " : "Already have an account? "}
          <span
            onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError(""); }}
            style={{ color:"#818cf8", fontWeight:600, cursor:"pointer" }}
          >
            {mode === "login" ? "Sign up" : "Log in"}
          </span>
        </div>
      </div>
    </div>
  );
}

const inputStyle = {
  width:"100%", padding:"11px 14px",
  background:"rgba(255,255,255,0.05)",
  border:"1px solid rgba(255,255,255,0.1)",
  borderRadius:10, color:"#fff", fontSize:13,
  fontFamily:"'DM Sans',sans-serif",
  transition:"border-color 0.2s, box-shadow 0.2s",
};