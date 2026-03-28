import { useState, useEffect, useRef } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, PieChart, Pie, Cell,
} from "recharts";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

const API = "http://localhost:5000";
const CATEGORIES = ["Food", "Housing", "Transport", "Entertainment", "Education", "Health", "Savings", "Other"];
const CATEGORY_ICONS = { Food:"🍔", Housing:"🏠", Transport:"🚌", Entertainment:"🎮", Education:"📚", Health:"💊", Savings:"🏦", Other:"💳" };
const CAT_COLORS = ["#2dd4bf","#818cf8","#34d399","#f472b6","#fbbf24","#f87171","#60a5fa","#a78bfa"];
const DEFAULT_LIMITS = { Food:1000, Housing:2000, Transport:500, Entertainment:400, Education:800, Health:300, Savings:0, Other:500 };

const defaultTransactions = [
  { id:1, name:"Monthly Allowance", amount:3600, type:"income", category:"Other", date:"2026-03-01", avatar:"💰" },
  { id:2, name:"Groceries", amount:-850, type:"expense", category:"Food", date:"2026-03-05", avatar:"🍔" },
  { id:3, name:"Rent", amount:-1200, type:"expense", category:"Housing", date:"2026-03-06", avatar:"🏠" },
  { id:4, name:"Part-time Job", amount:1500, type:"income", category:"Other", date:"2026-03-10", avatar:"💼" },
  { id:5, name:"Textbooks", amount:-320, type:"expense", category:"Education", date:"2026-03-12", avatar:"📚" },
];

const fmt = (n) => `R${Math.abs(n).toLocaleString()}`;

// ── Themes ────────────────────────────────────────────────────────────────────
const themes = {
  dark: {
    bg:"linear-gradient(135deg,#0d0b1e 0%,#0f1029 50%,#0a1628 100%)",
    sidebar:"rgba(255,255,255,0.02)", sidebarBorder:"rgba(255,255,255,0.05)",
    card:"linear-gradient(135deg,rgba(255,255,255,0.04),rgba(255,255,255,0.01))",
    cardBorder:"rgba(255,255,255,0.07)",
    text:"#e2e8f0", textMuted:"rgba(255,255,255,0.35)", textFaint:"rgba(255,255,255,0.2)",
    label:"rgba(255,255,255,0.45)", input:"rgba(255,255,255,0.05)", inputBorder:"rgba(255,255,255,0.1)",
    navActive:"linear-gradient(135deg,rgba(99,102,241,0.2),rgba(45,212,191,0.1))",
    navActiveBorder:"#6366f1", navText:"rgba(255,255,255,0.45)", toggleBg:"rgba(255,255,255,0.06)",
    tooltipBg:"#1e1b4b", modalBg:"linear-gradient(135deg,#13112a,#0f1029)",
    gridStroke:"rgba(255,255,255,0.05)", tickFill:"rgba(255,255,255,0.35)", tickFillY:"rgba(255,255,255,0.3)",
    progressTrack:"rgba(255,255,255,0.08)",
  },
  light: {
    bg:"linear-gradient(135deg,#f0f4ff 0%,#e8eeff 50%,#f0f7ff 100%)",
    sidebar:"rgba(255,255,255,0.85)", sidebarBorder:"rgba(99,102,241,0.1)",
    card:"linear-gradient(135deg,rgba(255,255,255,0.95),rgba(255,255,255,0.75))",
    cardBorder:"rgba(99,102,241,0.12)",
    text:"#1e1b4b", textMuted:"rgba(30,27,75,0.5)", textFaint:"rgba(30,27,75,0.3)",
    label:"rgba(30,27,75,0.55)", input:"rgba(99,102,241,0.05)", inputBorder:"rgba(99,102,241,0.15)",
    navActive:"linear-gradient(135deg,rgba(99,102,241,0.1),rgba(45,212,191,0.06))",
    navActiveBorder:"#6366f1", navText:"rgba(30,27,75,0.45)", toggleBg:"rgba(99,102,241,0.06)",
    tooltipBg:"#fff", modalBg:"linear-gradient(135deg,#f8f9ff,#f0f4ff)",
    gridStroke:"rgba(99,102,241,0.07)", tickFill:"rgba(30,27,75,0.4)", tickFillY:"rgba(30,27,75,0.35)",
    progressTrack:"rgba(30,27,75,0.08)",
  }
};

