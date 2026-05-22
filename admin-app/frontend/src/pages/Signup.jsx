import { useState } from "react";
import axios from "../api/axios";
import { useNavigate } from "react-router-dom";

const ADMIN_TYPES = [
  { value: "",                        label: "Select Admin Type" },
  { value: "super_admin",             label: "Super Admin" },
  { value: "nda_admin",               label: "NDA Admin" },
  { value: "army_major_admin",        label: "Army Major Admin" },
  { value: "doctoral_clinical_admin", label: "Doctoral / Clinical Admin" },
];

export default function Signup() {
  const [userId,    setUserId]    = useState("");
  const [email,     setEmail]     = useState("");
  const [password,  setPassword]  = useState("");
  const [adminType, setAdminType] = useState("");
  const [error,     setError]     = useState("");
  const [loading,   setLoading]   = useState(false);
  const nav = useNavigate();

  const submit = async () => {
    setError("");
    if (!userId || !email || !password || !adminType) {
      setError("All fields including Admin Type are required.");
      return;
    }
    try {
      setLoading(true);
      await axios.post("/auth/signup", { userId, email, password, adminType });

      const successMessage = adminType === "super_admin"
        ? "Registered successfully. Please login."
        : "Registration submitted. Awaiting Super Admin approval. You may login once approved.";

      nav("/login", { state: { successMessage } });
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: "100%", padding: "12px 14px 12px 44px", borderRadius: "8px",
    background: "#141b2d", border: "1px solid #1f2937", color: "white",
    outline: "none", fontSize: "14px", boxSizing: "border-box",
  };

  const selectStyle = {
    ...inputStyle,
    color: adminType ? "white" : "#6b7280",
    appearance: "none", cursor: "pointer",
  };

  const iconWrap = {
    position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)",
    display: "flex", alignItems: "center", pointerEvents: "none", zIndex: 1,
  };

  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(135deg, #0a0e1a 0%, #0d1220 50%, #080c16 100%)", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px", boxSizing: "border-box", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      <div style={{ background: "#0c1425", border: "1px solid #1a2942", padding: "40px", borderRadius: "16px", width: "100%", maxWidth: "420px", boxShadow: "0 25px 50px rgba(0,0,0,0.6)", boxSizing: "border-box" }}>

        {/* Logo */}
        <div style={{ display: "flex", justifyContent: "center", marginBottom: "24px" }}>
          <div style={{ width: "72px", height: "72px", borderRadius: "50%", background: "linear-gradient(135deg, #1e3a5f, #0f1d33)", display: "flex", alignItems: "center", justifyContent: "center", border: "2px solid #2a4a6f" }}>
            <svg width="32" height="32" fill="none" stroke="#4a7ba7" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" /></svg>
          </div>
        </div>

        <h1 style={{ color: "white", fontSize: "28px", fontWeight: "700", textAlign: "center", letterSpacing: "4px", fontStyle: "italic", margin: "0 0 6px 0" }}>NEURO Z</h1>
        <p style={{ color: "#9ca3af", fontSize: "10px", textAlign: "center", letterSpacing: "3px", textTransform: "uppercase", margin: "0 0 6px 0" }}>ADMIN SIGN UP</p>

        {/* Info note for non-super admins */}
        {adminType && adminType !== "super_admin" && (
          <div style={{ marginBottom: "20px", padding: "10px 14px", borderRadius: "8px", background: "rgba(217,119,6,0.08)", border: "1px solid rgba(217,119,6,0.3)", display: "flex", alignItems: "flex-start", gap: "8px" }}>
            <svg width="15" height="15" fill="none" stroke="#d97706" viewBox="0 0 24 24" style={{ marginTop: "1px", flexShrink: 0 }}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            <span style={{ color: "#d97706", fontSize: "11px", lineHeight: 1.6 }}>This account type requires Super Admin approval before you can access the dashboard.</span>
          </div>
        )}

        {!adminType && <div style={{ marginBottom: "20px" }} />}

        {error && (
          <div style={{ marginBottom: "16px", padding: "10px 14px", borderRadius: "8px", background: "rgba(127,29,29,0.3)", border: "1px solid rgba(185,28,28,0.4)", color: "#f87171", fontSize: "13px", textAlign: "center" }}>
            {error}
          </div>
        )}

        {/* Admin type */}
        <div style={{ marginBottom: "14px", position: "relative" }}>
          <div style={iconWrap}>
            <svg width="18" height="18" fill="none" stroke="#6b7280" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
          </div>
          <select style={selectStyle} value={adminType} onChange={e => setAdminType(e.target.value)} onFocus={e => e.target.style.borderColor = "#3b5a7d"} onBlur={e => e.target.style.borderColor = "#1f2937"}>
            {ADMIN_TYPES.map(t => <option key={t.value} value={t.value} style={{ background: "#141b2d" }}>{t.label}</option>)}
          </select>
          <div style={{ position: "absolute", right: "14px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
            <svg width="14" height="14" fill="none" stroke="#6b7280" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
          </div>
        </div>

        {/* User ID */}
        <div style={{ marginBottom: "14px", position: "relative" }}>
          <div style={iconWrap}>
            <svg width="18" height="18" fill="none" stroke="#6b7280" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" /></svg>
          </div>
          <input style={inputStyle} placeholder="User ID" value={userId} onChange={e => setUserId(e.target.value)} onFocus={e => e.target.style.borderColor = "#3b5a7d"} onBlur={e => e.target.style.borderColor = "#1f2937"} />
        </div>

        {/* Email */}
        <div style={{ marginBottom: "14px", position: "relative" }}>
          <div style={iconWrap}>
            <svg width="18" height="18" fill="none" stroke="#6b7280" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
          </div>
          <input style={inputStyle} placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} onFocus={e => e.target.style.borderColor = "#3b5a7d"} onBlur={e => e.target.style.borderColor = "#1f2937"} />
        </div>

        {/* Password */}
        <div style={{ marginBottom: "22px", position: "relative" }}>
          <div style={iconWrap}>
            <svg width="18" height="18" fill="none" stroke="#6b7280" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" /></svg>
          </div>
          <input type="password" style={inputStyle} placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === "Enter" && submit()} onFocus={e => e.target.style.borderColor = "#3b5a7d"} onBlur={e => e.target.style.borderColor = "#1f2937"} />
        </div>

        <button onClick={submit} disabled={loading} style={{ width: "100%", background: "linear-gradient(to right, #10b981, #059669)", padding: "13px", borderRadius: "8px", color: "white", fontWeight: "700", fontSize: "13px", letterSpacing: "2px", textTransform: "uppercase", border: "none", cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.7 : 1, boxShadow: "0 4px 15px rgba(16,185,129,0.3)" }}>
          {loading ? "REGISTERING..." : "REGISTER →"}
        </button>

        <div style={{ marginTop: "28px", textAlign: "center" }}>
          <p style={{ color: "#4b5563", fontSize: "12px", margin: 0 }}>
            Already registered?{" "}
            <a href="/login" style={{ color: "#60a5fa", textDecoration: "underline" }}>Sign in here</a>
          </p>
        </div>
      </div>
    </div>
  );
}