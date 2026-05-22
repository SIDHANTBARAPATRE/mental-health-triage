import { useState, useEffect } from "react";
import axios from "../api/axios";
import { useNavigate, useLocation } from "react-router-dom";

const ADMIN_TYPES = [
  { value: "",                       label: "Select Admin Type" },
  { value: "super_admin",            label: "Super Admin" },
  { value: "nda_admin",              label: "NDA Admin" },
  { value: "army_major_admin",       label: "Army Major Admin" },
  { value: "doctoral_clinical_admin", label: "Doctoral / Clinical Admin" },
];

export default function Login() {
  const [userId,       setUserId]       = useState("");
  const [password,     setPassword]     = useState("");
  const [adminType,    setAdminType]    = useState("");
  const [error,        setError]        = useState("");
  const [statusBlock,  setStatusBlock]  = useState(null); // "pending" | "rejected"
  const [successPopup, setSuccessPopup] = useState("");
  const [loading,      setLoading]      = useState(false);
  const nav      = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (location.state?.successMessage) {
      setSuccessPopup(location.state.successMessage);
      const timer = setTimeout(() => setSuccessPopup(""), 6000);
      return () => clearTimeout(timer);
    }
  }, [location.state]);

  const submit = async () => {
    setError("");
    setStatusBlock(null);
    if (!userId || !password || !adminType) {
      setError("All fields including Admin Type are required.");
      return;
    }
    try {
      setLoading(true);
      const res = await axios.post("/auth/login", { userId, password, adminType });
      localStorage.setItem("token", res.data.token);
      nav("/dashboard");
    } catch (err) {
      const data = err.response?.data;
      if (data?.status === "pending" || data?.status === "rejected") {
        setStatusBlock(data.status);
      } else {
        setError(data?.message || "Authentication failed. Try again.");
      }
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

      {/* Success popup */}
      {successPopup && (
        <div style={{ position: "fixed", top: "24px", left: "50%", transform: "translateX(-50%)", zIndex: 1000, background: "linear-gradient(135deg, #065f46, #047857)", border: "1px solid #10b981", borderRadius: "10px", padding: "14px 24px", display: "flex", alignItems: "center", gap: "10px", boxShadow: "0 8px 32px rgba(16,185,129,0.3)", minWidth: "300px", justifyContent: "center" }}>
          <svg width="18" height="18" fill="none" stroke="#10b981" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
          <span style={{ color: "#6ee7b7", fontSize: "13px", fontWeight: "600", letterSpacing: "0.5px" }}>{successPopup}</span>
          <button onClick={() => setSuccessPopup("")} style={{ background: "none", border: "none", cursor: "pointer", color: "#6ee7b7", fontSize: "16px", marginLeft: "8px" }}>×</button>
        </div>
      )}

      <div style={{ background: "#0c1425", border: "1px solid #1a2942", padding: "40px", borderRadius: "16px", width: "100%", maxWidth: "420px", boxShadow: "0 25px 50px rgba(0,0,0,0.6)", boxSizing: "border-box" }}>

        {/* Logo */}
        <div style={{ display: "flex", justifyContent: "center", marginBottom: "24px" }}>
          <div style={{ width: "72px", height: "72px", borderRadius: "50%", background: "linear-gradient(135deg, #1e3a5f, #0f1d33)", display: "flex", alignItems: "center", justifyContent: "center", border: "2px solid #2a4a6f" }}>
            <svg width="32" height="32" fill="none" stroke="#4a7ba7" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
          </div>
        </div>

        <h1 style={{ color: "white", fontSize: "28px", fontWeight: "700", textAlign: "center", letterSpacing: "4px", fontStyle: "italic", margin: "0 0 6px 0" }}>NEURO Z</h1>
        <p style={{ color: "#9ca3af", fontSize: "10px", textAlign: "center", letterSpacing: "3px", textTransform: "uppercase", margin: "0 0 28px 0" }}>Admin Login</p>

        {/* Status block — pending */}
        {statusBlock === "pending" && (
          <div style={{ marginBottom: "20px", padding: "16px", borderRadius: "10px", background: "rgba(217,119,6,0.1)", border: "1px solid rgba(217,119,6,0.4)", display: "flex", flexDirection: "column", gap: "6px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <svg width="16" height="16" fill="none" stroke="#d97706" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              <span style={{ color: "#fbbf24", fontSize: "12px", fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase" }}>Awaiting Approval</span>
            </div>
            <p style={{ color: "#d97706", fontSize: "12px", margin: 0, lineHeight: 1.6 }}>Your account registration is pending review. The Super Admin will approve or reject your access request.</p>
          </div>
        )}

        {/* Status block — rejected */}
        {statusBlock === "rejected" && (
          <div style={{ marginBottom: "20px", padding: "16px", borderRadius: "10px", background: "rgba(127,29,29,0.2)", border: "1px solid rgba(185,28,28,0.5)", display: "flex", flexDirection: "column", gap: "6px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <svg width="16" height="16" fill="none" stroke="#dc2626" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" /></svg>
              <span style={{ color: "#f87171", fontSize: "12px", fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase" }}>Access Denied</span>
            </div>
            <p style={{ color: "#dc2626", fontSize: "12px", margin: 0, lineHeight: 1.6 }}>Your access request has been rejected by the Super Admin. Contact your system administrator for assistance.</p>
          </div>
        )}

        {/* Generic error */}
        {error && (
          <div style={{ marginBottom: "16px", padding: "10px 14px", borderRadius: "8px", background: "rgba(127,29,29,0.3)", border: "1px solid rgba(185,28,28,0.4)", color: "#f87171", fontSize: "13px", textAlign: "center" }}>
            {error}
          </div>
        )}

        {/* Admin type dropdown */}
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
          <input style={inputStyle} placeholder="Admin User ID" value={userId} onChange={e => setUserId(e.target.value)} onFocus={e => e.target.style.borderColor = "#3b5a7d"} onBlur={e => e.target.style.borderColor = "#1f2937"} />
        </div>

        {/* Password */}
        <div style={{ marginBottom: "22px", position: "relative" }}>
          <div style={iconWrap}>
            <svg width="18" height="18" fill="none" stroke="#6b7280" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" /></svg>
          </div>
          <input type="password" style={inputStyle} placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === "Enter" && submit()} onFocus={e => e.target.style.borderColor = "#3b5a7d"} onBlur={e => e.target.style.borderColor = "#1f2937"} />
        </div>

        {adminType && !statusBlock && (
          <div style={{ marginBottom: "16px", padding: "8px 14px", borderRadius: "6px", background: "rgba(29,78,216,0.1)", border: "1px solid rgba(29,78,216,0.3)", display: "flex", alignItems: "center", gap: "8px" }}>
            <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#3b82f6" }} />
            <span style={{ color: "#93c5fd", fontSize: "11px", letterSpacing: "1px", textTransform: "uppercase", fontWeight: "600" }}>
              {ADMIN_TYPES.find(t => t.value === adminType)?.label}
            </span>
          </div>
        )}

        <button onClick={submit} disabled={loading} style={{ width: "100%", background: "linear-gradient(to right, #1d4ed8, #1e40af)", padding: "13px", borderRadius: "8px", color: "white", fontWeight: "700", fontSize: "13px", letterSpacing: "2px", textTransform: "uppercase", border: "none", cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.7 : 1, boxShadow: "0 4px 15px rgba(29,78,216,0.3)" }}>
          {loading ? "AUTHENTICATING..." : "AUTHENTICATE →"}
        </button>

        <div style={{ marginTop: "28px", textAlign: "center" }}>
          <p style={{ color: "#4b5563", fontSize: "12px", margin: 0 }}>
            Not registered?{" "}
            <a href="/signup" style={{ color: "#60a5fa", textDecoration: "underline" }}>Create account here</a>
          </p>
        </div>
      </div>
    </div>
  );
}