// ── Stat Card ─────────────────────────────────────────────────────────────────
const StatCard = ({ label, value, sub, accent, icon, t }) => (
  <div style={{ background:t.card, border:`1px solid ${t.cardBorder}`, borderRadius:16, padding:"20px 22px", position:"relative", overflow:"hidden" }}>
    <div style={{ position:"absolute", top:-20, right:-20, width:80, height:80, borderRadius:"50%", background:accent, opacity:0.12, filter:"blur(20px)" }} />
    <div style={{ fontSize:22, marginBottom:6 }}>{icon}</div>
    <div style={{ color:t.label, fontSize:11, fontWeight:600, letterSpacing:"0.1em", textTransform:"uppercase", marginBottom:4 }}>{label}</div>
    <div style={{ color:t.text, fontSize:24, fontWeight:800, fontFamily:"'Sora',sans-serif", letterSpacing:"-0.5px" }}>{value}</div>
    <div style={{ color:accent, fontSize:11, marginTop:4, fontWeight:600 }}>{sub}</div>
  </div>
);

// ── Tooltip ───────────────────────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label, bg }) => {
  if (active && payload?.length) return (
    <div style={{ background:bg, border:"1px solid rgba(99,102,241,0.3)", borderRadius:10, padding:"10px 14px", fontSize:12, boxShadow:"0 4px 20px rgba(0,0,0,0.15)" }}>
      <div style={{ color:"#a5b4fc", marginBottom:4, fontWeight:700 }}>{label}</div>
      {payload.map((p,i) => <div key={i} style={{ color:p.color, fontWeight:600 }}>{p.name}: R{p.value?.toLocaleString()}</div>)}
    </div>
  );
  return null;
};

// ── Budget Limits Modal ───────────────────────────────────────────────────────
function BudgetModal({ limits, onSave, onClose, t }) {
  const [local, setLocal] = useState({ ...limits });
  const iStyle = { flex:1, padding:"8px 10px", background:t.input, border:`1px solid ${t.inputBorder}`, borderRadius:8, color:t.text, fontSize:13, fontFamily:"'DM Sans',sans-serif", outline:"none" };
  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.6)", backdropFilter:"blur(6px)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1000 }} onClick={onClose}>
      <div style={{ background:t.modalBg, border:`1px solid ${t.cardBorder}`, borderRadius:20, padding:"32px 28px", width:460, maxHeight:"85vh", overflowY:"auto", animation:"fadeUp 0.3s ease" }} onClick={e=>e.stopPropagation()}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:24 }}>
          <div>
            <div style={{ fontFamily:"'Sora',sans-serif", fontWeight:800, fontSize:18, color:t.text }}>🎯 Budget Limits</div>
            <div style={{ color:t.textMuted, fontSize:12, marginTop:2 }}>Set monthly spending limits per category</div>
          </div>
          <button onClick={onClose} style={{ background:t.input, border:"none", color:t.textMuted, width:32, height:32, borderRadius:8, cursor:"pointer", fontSize:16 }}>✕</button>
        </div>
        <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
          {CATEGORIES.filter(c=>c!=="Savings").map(cat => (
            <div key={cat} style={{ display:"flex", alignItems:"center", gap:12 }}>
              <div style={{ width:36, height:36, borderRadius:10, background:"rgba(99,102,241,0.1)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, flexShrink:0 }}>{CATEGORY_ICONS[cat]}</div>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:12, fontWeight:600, color:t.text, marginBottom:5 }}>{cat}</div>
                <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                  <span style={{ color:t.textMuted, fontSize:13, fontWeight:600 }}>R</span>
                  <input type="number" min="0" value={local[cat]||0} onChange={e=>setLocal(l=>({...l,[cat]:Number(e.target.value)}))} style={iStyle} />
                </div>
              </div>
            </div>
          ))}
        </div>
        <div style={{ display:"flex", gap:10, marginTop:24 }}>
          <button onClick={onClose} style={{ flex:1, padding:"12px", borderRadius:10, background:t.input, border:`1px solid ${t.inputBorder}`, color:t.textMuted, fontSize:13, fontWeight:600, cursor:"pointer", fontFamily:"'DM Sans',sans-serif" }}>Cancel</button>
          <button onClick={()=>{onSave(local);onClose();}} style={{ flex:2, padding:"12px", borderRadius:10, background:"linear-gradient(135deg,#6366f1,#4f46e5)", border:"none", color:"#fff", fontSize:13, fontWeight:700, cursor:"pointer", boxShadow:"0 4px 16px rgba(99,102,241,0.35)", fontFamily:"'DM Sans',sans-serif" }}>Save Limits</button>
        </div>
      </div>
    </div>
  );
}

// ── Add Transaction Modal ─────────────────────────────────────────────────────
function TransactionModal({ onClose, onAdd, t }) {
  const [form, setForm] = useState({ name:"", amount:"", type:"expense", category:"Food", date:new Date().toISOString().slice(0,10) });
  const [error, setError] = useState("");
  const update = (k,v) => setForm(f=>({...f,[k]:v}));
  const iStyle = { width:"100%", padding:"11px 14px", background:t.input, border:`1px solid ${t.inputBorder}`, borderRadius:10, color:t.text, fontSize:13, fontFamily:"'DM Sans',sans-serif", outline:"none" };
  const lStyle = { fontSize:11, color:t.label, fontWeight:600, letterSpacing:"0.08em", textTransform:"uppercase", display:"block", marginBottom:6 };

  const handleSubmit = () => {
    if (!form.name || !form.amount) return setError("Please fill in all fields.");
    if (isNaN(Number(form.amount)) || Number(form.amount) <= 0) return setError("Enter a valid amount.");
    onAdd({ id:Date.now(), name:form.name, amount: form.type==="expense" ? -Math.abs(Number(form.amount)) : Math.abs(Number(form.amount)), type:form.type, category:form.category, date:form.date, avatar:CATEGORY_ICONS[form.category]||"💳" });
    onClose();
  };

  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.65)", backdropFilter:"blur(6px)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1000 }} onClick={onClose}>
      <div style={{ background:t.modalBg, border:`1px solid ${t.cardBorder}`, borderRadius:20, padding:"32px 28px", width:420, animation:"fadeUp 0.3s ease" }} onClick={e=>e.stopPropagation()}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:24 }}>
          <div>
            <div style={{ fontFamily:"'Sora',sans-serif", fontWeight:800, fontSize:18, color:t.text }}>Add Transaction</div>
            <div style={{ color:t.textMuted, fontSize:12, marginTop:2 }}>Record a new income or expense</div>
          </div>
          <button onClick={onClose} style={{ background:t.input, border:"none", color:t.textMuted, width:32, height:32, borderRadius:8, cursor:"pointer", fontSize:16 }}>✕</button>
        </div>
        <div style={{ display:"flex", background:t.input, borderRadius:10, padding:4, marginBottom:20 }}>
          {["expense","income"].map(type=>(
            <button key={type} onClick={()=>update("type",type)} style={{ flex:1, padding:"9px", borderRadius:8, border:"none", cursor:"pointer", background:form.type===type?(type==="income"?"linear-gradient(135deg,#059669,#10b981)":"linear-gradient(135deg,#dc2626,#ef4444)"):"transparent", color:form.type===type?"#fff":t.textMuted, fontSize:13, fontWeight:700, transition:"all 0.2s", fontFamily:"'DM Sans',sans-serif" }}>
              {type==="income"?"💚 Income":"🔴 Expense"}
            </button>
          ))}
        </div>
        <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
          <div><label style={lStyle}>Description</label><input style={iStyle} placeholder="e.g. Monthly Allowance" value={form.name} onChange={e=>update("name",e.target.value)} /></div>
          <div><label style={lStyle}>Amount (R)</label><input style={iStyle} type="number" placeholder="e.g. 1500" value={form.amount} onChange={e=>update("amount",e.target.value)} /></div>
          <div>
            <label style={lStyle}>Category</label>
            <select value={form.category} onChange={e=>update("category",e.target.value)} style={{ ...iStyle, cursor:"pointer" }}>
              {CATEGORIES.map(c=><option key={c} value={c} style={{ background:"#13112a" }}>{CATEGORY_ICONS[c]} {c}</option>)}
            </select>
          </div>
          <div><label style={lStyle}>Date</label><input style={iStyle} type="date" value={form.date} onChange={e=>update("date",e.target.value)} /></div>
          {error && <div style={{ background:"rgba(248,113,113,0.1)", border:"1px solid rgba(248,113,113,0.25)", borderRadius:8, padding:"9px 12px", color:"#f87171", fontSize:12 }}>{error}</div>}
          <div style={{ display:"flex", gap:10, marginTop:4 }}>
            <button onClick={onClose} style={{ flex:1, padding:"12px", borderRadius:10, background:t.input, border:`1px solid ${t.inputBorder}`, color:t.textMuted, fontSize:13, fontWeight:600, cursor:"pointer", fontFamily:"'DM Sans',sans-serif" }}>Cancel</button>
            <button onClick={handleSubmit} style={{ flex:2, padding:"12px", borderRadius:10, background:"linear-gradient(135deg,#6366f1,#4f46e5)", border:"none", color:"#fff", fontSize:13, fontWeight:700, cursor:"pointer", boxShadow:"0 4px 16px rgba(99,102,241,0.35)", fontFamily:"'DM Sans',sans-serif" }}>Add Transaction</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main Dashboard ────────────────────────────────────────────────────────────
export default function Dashboard({ user, onLogout }) {
  const [activeNav, setActiveNav] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [showBudget, setShowBudget] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [isDark, setIsDark] = useState(() => localStorage.getItem("ss_theme") !== "light");
  const [limits, setLimits] = useState(() => { const s=localStorage.getItem("ss_limits"); return s?JSON.parse(s):DEFAULT_LIMITS; });
  const [transactions, setTransactions] = useState(() => { const s=localStorage.getItem("ss_transactions"); return s?JSON.parse(s):defaultTransactions; });
  const dashRef = useRef(null);
  const t = isDark ? themes.dark : themes.light;

  useEffect(()=>{ localStorage.setItem("ss_transactions",JSON.stringify(transactions)); },[transactions]);
  useEffect(()=>{ localStorage.setItem("ss_limits",JSON.stringify(limits)); },[limits]);
  useEffect(()=>{ localStorage.setItem("ss_theme",isDark?"dark":"light"); },[isDark]);

  const syncBackend = async (txList) => {
    if (!user?.token) return;
    try { await fetch(`${API}/transactions/sync`,{ method:"POST", headers:{"Content-Type":"application/json",Authorization:`Bearer ${user.token}`}, body:JSON.stringify({transactions:txList}) }); } catch(_){}
  };

  const addTransaction = (tx) => { const u=[tx,...transactions]; setTransactions(u); syncBackend(u); };
  const deleteTransaction = (id) => { const u=transactions.filter(x=>x.id!==id); setTransactions(u); syncBackend(u); };

  // ── PDF Export ──────────────────────────────────────────────────────────────
  const exportPDF = async () => {
    setExporting(true);
    try {
      const canvas = await html2canvas(dashRef.current, { scale:1.5, useCORS:true, backgroundColor: isDark?"#0d0b1e":"#f0f4ff" });
      const pdf = new jsPDF({ orientation:"landscape", unit:"px", format:[canvas.width/1.5, canvas.height/1.5] });
      pdf.addImage(canvas.toDataURL("image/png"),"PNG",0,0,canvas.width/1.5,canvas.height/1.5);
      pdf.save(`StudentSaver_${new Date().toISOString().slice(0,10)}.pdf`);
    } catch(e){ alert("Export failed, try again."); }
    finally { setExporting(false); }
  };

  // ── Derived data ────────────────────────────────────────────────────────────
  const income = transactions.filter(x=>x.amount>0).reduce((s,x)=>s+x.amount,0);
  const expenses = transactions.filter(x=>x.amount<0).reduce((s,x)=>s+Math.abs(x.amount),0);
  const balance = income - expenses;

  const monthlyMap = {};
  transactions.forEach(tx=>{ const m=new Date(tx.date).toLocaleString("default",{month:"short"}); if(!monthlyMap[m])monthlyMap[m]={month:m,income:0,expenses:0}; if(tx.amount>0)monthlyMap[m].income+=tx.amount; else monthlyMap[m].expenses+=Math.abs(tx.amount); });
  const monthlyData = Object.values(monthlyMap).slice(-6);

  const catMap = {};
  transactions.filter(x=>x.amount<0).forEach(x=>{ catMap[x.category]=(catMap[x.category]||0)+Math.abs(x.amount); });
  const budgetData = Object.entries(catMap).map(([name,value],i)=>({ name, value, color:CAT_COLORS[i%CAT_COLORS.length] }));

  const warnings = Object.entries(catMap).filter(([cat,spent])=>{ const lim=limits[cat]; return lim>0&&spent>=lim*0.8; })
    .map(([cat,spent])=>{ const lim=limits[cat]; return { cat, spent, limit:lim, pct:Math.round(spent/lim*100), over:spent>lim }; });

  const navItems = [{ icon:"⊞", label:"Dashboard" },{ icon:"↕", label:"Transactions" },{ icon:"◎", label:"Budget" },{ icon:"◈", label:"Goals" }];

  return (
    <div style={{ minHeight:"100vh", background:t.bg, fontFamily:"'DM Sans',sans-serif", color:t.text, display:"flex", transition:"all 0.3s" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&family=DM+Sans:wght@400;500;600&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        ::-webkit-scrollbar{width:4px;}
        ::-webkit-scrollbar-thumb{background:rgba(99,102,241,0.3);border-radius:4px;}
        input[type="date"]::-webkit-calendar-picker-indicator{filter:invert(0.5);}
        @keyframes fadeUp{from{opacity:0;transform:translateY(12px);}to{opacity:1;transform:translateY(0);}}
        @keyframes fadeIn{from{opacity:0;}to{opacity:1;}}
        @keyframes pulse{0%,100%{opacity:1;}50%{opacity:0.5;}}
        .tx-row:hover .del-hint{opacity:1!important;}
      `}</style>

      {showModal && <TransactionModal onClose={()=>setShowModal(false)} onAdd={addTransaction} t={t} />}
      {showBudget && <BudgetModal limits={limits} onSave={setLimits} onClose={()=>setShowBudget(false)} t={t} />}

      {/* Sidebar */}
      <aside style={{ width:220, minHeight:"100vh", background:t.sidebar, borderRight:`1px solid ${t.sidebarBorder}`, display:"flex", flexDirection:"column", padding:"28px 16px", flexShrink:0, transition:"all 0.3s" }}>
        <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:32, paddingLeft:8 }}>
          <div style={{ width:36, height:36, borderRadius:10, background:"linear-gradient(135deg,#6366f1,#2dd4bf)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, fontWeight:800, color:"#fff", fontFamily:"'Sora',sans-serif", boxShadow:"0 4px 16px rgba(99,102,241,0.4)" }}>S</div>
          <div>
            <div style={{ fontFamily:"'Sora',sans-serif", fontWeight:800, fontSize:15, color:t.text }}>StudentSaver</div>
            <div style={{ fontSize:10, color:t.textMuted, letterSpacing:"0.05em" }}>BUDGET PRO</div>
          </div>
        </div>

        {/* Theme toggle */}
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"10px 14px", borderRadius:12, background:t.toggleBg, border:`1px solid ${t.cardBorder}`, marginBottom:20, cursor:"pointer" }} onClick={()=>setIsDark(d=>!d)}>
          <span style={{ fontSize:12, color:t.textMuted, fontWeight:600 }}>{isDark?"🌙 Dark":"☀️ Light"}</span>
          <div style={{ width:36, height:20, borderRadius:10, background:isDark?"#6366f1":"#d1d5db", position:"relative", transition:"background 0.3s", flexShrink:0 }}>
            <div style={{ position:"absolute", top:3, left:isDark?18:3, width:14, height:14, borderRadius:"50%", background:"#fff", transition:"left 0.25s", boxShadow:"0 1px 4px rgba(0,0,0,0.25)" }} />
          </div>
        </div>

        <nav style={{ flex:1 }}>
          <div style={{ fontSize:10, color:t.textFaint, letterSpacing:"0.1em", fontWeight:700, marginBottom:12, paddingLeft:12 }}>MENU</div>
          {navItems.map((item,i)=>(
            <button key={i} onClick={()=>setActiveNav(i)} style={{ width:"100%", display:"flex", alignItems:"center", gap:12, padding:"11px 14px", borderRadius:12, border:"none", cursor:"pointer", marginBottom:4, background:activeNav===i?t.navActive:"transparent", color:activeNav===i?"#a5b4fc":t.navText, fontWeight:activeNav===i?600:400, fontSize:13, borderLeft:activeNav===i?`2px solid ${t.navActiveBorder}`:"2px solid transparent", transition:"all 0.2s", textAlign:"left", fontFamily:"'DM Sans',sans-serif" }}>
              <span style={{ fontSize:16 }}>{item.icon}</span>{item.label}
            </button>
          ))}
        </nav>

        <button onClick={onLogout} style={{ width:"100%", padding:"10px 14px", borderRadius:12, background:"rgba(248,113,113,0.08)", border:"1px solid rgba(248,113,113,0.15)", color:"#f87171", fontSize:12, fontWeight:600, cursor:"pointer", fontFamily:"'DM Sans',sans-serif", marginBottom:12 }}>
          🚪 Logout
        </button>
        <div style={{ display:"flex", alignItems:"center", gap:10, padding:"12px 14px", borderRadius:12, background:t.input, border:`1px solid ${t.cardBorder}` }}>
          <div style={{ width:34, height:34, borderRadius:"50%", background:"linear-gradient(135deg,#6366f1,#2dd4bf)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:16 }}>🎓</div>
          <div style={{ flex:1, overflow:"hidden" }}>
            <div style={{ fontSize:12, fontWeight:600, color:t.text, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{user?.name||"Student"}</div>
            <div style={{ fontSize:10, color:t.textMuted }}>{user?.email||""}</div>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main ref={dashRef} style={{ flex:1, padding:"28px", overflowY:"auto", animation:"fadeIn 0.4s ease", transition:"all 0.3s" }}>

        {/* Header */}
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:24 }}>
          <div>
            <div style={{ fontFamily:"'Sora',sans-serif", fontSize:22, fontWeight:800, color:t.text }}>Financial Dashboard</div>
            <div style={{ color:t.textMuted, fontSize:12, marginTop:2 }}>{new Date().toLocaleDateString("en-ZA",{month:"long",year:"numeric"})} · Welcome back, {user?.name?.split(" ")[0]||"Student"} 👋</div>
          </div>
          <div style={{ display:"flex", gap:10, alignItems:"center" }}>
            <button onClick={()=>setShowBudget(true)} style={{ padding:"10px 16px", borderRadius:10, background:t.input, border:`1px solid ${t.cardBorder}`, color:t.text, fontSize:13, fontWeight:600, cursor:"pointer", fontFamily:"'DM Sans',sans-serif", transition:"all 0.2s" }}>
              🎯 Limits
            </button>
            <button onClick={exportPDF} disabled={exporting} style={{ padding:"10px 16px", borderRadius:10, background:exporting?"rgba(16,185,129,0.5)":"linear-gradient(135deg,#10b981,#059669)", border:"none", color:"#fff", fontSize:13, fontWeight:700, cursor:exporting?"not-allowed":"pointer", fontFamily:"'DM Sans',sans-serif", boxShadow:"0 4px 16px rgba(16,185,129,0.3)", animation:exporting?"pulse 1s infinite":"none" }}>
              {exporting?"⏳ Exporting...":"📄 Export PDF"}
            </button>
            <button onClick={()=>setShowModal(true)} style={{ padding:"10px 20px", borderRadius:10, background:"linear-gradient(135deg,#6366f1,#4f46e5)", color:"#fff", fontSize:13, fontWeight:700, border:"none", cursor:"pointer", boxShadow:"0 4px 16px rgba(99,102,241,0.35)", fontFamily:"'DM Sans',sans-serif" }}>
              + Add
            </button>
          </div>
        </div>

        {/* Budget Warnings */}
        {warnings.length > 0 && (
          <div style={{ display:"flex", flexDirection:"column", gap:8, marginBottom:20 }}>
            {warnings.map(w=>(
              <div key={w.cat} style={{ display:"flex", alignItems:"center", gap:12, padding:"12px 16px", borderRadius:12, background:w.over?"rgba(248,113,113,0.1)":"rgba(251,191,36,0.1)", border:`1px solid ${w.over?"rgba(248,113,113,0.3)":"rgba(251,191,36,0.3)"}`, animation:"fadeUp 0.3s ease" }}>
                <span style={{ fontSize:18 }}>{w.over?"🚨":"⚠️"}</span>
                <div style={{ flex:1 }}>
                  <span style={{ fontWeight:700, color:w.over?"#f87171":"#fbbf24", fontSize:13 }}>{w.over?`Over budget on ${w.cat}!`:`Approaching ${w.cat} limit`}</span>
                  <span style={{ color:t.textMuted, fontSize:12, marginLeft:8 }}>Spent {fmt(w.spent)} of {fmt(w.limit)} ({w.pct}%)</span>
                </div>
                <div style={{ width:80, height:6, borderRadius:3, background:t.progressTrack, overflow:"hidden" }}>
                  <div style={{ height:"100%", width:`${Math.min(w.pct,100)}%`, borderRadius:3, background:w.over?"#f87171":"#fbbf24", transition:"width 0.5s" }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Stat Cards */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:16, marginBottom:24 }}>
          <StatCard label="Net Balance" value={fmt(balance)} sub={balance>=0?"In the green 🟢":"Over budget 🔴"} accent="#2dd4bf" icon="💰" t={t} />
          <StatCard label="Total Income" value={fmt(income)} sub={`${transactions.filter(x=>x.amount>0).length} entries`} accent="#818cf8" icon="📈" t={t} />
          <StatCard label="Total Expenses" value={fmt(expenses)} sub={`${transactions.filter(x=>x.amount<0).length} entries`} accent="#f472b6" icon="📉" t={t} />
          <StatCard label="Est. Savings" value={fmt(balance*0.15)} sub="15% of net balance" accent="#fbbf24" icon="🎯" t={t} />
        </div>

        {/* Row 2 */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 320px", gap:16, marginBottom:24 }}>
          <div style={{ background:t.card, border:`1px solid ${t.cardBorder}`, borderRadius:16, padding:22 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:20 }}>
              <div>
                <div style={{ fontFamily:"'Sora',sans-serif", fontWeight:700, fontSize:15, color:t.text }}>Income vs Expenses</div>
                <div style={{ color:t.textMuted, fontSize:11, marginTop:2 }}>Monthly breakdown</div>
              </div>
              <div style={{ display:"flex", gap:14 }}>
                {[{color:"#6366f1",label:"Income"},{color:"#2dd4bf",label:"Expenses"}].map(l=>(
                  <div key={l.label} style={{ display:"flex", alignItems:"center", gap:5, fontSize:11, color:t.textMuted }}>
                    <div style={{ width:8, height:8, borderRadius:2, background:l.color }} />{l.label}
                  </div>
                ))}
              </div>
            </div>
            {monthlyData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={monthlyData} barGap={4} barCategoryGap="30%">
                  <CartesianGrid strokeDasharray="3 3" stroke={t.gridStroke} />
                  <XAxis dataKey="month" tick={{ fill:t.tickFill, fontSize:11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill:t.tickFillY, fontSize:10 }} axisLine={false} tickLine={false} tickFormatter={v=>`R${(v/1000).toFixed(0)}k`} />
                  <Tooltip content={<CustomTooltip bg={t.tooltipBg} />} />
                  <Bar dataKey="income" fill="#6366f1" radius={[5,5,0,0]} name="Income" />
                  <Bar dataKey="expenses" fill="#2dd4bf" radius={[5,5,0,0]} name="Expenses" />
                </BarChart>
              </ResponsiveContainer>
            ) : <div style={{ height:200, display:"flex", alignItems:"center", justifyContent:"center", color:t.textFaint, fontSize:13 }}>Add transactions to see chart</div>}
          </div>

          <div style={{ background:t.card, border:`1px solid ${t.cardBorder}`, borderRadius:16, padding:22, overflowY:"auto" }}>
            <div style={{ fontFamily:"'Sora',sans-serif", fontWeight:700, fontSize:15, color:t.text, marginBottom:4 }}>Recent Transactions</div>
            <div style={{ color:t.textMuted, fontSize:11, marginBottom:18 }}>Click a row to delete</div>
            {transactions.slice(0,6).length===0 && <div style={{ color:t.textFaint, fontSize:12, textAlign:"center", marginTop:40 }}>No transactions yet</div>}
            {transactions.slice(0,6).map((tx,i,arr)=>(
              <div key={tx.id} className="tx-row" style={{ display:"flex", alignItems:"center", gap:12, padding:"9px 0", borderBottom:i<arr.length-1?`1px solid ${t.cardBorder}`:"none", cursor:"pointer" }} onClick={()=>deleteTransaction(tx.id)} title="Click to delete">
                <div style={{ width:36, height:36, borderRadius:10, background:"rgba(99,102,241,0.1)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:16, flexShrink:0 }}>{tx.avatar}</div>
                <div style={{ flex:1, overflow:"hidden" }}>
                  <div style={{ fontSize:12, fontWeight:600, color:t.text, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{tx.name}</div>
                  <div style={{ fontSize:10, color:t.textMuted, marginTop:1 }}>{tx.category} · {tx.date}</div>
                </div>
                <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:2 }}>
                  <div style={{ fontSize:12, fontWeight:700, color:tx.amount>0?"#34d399":"#f87171", whiteSpace:"nowrap" }}>{tx.amount>0?"+":""}{fmt(tx.amount)}</div>
                  <div className="del-hint" style={{ fontSize:9, color:"rgba(248,113,113,0.5)", opacity:0, transition:"opacity 0.2s" }}>✕ delete</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Row 3 */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 280px", gap:16 }}>
          <div style={{ background:t.card, border:`1px solid ${t.cardBorder}`, borderRadius:16, padding:22 }}>
            <div style={{ marginBottom:20 }}>
              <div style={{ fontFamily:"'Sora',sans-serif", fontWeight:700, fontSize:15, color:t.text }}>Spending Over Time</div>
              <div style={{ color:t.textMuted, fontSize:11, marginTop:2 }}>All expense transactions</div>
            </div>
            {transactions.filter(x=>x.amount<0).length > 0 ? (
              <ResponsiveContainer width="100%" height={160}>
                <AreaChart data={[...transactions].filter(x=>x.amount<0).sort((a,b)=>new Date(a.date)-new Date(b.date)).map(x=>({ date:x.date, amount:Math.abs(x.amount), name:x.name }))}>
                  <defs>
                    <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#818cf8" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#818cf8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={t.gridStroke} />
                  <XAxis dataKey="date" tick={{ fill:t.tickFill, fontSize:10 }} axisLine={false} tickLine={false} tickFormatter={d=>d.slice(5)} />
                  <YAxis tick={{ fill:t.tickFillY, fontSize:10 }} axisLine={false} tickLine={false} tickFormatter={v=>`R${v}`} />
                  <Tooltip content={<CustomTooltip bg={t.tooltipBg} />} />
                  <Area type="monotone" dataKey="amount" stroke="#818cf8" strokeWidth={2.5} fill="url(#areaGrad)" dot={{ fill:"#818cf8", r:3, strokeWidth:0 }} name="Expense" />
                </AreaChart>
              </ResponsiveContainer>
            ) : <div style={{ height:160, display:"flex", alignItems:"center", justifyContent:"center", color:t.textFaint, fontSize:13 }}>Add expenses to see trend</div>}
          </div>

          <div style={{ background:t.card, border:`1px solid ${t.cardBorder}`, borderRadius:16, padding:22 }}>
            <div style={{ fontFamily:"'Sora',sans-serif", fontWeight:700, fontSize:15, color:t.text, marginBottom:4 }}>Expense Split</div>
            <div style={{ color:t.textMuted, fontSize:11, marginBottom:10 }}>vs budget limits</div>
            {budgetData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={110}>
                  <PieChart>
                    <Pie data={budgetData} cx="50%" cy="50%" innerRadius={32} outerRadius={52} dataKey="value" strokeWidth={0}>
                      {budgetData.map((e,i)=><Cell key={i} fill={e.color} />)}
                    </Pie>
                    <Tooltip formatter={v=>`R${v.toLocaleString()}`} contentStyle={{ background:t.tooltipBg, border:"1px solid rgba(99,102,241,0.3)", borderRadius:8, fontSize:11 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ display:"flex", flexDirection:"column", gap:7, marginTop:8 }}>
                  {budgetData.map((b,i)=>{ const lim=limits[b.name]; const pct=lim>0?Math.min(Math.round(b.value/lim*100),100):0; const over=lim>0&&b.value>lim; return (
                    <div key={i}>
                      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:3 }}>
                        <div style={{ display:"flex", alignItems:"center", gap:5 }}>
                          <div style={{ width:7, height:7, borderRadius:2, background:b.color }} />
                          <span style={{ fontSize:10, color:t.textMuted }}>{b.name}</span>
                        </div>
                        <span style={{ fontSize:10, fontWeight:700, color:over?"#f87171":b.color }}>{lim>0?`${pct}%`:fmt(b.value)}</span>
                      </div>
                      {lim>0&&<div style={{ height:4, borderRadius:2, background:t.progressTrack, overflow:"hidden" }}><div style={{ height:"100%", width:`${pct}%`, borderRadius:2, background:over?"#f87171":b.color, transition:"width 0.5s" }} /></div>}
                    </div>
                  );})}
                </div>
              </>
            ) : <div style={{ height:130, display:"flex", alignItems:"center", justifyContent:"center", color:t.textFaint, fontSize:12 }}>No expenses yet</div>}
          </div>
        </div>
      </main>
    </div>
  );
}


