import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "../api/axios";

const C = {
  bg:      "#080c16",
  surface: "#0c1425",
  border:  "#1a2942",
  inputBg: "#141b2d",
  accent:  "#4a7ba7",
  text:    "#e2e8f0",
  muted:   "#9ca3af",
  dim:     "#4b5563",
};

const MODULE_META = {
  baeReports:  { label: "BAE Report",  color: "#7c3aed", hasImage: true  },
  cbdtReports: { label: "CBDT Report", color: "#0891b2", hasImage: true  },
  emaResults:  { label: "EMA Result",  color: "#d97706", hasImage: false },
  miReports:   { label: "MI Report",   color: "#059669", hasImage: false },
  ocResults:   { label: "OC Result",   color: "#dc2626", hasImage: false },
};

const ROLE_META = {
  cadet:       { label: "Cadet",       color: "#7c3aed" },
  army_men:    { label: "Army Men",    color: "#d97706" },
  ptsd_victim: { label: "PTSD Victim", color: "#dc2626" },
};

const ADMIN_TYPE_META = {
  super_admin:             { label: "Super Admin",             color: "#4a7ba7" },
  nda_admin:               { label: "NDA Admin",               color: "#7c3aed" },
  army_major_admin:        { label: "Army Major Admin",        color: "#d97706" },
  doctoral_clinical_admin: { label: "Doctoral/Clinical Admin", color: "#dc2626" },
};

const STATUS_META = {
  pending:  { label: "Pending",  color: "#d97706" },
  approved: { label: "Approved", color: "#059669" },
  rejected: { label: "Rejected", color: "#dc2626" },
};

const OC_USER_TYPE_META = {
  NDA:       { label: "NDA Cadet",     color: "#4ade80" },
  ARMY:      { label: "Army Officer",  color: "#f59e0b" },
  NAVY:      { label: "Navy Officer",  color: "#38bdf8" },
  PTSD:      { label: "Civilian PTSD", color: "#86efac" },
  NAVY_PTSD: { label: "Navy PTSD",     color: "#7dd3fc" },
};

// ── Shared primitives ─────────────────────────────────────────────────────────

function Badge({ label, color }) {
  return (
    <span style={{ background: color + "22", border: `1px solid ${color}55`, color, borderRadius: "6px", padding: "2px 10px", fontSize: "11px", fontWeight: 600, letterSpacing: "1px" }}>
      {label}
    </span>
  );
}

function Empty() {
  return <div style={{ color: C.dim, fontSize: "13px", textAlign: "center", padding: "32px 0" }}>No records found.</div>;
}

function KV({ label, value }) {
  if (value === undefined || value === null || value === "") return null;
  return (
    <div style={{ display: "flex", gap: "12px", marginBottom: "8px", fontSize: "13px" }}>
      <span style={{ color: C.muted, minWidth: "160px", flexShrink: 0, textTransform: "capitalize" }}>{String(label).replace(/_/g, " ")}</span>
      <span style={{ color: C.text }}>{String(value)}</span>
    </div>
  );
}

function ObjectBlock({ data, depth = 0 }) {
  if (!data || typeof data !== "object") return null;
  if (Array.isArray(data)) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
        {data.map((item, i) => (
          <div key={i} style={{ background: C.bg, borderRadius: "6px", padding: "8px 12px", border: `1px solid ${C.border}` }}>
            {typeof item === "object" ? <ObjectBlock data={item} depth={depth + 1} /> : <span style={{ color: C.text, fontSize: "13px" }}>{String(item)}</span>}
          </div>
        ))}
      </div>
    );
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: depth === 0 ? "10px" : "6px" }}>
      {Object.entries(data).map(([key, val]) => {
        const label = key.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
        if (val && typeof val === "object" && !Array.isArray(val)) {
          return (
            <div key={key} style={{ marginBottom: "4px" }}>
              <div style={{ color: C.accent, fontSize: "11px", fontWeight: 700, letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "6px" }}>{label}</div>
              <div style={{ paddingLeft: "14px", borderLeft: `2px solid ${C.border}` }}><ObjectBlock data={val} depth={depth + 1} /></div>
            </div>
          );
        }
        if (Array.isArray(val)) {
          return (
            <div key={key} style={{ marginBottom: "4px" }}>
              <div style={{ color: C.accent, fontSize: "11px", fontWeight: 700, letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "6px" }}>{label}</div>
              <div style={{ paddingLeft: "14px", borderLeft: `2px solid ${C.border}` }}><ObjectBlock data={val} depth={depth + 1} /></div>
            </div>
          );
        }
        return <KV key={key} label={label} value={val} />;
      })}
    </div>
  );
}

function InfoBlock({ title, color = C.accent, data }) {
  const [open, setOpen] = useState(true);
  if (!data) return null;
  const parsed = typeof data === "string" ? (() => { try { return JSON.parse(data); } catch { return data; } })() : data;
  return (
    <div style={{ marginBottom: "16px", border: `1px solid ${color}33`, borderRadius: "8px", overflow: "hidden" }}>
      <button onClick={() => setOpen(o => !o)} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "9px 14px", background: color + "14", border: "none", cursor: "pointer" }}>
        <span style={{ color, fontSize: "11px", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase" }}>{title}</span>
        <span style={{ color, fontSize: "14px", lineHeight: 1, transform: open ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.2s" }}>▾</span>
      </button>
      {open && (
        <div style={{ padding: "12px 14px", background: C.inputBg }}>
          {typeof parsed === "object" ? <ObjectBlock data={parsed} /> : <p style={{ color: C.text, fontSize: "13px", lineHeight: 1.7, margin: 0 }}>{String(parsed)}</p>}
        </div>
      )}
    </div>
  );
}

const cardStyle = { background: C.inputBg, border: `1px solid ${C.border}`, borderRadius: "10px", padding: "20px", marginBottom: "14px" };
const imgBtnStyle = (color) => ({ padding: "7px 14px", background: color + "22", border: `1px solid ${color}55`, borderRadius: "7px", color, fontSize: "12px", cursor: "pointer", fontWeight: 600, letterSpacing: "0.5px", display: "inline-flex", alignItems: "center", gap: "6px" });

function ImageLightbox({ src, onClose }) {
  if (!src) return null;
  const imgSrc = src.startsWith("data:") ? src : `data:image/png;base64,${src}`;
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 9999, background: "rgba(0,0,0,0.93)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "zoom-out" }}>
      <img src={imgSrc} alt="Report" style={{ maxWidth: "100vw", maxHeight: "100vh", objectFit: "contain" }} onClick={e => e.stopPropagation()} />
      <button onClick={onClose} style={{ position: "fixed", top: "20px", right: "28px", background: "none", border: "none", color: "white", fontSize: "32px", cursor: "pointer", lineHeight: 1 }}>×</button>
    </div>
  );
}

function RecordWrapper({ index, total, color, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ marginBottom: "28px" }}>
      <button onClick={() => setOpen(o => !o)} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "9px 16px", background: color + "18", border: `1px solid ${color}44`, borderBottom: open ? "none" : `1px solid ${color}44`, borderRadius: open ? "10px 10px 0 0" : "10px", cursor: "pointer" }}>
        <span style={{ color, fontWeight: 700, fontSize: "11px", letterSpacing: "2px", textTransform: "uppercase" }}>{total > 1 ? `Record ${index + 1} / ${total}` : "Record"}</span>
        <span style={{ color, fontSize: "14px", lineHeight: 1, transform: open ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.2s" }}>▾</span>
      </button>
      {open && <div style={{ ...cardStyle, borderTop: `2px solid ${color}`, borderRadius: "0 0 10px 10px", marginBottom: 0 }}>{children}</div>}
      {index < total - 1 && (
        <div style={{ display: "flex", alignItems: "center", gap: "12px", margin: "20px 0 0 0" }}>
          <div style={{ flex: 1, height: "1px", background: C.border }} />
          <span style={{ color: C.dim, fontSize: "10px", letterSpacing: "2px", textTransform: "uppercase" }}>next record</span>
          <div style={{ flex: 1, height: "1px", background: C.border }} />
        </div>
      )}
    </div>
  );
}

// ── Module renderers ──────────────────────────────────────────────────────────

function BAEDetail({ records, onImage }) {
  if (!records?.length) return <Empty />;
  return records.map((r, i) => (
    <RecordWrapper key={i} index={i} total={records.length} color="#7c3aed">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px", flexWrap: "wrap", gap: "8px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Badge label={`Attempt ${r.attempt}`} color="#7c3aed" />
          {r.reportPng && <button onClick={() => onImage(r.reportPng)} style={imgBtnStyle("#7c3aed")}>🖼 Report Image</button>}
        </div>
        <span style={{ color: C.dim, fontSize: "11px" }}>{r.timestamp}</span>
      </div>
      <KV label="Name" value={r.name} /><KV label="Target" value={r.target} /><KV label="Session ID" value={r.sessionId} />
      {r.summary && <div style={{ marginTop: "12px" }}><InfoBlock title="Summary" color="#7c3aed" data={r.summary} /></div>}
    </RecordWrapper>
  ));
}

function CBDTDetail({ records, onImage }) {
  if (!records?.length) return <Empty />;
  return records.map((r, i) => (
    <RecordWrapper key={i} index={i} total={records.length} color="#0891b2">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px", flexWrap: "wrap", gap: "8px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <Badge label={r.modeLabel || r.mode || "CBDT"} color="#0891b2" />
          {r.reportPng && (
            <button onClick={() => onImage(r.reportPng)} style={imgBtnStyle("#0891b2")}>
              🖼 Report Image
            </button>
          )}
        </div>
        <span style={{ color: C.dim, fontSize: "11px" }}>{r.timestamp}</span>
      </div>
      <KV label="Name"        value={r.name}      />
      <KV label="Session ID"  value={r.sessionId} />
      <KV label="Total Turns" value={r.totalTurns} />
      <KV label="Mode"        value={r.mode}      />
      {r.distortionCounts && Object.keys(r.distortionCounts).length > 0 && (
        <div style={{ marginTop: "14px" }}>
          <div style={{ color: "#0891b2", fontSize: "11px", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase", marginBottom: "10px" }}>
            Distortion Counts
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {Object.entries(r.distortionCounts).map(([distortion, count]) => {
              const color = count >= 4 ? "#ff4b4b" : count >= 3 ? "#ff9933" : count >= 2 ? "#ffd700" : "#39d353";
              return (
                <div key={distortion} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: C.bg, border: `1px solid ${C.border}`, borderRadius: "7px", padding: "8px 12px" }}>
                  <span style={{ color: C.text, fontSize: "12px" }}>{distortion}</span>
                  <span style={{ background: color + "22", border: `1px solid ${color}55`, color, borderRadius: "5px", padding: "2px 10px", fontSize: "11px", fontWeight: 700, minWidth: "28px", textAlign: "center" }}>
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {r.riskFlags?.length > 0 && (
        <div style={{ marginTop: "14px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "10px", padding: "8px 12px", background: "#dc262618", border: "1px solid #dc262644", borderRadius: "8px" }}>
            <svg width="14" height="14" fill="none" stroke="#f87171" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span style={{ color: "#f87171", fontSize: "12px", fontWeight: 700 }}>
              {r.riskFlags.length} Risk Flag{r.riskFlags.length !== 1 ? "s" : ""} Detected — Clinical Review Required
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {r.riskFlags.map((flag, j) => {
              const isObj    = flag && typeof flag === "object";
              const flagName = isObj ? (flag.flag        || "Unknown Flag") : String(flag);
              const trigger  = isObj ? (flag.trigger     || "")             : "";
              const excerpt  = isObj ? (flag.text_excerpt || "")            : "";
              return (
                <div key={j} style={{ background: C.bg, border: "1px solid #dc262633", borderRadius: "8px", padding: "12px 14px" }}>
                  <div style={{ color: "#f87171", fontSize: "12px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "1px", marginBottom: trigger || excerpt ? "8px" : 0 }}>
                    [{j + 1}] {flagName}
                  </div>
                  {trigger && (
                    <div style={{ display: "flex", gap: "8px", marginBottom: excerpt ? "6px" : 0, alignItems: "flex-start" }}>
                      <span style={{ color: C.muted, fontSize: "11px", flexShrink: 0, minWidth: "60px" }}>Trigger:</span>
                      <span style={{ color: "#fca5a5", fontSize: "11px", fontStyle: "italic" }}>"{trigger}"</span>
                    </div>
                  )}
                  {excerpt && (
                    <div style={{ display: "flex", gap: "8px", alignItems: "flex-start" }}>
                      <span style={{ color: C.muted, fontSize: "11px", flexShrink: 0, minWidth: "60px" }}>Excerpt:</span>
                      <span style={{ color: C.dim, fontSize: "11px" }}>{excerpt}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </RecordWrapper>
  ));
}

function EMADetail({ records }) {
  if (!records?.length) return <Empty />;
  return records.map((r, i) => (
    <RecordWrapper key={i} index={i} total={records.length} color="#d97706">
      <div style={{ display: "flex", gap: "8px", marginBottom: "14px", flexWrap: "wrap" }}>
        {r.band     && <Badge label={`Band: ${r.band}`}             color="#d97706" />}
        {r.severity && <Badge label={`Severity: ${r.severity}`}     color="#dc2626" />}
        {r.pattern  && <Badge label={r.pattern}                     color="#d97706" />}
        {r.userType && <Badge label={r.userType.replace(/_/g, " ")} color="#4a7ba7" />}
      </div>
      <KV label="Model"         value={r.model}        />
      <KV label="Operator ID"   value={r.operatorId}   />
      <KV label="User Type"     value={r.userType}     />
      <KV label="Overall Score" value={r.overallScore} />
      {r.riskFlagCount > 0 && (
        <div style={{ marginTop: "10px", marginBottom: "10px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px 12px", background: "#dc262618", border: "1px solid #dc262644", borderRadius: "8px" }}>
            <svg width="14" height="14" fill="none" stroke="#f87171" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span style={{ color: "#f87171", fontSize: "12px", fontWeight: 700 }}>
              {r.riskFlagCount} Risk Flag{r.riskFlagCount !== 1 ? "s" : ""} Detected
            </span>
          </div>
          {Array.isArray(r.riskFlags) && r.riskFlags.length > 0 && (
            <div style={{ marginTop: "8px", display: "flex", flexDirection: "column", gap: "6px" }}>
              {r.riskFlags.map((flag, fi) => (
                <div key={fi} style={{ background: "#0c1425", border: "1px solid #dc262633", borderRadius: "6px", padding: "8px 12px", display: "flex", gap: "12px", alignItems: "flex-start", fontSize: "12px" }}>
                  <span style={{ color: "#f87171", fontWeight: 700, flexShrink: 0 }}>
                    {flag.section?.replace(/_/g, " ").toUpperCase()}
                  </span>
                  <span style={{ color: "#9ca3af" }}>{flag.reason}</span>
                  <span style={{ color: "#4b5563", marginLeft: "auto", flexShrink: 0 }}>
                    Score: {flag.value}/5
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {r.sectionScores && <div style={{ marginTop: "12px" }}><InfoBlock title="Section Scores" color="#d97706" data={r.sectionScores} /></div>}
      {r.feedback      && <div style={{ marginTop: "12px" }}><InfoBlock title="Feedback"       color="#d97706" data={r.feedback}      /></div>}
      {r.miHandoff     && <div style={{ marginTop: "12px" }}><InfoBlock title="MI Handoff Context" color="#4a7ba7" data={r.miHandoff} /></div>}
    </RecordWrapper>
  ));
}

function MIReportText({ text }) {
  const [open, setOpen] = React.useState(true);
  if (!text) return null;
  const cleaned = text.replace(/={5,}[^\n]*={5,}/g, "").replace(/={5,}/g, "").trim();
  const headerRe = /---\s*([^-\n]+?)\s*---/g;
  const headers = [];
  let hm;
  while ((hm = headerRe.exec(cleaned)) !== null) headers.push({ label: hm[1].trim(), start: hm.index, end: hm.index + hm[0].length });
  const meta = headers.length ? cleaned.slice(0, headers[0].start).trim() : cleaned;
  const sections = headers.map((h, i) => ({ label: h.label, content: cleaned.slice(h.end, i + 1 < headers.length ? headers[i + 1].start : cleaned.length).trim() }));
  const parseKV = (block) => block.split("\n").map(l => l.trim()).filter(Boolean).map((line, i) => {
    const colon = line.indexOf(":");
    if (colon > 0) return (<div key={i} style={{ display: "flex", gap: "12px", marginBottom: "7px", fontSize: "13px" }}><span style={{ color: C.muted, minWidth: "150px", flexShrink: 0 }}>{line.slice(0, colon).trim()}</span><span style={{ color: C.text, fontWeight: 500 }}>{line.slice(colon + 1).trim()}</span></div>);
    return <p key={i} style={{ color: C.dim, fontSize: "12px", margin: "2px 0" }}>{line}</p>;
  });
  const parseTurns = (content) => content.split(/(?=\[[^\]]+\]:)/).map(part => { const m = part.match(/^\[([^\]]+)\]:\s*([\s\S]*)/); return m ? { speaker: m[1].trim(), text: m[2].trim() } : null; }).filter(Boolean);
  return (
    <div style={{ border: "1px solid #05966933", borderRadius: "8px", overflow: "hidden", marginBottom: "16px" }}>
      <button onClick={() => setOpen(o => !o)} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "9px 14px", background: "#05966914", border: "none", cursor: "pointer" }}>
        <span style={{ color: "#059669", fontSize: "11px", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase" }}>MI Session Report</span>
        <span style={{ color: "#059669", fontSize: "14px", transform: open ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.2s" }}>▾</span>
      </button>
      {open && (
        <div style={{ padding: "16px", background: C.inputBg, display: "flex", flexDirection: "column", gap: "16px" }}>
          {meta && <div style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: "10px", padding: "16px 18px" }}><div style={{ color: "#059669", fontSize: "10px", fontWeight: 700, letterSpacing: "2.5px", textTransform: "uppercase", marginBottom: "12px" }}>Session Info</div>{parseKV(meta)}</div>}
          {sections.map((sec, si) => {
            const isTranscript = /transcript/i.test(sec.label);
            const turns = isTranscript ? parseTurns(sec.content) : [];
            return (
              <div key={si} style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: "10px", overflow: "hidden" }}>
                <div style={{ padding: "10px 16px", background: "#05966914", borderBottom: "1px solid #05966922", display: "flex", alignItems: "center", gap: "10px" }}>
                  <div style={{ width: "3px", height: "14px", background: "#059669", borderRadius: "2px" }} />
                  <span style={{ color: "#059669", fontSize: "11px", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase" }}>{sec.label}</span>
                </div>
                <div style={{ padding: "14px 16px" }}>
                  {isTranscript && turns.length > 0 ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                      {turns.map((turn, ti) => {
                        const isPractitioner = /practitioner|vanguard|sentinel/i.test(turn.speaker);
                        return (
                          <div key={ti} style={{ display: "flex", flexDirection: "column", alignItems: isPractitioner ? "flex-start" : "flex-end", gap: "4px" }}>
                            <span style={{ color: isPractitioner ? "#059669" : "#93c5fd", fontSize: "9px", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase", paddingLeft: isPractitioner ? "4px" : 0, paddingRight: isPractitioner ? 0 : "4px" }}>{turn.speaker}</span>
                            <div style={{ maxWidth: "82%", background: isPractitioner ? "#0c1e35" : "#1a3050", border: `1px solid ${isPractitioner ? "#1e3a5f66" : "#2563eb55"}`, borderRadius: isPractitioner ? "3px 14px 14px 14px" : "14px 3px 14px 14px", padding: "10px 14px" }}>
                              <p style={{ color: C.text, fontSize: "13px", lineHeight: 1.7, margin: 0 }}>{turn.text}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : parseKV(sec.content)}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function MIDetail({ records }) {
  if (!records?.length) return <Empty />;
  return records.map((r, i) => (
    <RecordWrapper key={i} index={i} total={records.length} color="#059669">
      <div style={{ display: "flex", gap: "8px", marginBottom: "14px", flexWrap: "wrap" }}>
        {r.focusArea && <Badge label={r.focusArea}                      color="#059669" />}
        {r.userType  && <Badge label={r.userType.replace(/_/g, " ")}   color="#4a7ba7" />}
        {r.emaLoaded && <Badge label="EMA Linked"                       color="#10b981" />}
      </div>
      <KV label="Cadet Name" value={r.cadetName}  />
      <KV label="Focus Key"  value={r.focusKey}   />
      <KV label="User Type"  value={r.userType}   />
      <KV label="EMA Loaded" value={r.emaLoaded ? "Yes" : "No"} />
      {r.analysis   && <div style={{ marginTop: "12px" }}><InfoBlock title="Analysis"   color="#059669" data={r.analysis}   /></div>}
      {r.reportText && <div style={{ marginTop: "12px" }}><MIReportText text={r.reportText} /></div>}
    </RecordWrapper>
  ));
}

// ── OC Detail ─────────────────────────────────────────────────────────────────
function OCDetail({ records }) {
  if (!records?.length) return <Empty />;
  return records.map((r, i) => {
    const utMeta = OC_USER_TYPE_META[r.userType] || { label: r.userType || "NDA", color: "#4ade80" };
    return (
      <RecordWrapper key={i} index={i} total={records.length} color="#dc2626">

        {/* Header: user type badge + timestamp */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "8px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Badge label={utMeta.label} color={utMeta.color} />
            <span style={{ background: "#dc262618", border: "1px solid #dc262633", color: "#f87171", borderRadius: "6px", padding: "2px 10px", fontSize: "11px", fontWeight: 600, letterSpacing: "1px" }}>
              {r.answers?.length || 0} / 4 Scenarios
            </span>
          </div>
          <span style={{ color: C.dim, fontSize: "11px" }}>
            {new Date(r.completedAt).toLocaleString()}
          </span>
        </div>

        {/* Summary row */}
        <div style={{ display: "flex", gap: "24px", marginBottom: "20px", padding: "12px 16px", background: C.bg, border: `1px solid ${C.border}`, borderRadius: "8px", flexWrap: "wrap" }}>
          <div>
            <div style={{ color: C.dim, fontSize: "10px", letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "4px" }}>Profile</div>
            <div style={{ color: utMeta.color, fontSize: "13px", fontWeight: 700 }}>{utMeta.label}</div>
          </div>
          <div>
            <div style={{ color: C.dim, fontSize: "10px", letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "4px" }}>Completed</div>
            <div style={{ color: C.text, fontSize: "13px", fontWeight: 700 }}>{new Date(r.completedAt).toLocaleDateString()}</div>
          </div>
          <div>
            <div style={{ color: C.dim, fontSize: "10px", letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "4px" }}>Timed Out</div>
            <div style={{ color: r.answers?.some(a => a.timedOut) ? "#ef4444" : "#4ade80", fontSize: "13px", fontWeight: 700 }}>
              {r.answers?.filter(a => a.timedOut).length || 0} scenario{r.answers?.filter(a => a.timedOut).length !== 1 ? "s" : ""}
            </div>
          </div>
          <div>
            <div style={{ color: C.dim, fontSize: "10px", letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "4px" }}>Avg Response</div>
            <div style={{ color: C.text, fontSize: "13px", fontWeight: 700 }}>
              {r.answers?.length
                ? Math.round(r.answers.reduce((sum, a) => sum + (a.timeUsed || 0), 0) / r.answers.length) + "s"
                : "—"}
            </div>
          </div>
        </div>

        {/* Per-scenario answers */}
        {r.answers?.map((a, j) => (
          <ScenarioAnswer key={j} answer={a} index={j} />
        ))}

      </RecordWrapper>
    );
  });
}

function ScenarioAnswer({ answer: a, index: j }) {
  const [open, setOpen] = useState(false);
  const wordCount = a.answer ? a.answer.split(/\s+/).filter(Boolean).length : 0;
  const timePercent = a.timeLimit ? Math.round((a.timeUsed / a.timeLimit) * 100) : 0;
  const barColor = timePercent > 90 ? "#ef4444" : timePercent > 70 ? "#f59e0b" : "#4ade80";

  return (
    <div style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: "10px", marginTop: "12px", overflow: "hidden" }}>
      {/* Scenario header — always visible */}
      <button
        onClick={() => setOpen(o => !o)}
        style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", background: "transparent", border: "none", cursor: "pointer", textAlign: "left" }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px", flex: 1, minWidth: 0 }}>
          <div style={{ width: "24px", height: "24px", borderRadius: "50%", background: "#dc262622", border: "1px solid #dc262644", display: "flex", alignItems: "center", justifyContent: "center", color: "#f87171", fontSize: "11px", fontWeight: 700, flexShrink: 0 }}>
            {j + 1}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ color: C.text, fontSize: "12px", fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              Scenario {a.scenarioId} — {a.title}
            </div>
            <div style={{ display: "flex", gap: "12px", marginTop: "3px", flexWrap: "wrap" }}>
              <span style={{ color: C.dim, fontSize: "10px" }}>{wordCount} words</span>
              <span style={{ color: C.dim, fontSize: "10px" }}>{a.timeUsed}s / {a.timeLimit}s</span>
              {a.timedOut && <Badge label="Timed Out" color="#dc2626" />}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", flexShrink: 0 }}>
          {/* Time usage mini-bar */}
          <div style={{ width: "60px", height: "4px", background: C.border, borderRadius: "2px", overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${Math.min(100, timePercent)}%`, background: barColor, borderRadius: "2px" }} />
          </div>
          <span style={{ color: C.dim, fontSize: "13px", transform: open ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.2s" }}>▾</span>
        </div>
      </button>

      {/* Expanded answer */}
      {open && (
        <div style={{ padding: "0 16px 16px 16px", borderTop: `1px solid ${C.border}` }}>
          {/* Time stats bar */}
          <div style={{ display: "flex", gap: "20px", padding: "12px 0", marginBottom: "12px", borderBottom: `1px solid ${C.border}`, flexWrap: "wrap" }}>
            <div>
              <div style={{ color: C.dim, fontSize: "10px", letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "2px" }}>Time Used</div>
              <div style={{ color: barColor, fontSize: "13px", fontWeight: 700 }}>{a.timeUsed}s</div>
            </div>
            <div>
              <div style={{ color: C.dim, fontSize: "10px", letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "2px" }}>Window</div>
              <div style={{ color: C.text, fontSize: "13px", fontWeight: 700 }}>{a.timeLimit}s</div>
            </div>
            <div>
              <div style={{ color: C.dim, fontSize: "10px", letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "2px" }}>Usage</div>
              <div style={{ color: barColor, fontSize: "13px", fontWeight: 700 }}>{timePercent}%</div>
            </div>
            <div>
              <div style={{ color: C.dim, fontSize: "10px", letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "2px" }}>Word Count</div>
              <div style={{ color: C.text, fontSize: "13px", fontWeight: 700 }}>{wordCount}</div>
            </div>
            <div>
              <div style={{ color: C.dim, fontSize: "10px", letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "2px" }}>Status</div>
              <div style={{ color: a.timedOut ? "#ef4444" : "#4ade80", fontSize: "13px", fontWeight: 700 }}>
                {a.timedOut ? "Timed Out" : "Submitted"}
              </div>
            </div>
          </div>
          {/* Full time usage bar */}
          <div style={{ height: "4px", background: C.border, borderRadius: "2px", marginBottom: "16px", overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${Math.min(100, timePercent)}%`, background: barColor, borderRadius: "2px", transition: "width 0.5s ease" }} />
          </div>
          {/* Response text */}
          <div style={{ color: C.text, fontSize: "13px", lineHeight: 1.8, whiteSpace: "pre-wrap", background: C.surface, border: `1px solid ${C.border}`, borderRadius: "8px", padding: "16px" }}>
            {a.answer || <span style={{ color: C.dim, fontStyle: "italic" }}>No response recorded.</span>}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Scope Banner ──────────────────────────────────────────────────────────────
function ScopeBanner({ adminType, scopeLabel }) {
  const meta = ADMIN_TYPE_META[adminType] || { label: adminType, color: C.accent };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "9px 16px", background: meta.color + "12", border: `1px solid ${meta.color}33`, borderRadius: "8px", marginBottom: "16px" }}>
      <svg width="14" height="14" fill="none" stroke={meta.color} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
      <span style={{ color: meta.color, fontSize: "11px", fontWeight: 700, letterSpacing: "1.5px", textTransform: "uppercase" }}>{meta.label}</span>
      <div style={{ width: "1px", height: "12px", background: meta.color + "44" }} />
      <span style={{ color: C.muted, fontSize: "11px", letterSpacing: "1px" }}>Viewing: {scopeLabel}</span>
    </div>
  );
}

// ── Admin Management Panel ────────────────────────────────────────────────────
function ManageAdminsPanel() {
  const [data,          setData]          = useState({ pending: [], approved: [], rejected: [] });
  const [loading,       setLoading]       = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [toast,         setToast]         = useState(null);
  const [activeTab,     setActiveTab]     = useState("pending");
  const [confirmDel,    setConfirmDel]    = useState(null);

  const showToast = (msg, type = "success") => { setToast({ msg, type }); setTimeout(() => setToast(null), 3500); };

  const load = useCallback(async () => {
    setLoading(true);
    try { const res = await axios.get("/super-admin/admins"); setData(res.data); }
    catch { showToast("Failed to load admin list.", "error"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const act = async (adminId, action) => {
    setActionLoading(adminId);
    try {
      if (action === "delete") { await axios.delete(`/super-admin/admins/${adminId}`); showToast("Admin permanently removed."); }
      else { await axios.patch(`/super-admin/admins/${adminId}/${action}`); showToast(action === "approve" ? "Admin approved." : "Admin access revoked."); }
      setConfirmDel(null);
      await load();
    } catch (err) { showToast(err.response?.data?.message || "Action failed.", "error"); }
    finally { setActionLoading(null); }
  };

  const tabs = [
    { key: "pending",  label: "Pending",  count: data.pending.length,  color: "#d97706" },
    { key: "approved", label: "Approved", count: data.approved.length, color: "#059669" },
    { key: "rejected", label: "Rejected", count: data.rejected.length, color: "#dc2626" },
  ];
  const list = data[activeTab] || [];
  const actionBtn = (label, color, onClick, disabled) => (
    <button onClick={onClick} disabled={disabled} style={{ padding: "6px 14px", background: color + "18", border: `1px solid ${color}44`, borderRadius: "6px", color, fontSize: "11px", fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase", cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.5 : 1 }}>
      {disabled ? "..." : label}
    </button>
  );

  return (
    <div style={{ position: "relative" }}>
      {toast && <div style={{ position: "fixed", top: "20px", left: "50%", transform: "translateX(-50%)", zIndex: 9000, background: toast.type === "error" ? "#7f1d1d" : "#064e3b", border: `1px solid ${toast.type === "error" ? "#dc2626" : "#10b981"}`, borderRadius: "10px", padding: "12px 24px", color: toast.type === "error" ? "#f87171" : "#6ee7b7", fontSize: "13px", fontWeight: 600, letterSpacing: "0.5px", boxShadow: "0 8px 32px rgba(0,0,0,0.4)" }}>{toast.msg}</div>}
      {confirmDel && (
        <div style={{ position: "fixed", inset: 0, zIndex: 8000, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ background: C.surface, border: "1px solid #dc262644", borderRadius: "14px", padding: "32px", maxWidth: "360px", width: "90%", boxShadow: "0 24px 48px rgba(0,0,0,0.6)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
              <svg width="20" height="20" fill="none" stroke="#dc2626" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
              <span style={{ color: "#f87171", fontWeight: 700, fontSize: "14px", letterSpacing: "1px", textTransform: "uppercase" }}>Confirm Delete</span>
            </div>
            <p style={{ color: C.muted, fontSize: "13px", lineHeight: 1.7, margin: "0 0 24px 0" }}>This will permanently remove the admin account. This action cannot be undone.</p>
            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
              <button onClick={() => setConfirmDel(null)} style={{ padding: "8px 18px", background: "none", border: `1px solid ${C.border}`, borderRadius: "7px", color: C.muted, fontSize: "12px", cursor: "pointer" }}>Cancel</button>
              <button onClick={() => act(confirmDel, "delete")} disabled={!!actionLoading} style={{ padding: "8px 18px", background: "#dc262622", border: "1px solid #dc262655", borderRadius: "7px", color: "#f87171", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}>{actionLoading ? "Deleting..." : "Delete"}</button>
            </div>
          </div>
        </div>
      )}
      <div style={{ marginBottom: "24px" }}>
        <h2 style={{ color: C.text, fontSize: "18px", fontWeight: 700, margin: "0 0 6px 0", letterSpacing: "1px" }}>Admin Access Management</h2>
        <p style={{ color: C.dim, fontSize: "12px", margin: 0 }}>Review registration requests and manage access for NDA, Army Major, and Doctoral/Clinical admins.</p>
      </div>
      <div style={{ display: "flex", gap: "8px", marginBottom: "24px", borderBottom: `1px solid ${C.border}` }}>
        {tabs.map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key)} style={{ padding: "10px 18px", background: "none", border: "none", borderBottom: activeTab === t.key ? `2px solid ${t.color}` : "2px solid transparent", color: activeTab === t.key ? t.color : C.dim, fontSize: "12px", fontWeight: 700, letterSpacing: "1.5px", textTransform: "uppercase", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px", marginBottom: "-1px" }}>
            {t.label}
            <span style={{ background: activeTab === t.key ? t.color + "33" : C.border, color: activeTab === t.key ? t.color : C.dim, borderRadius: "10px", padding: "1px 8px", fontSize: "10px", fontWeight: 700 }}>{t.count}</span>
          </button>
        ))}
        <button onClick={load} style={{ marginLeft: "auto", padding: "8px 14px", background: "none", border: `1px solid ${C.border}`, borderRadius: "7px", color: C.dim, fontSize: "11px", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px" }}>
          <svg width="13" height="13" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
          Refresh
        </button>
      </div>
      {loading ? (
        <div style={{ textAlign: "center", padding: "48px 0", color: C.dim, fontSize: "13px", letterSpacing: "2px" }}>LOADING...</div>
      ) : list.length === 0 ? (
        <div style={{ textAlign: "center", padding: "48px 0" }}><div style={{ color: C.dim, fontSize: "13px" }}>No {activeTab} admins.</div></div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {list.map(admin => {
            const typeMeta   = ADMIN_TYPE_META[admin.adminType] || { label: admin.adminType, color: C.accent };
            const statusMeta = STATUS_META[admin.status]        || { label: admin.status, color: C.dim };
            const busy = actionLoading === admin._id;
            return (
              <div key={admin._id} style={{ background: C.inputBg, border: `1px solid ${C.border}`, borderRadius: "12px", padding: "18px 20px", display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
                <div style={{ width: "40px", height: "40px", borderRadius: "50%", background: typeMeta.color + "22", border: `1px solid ${typeMeta.color}44`, display: "flex", alignItems: "center", justifyContent: "center", color: typeMeta.color, fontSize: "16px", fontWeight: 700, flexShrink: 0 }}>{admin.userId?.[0]?.toUpperCase()}</div>
                <div style={{ flex: 1, minWidth: "160px" }}>
                  <div style={{ color: C.text, fontSize: "14px", fontWeight: 700, marginBottom: "4px" }}>{admin.userId}</div>
                  <div style={{ color: C.dim, fontSize: "11px", marginBottom: "6px" }}>{admin.email}</div>
                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
                    <span style={{ background: typeMeta.color + "22", border: `1px solid ${typeMeta.color}44`, color: typeMeta.color, borderRadius: "5px", padding: "2px 8px", fontSize: "10px", fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase" }}>{typeMeta.label}</span>
                    <span style={{ background: statusMeta.color + "18", border: `1px solid ${statusMeta.color}33`, color: statusMeta.color, borderRadius: "5px", padding: "2px 8px", fontSize: "10px", fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase" }}>{statusMeta.label}</span>
                    <span style={{ color: C.dim, fontSize: "10px" }}>{new Date(admin.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
                <div style={{ display: "flex", gap: "8px", flexShrink: 0, flexWrap: "wrap" }}>
                  {activeTab === "pending" && <>{actionBtn("Approve", "#059669", () => act(admin._id, "approve"), busy)}{actionBtn("Reject", "#dc2626", () => act(admin._id, "reject"), busy)}</>}
                  {activeTab === "approved" && actionBtn("Revoke Access", "#d97706", () => act(admin._id, "revoke"), busy)}
                  {actionBtn("Delete", "#dc2626", () => setConfirmDel(admin._id), busy)}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Credentials Table ─────────────────────────────────────────────────────────
function CredentialsTable({ rows, onClear }) {
  const [copied, setCopied] = useState(null);

  const copyCell = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1500);
  };

  const copyAll = () => {
    const header = "Name\tEmail\tRole\tOperator ID\tPassword";
    const body = rows.map(r => `${r.name}\t${r.email}\t${r.role}\t${r.operatorId}\t${r.password}`).join("\n");
    navigator.clipboard.writeText(`${header}\n${body}`);
    setCopied("all");
    setTimeout(() => setCopied(null), 1800);
  };

  const COLS = [
    { key: "name",       label: "Name"        },
    { key: "email",      label: "Email"       },
    { key: "role",       label: "Role"        },
    { key: "operatorId", label: "Operator ID" },
    { key: "password",   label: "Password"    },
  ];

  return (
    <div style={{ marginTop: "24px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px", flexWrap: "wrap", gap: "8px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#059669" }} />
          <span style={{ color: "#059669", fontSize: "12px", fontWeight: 700, letterSpacing: "1.5px", textTransform: "uppercase" }}>
            {rows.length} User{rows.length !== 1 ? "s" : ""} Created — Save credentials now, passwords won't be shown again
          </span>
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <button onClick={copyAll} style={{ padding: "6px 14px", background: "#05966918", border: "1px solid #05966944", borderRadius: "6px", color: "#059669", fontSize: "11px", fontWeight: 700, cursor: "pointer", letterSpacing: "1px" }}>
            {copied === "all" ? "✓ Copied!" : "Copy All"}
          </button>
          <button onClick={onClear} style={{ padding: "6px 14px", background: "none", border: `1px solid ${C.border}`, borderRadius: "6px", color: C.dim, fontSize: "11px", cursor: "pointer" }}>
            Clear
          </button>
        </div>
      </div>
      <div style={{ overflowX: "auto", borderRadius: "10px", border: `1px solid ${C.border}` }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: C.surface }}>
              {COLS.map(col => (
                <th key={col.key} style={{ padding: "10px 14px", textAlign: "left", color: C.muted, fontSize: "10px", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase", borderBottom: `1px solid ${C.border}`, whiteSpace: "nowrap" }}>
                  {col.label}
                </th>
              ))}
              <th style={{ padding: "10px 14px", borderBottom: `1px solid ${C.border}` }} />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => {
              const rm = ROLE_META[row.role] || { label: row.role, color: C.dim };
              return (
                <tr key={i} style={{ background: i % 2 === 0 ? C.inputBg : C.bg, borderBottom: i < rows.length - 1 ? `1px solid ${C.border}` : "none" }}>
                  <td style={{ padding: "10px 14px", color: C.text, fontSize: "13px" }}>{row.name || "—"}</td>
                  <td style={{ padding: "10px 14px", color: C.text, fontSize: "13px" }}>{row.email}</td>
                  <td style={{ padding: "10px 14px" }}>
                    <span style={{ background: rm.color + "22", border: `1px solid ${rm.color}44`, color: rm.color, borderRadius: "5px", padding: "2px 8px", fontSize: "10px", fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase" }}>{rm.label}</span>
                  </td>
                  <td style={{ padding: "10px 14px", color: C.accent, fontSize: "13px", fontFamily: "monospace", fontWeight: 600 }}>{row.operatorId}</td>
                  <td style={{ padding: "10px 14px", color: "#fbbf24", fontSize: "13px", fontFamily: "monospace", fontWeight: 600 }}>{row.password}</td>
                  <td style={{ padding: "10px 14px" }}>
                    <button onClick={() => copyCell(`${row.operatorId} / ${row.password}`, `${i}`)} style={{ padding: "4px 10px", background: "none", border: `1px solid ${C.border}`, borderRadius: "5px", color: C.dim, fontSize: "10px", cursor: "pointer", whiteSpace: "nowrap" }}>
                      {copied === `${i}` ? "✓" : "Copy"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Manage Users Panel ────────────────────────────────────────────────────────
function ManageUsersPanel() {
  const fileInputRef = useRef(null);

  const [file,         setFile]         = useState(null);
  const [uploading,    setUploading]    = useState(false);
  const [uploadResult, setUploadResult] = useState(null);

  const [manualName,   setManualName]   = useState("");
  const [manualEmail,  setManualEmail]  = useState("");
  const [manualRole,   setManualRole]   = useState("");
  const [creating,     setCreating]     = useState(false);
  const [manualResult, setManualResult] = useState(null);

  const [history,        setHistory]        = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [downloading,    setDownloading]    = useState(false);

  const [deletingId,   setDeletingId]   = useState(null);
  const [confirmDelId, setConfirmDelId] = useState(null);
  const [deletingAll,  setDeletingAll]  = useState(false);

  const [sendingEmailId,  setSendingEmailId]  = useState(null);
  const [sendingAllEmail, setSendingAllEmail] = useState(false);
  const [emailResult,     setEmailResult]     = useState(null);

  const [toast,         setToast]         = useState(null);
  const [activeSection, setActiveSection] = useState("manual");

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const res = await axios.get("/user-management/credentials");
      setHistory(res.data.credentials || []);
    } catch {
      showToast("Failed to load credential history.", "error");
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => { loadHistory(); }, [loadHistory]);

  const submitManual = async () => {
    if (!manualEmail || !manualRole) { showToast("Email and role are required.", "error"); return; }
    setCreating(true);
    try {
      const res = await axios.post("/user-management/create", { name: manualName, email: manualEmail, role: manualRole });
      setManualResult(res.data.credentials);
      setManualName(""); setManualEmail(""); setManualRole("");
      showToast("User created successfully.");
      loadHistory();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to create user.", "error");
    } finally {
      setCreating(false);
    }
  };

  const submitExcel = async () => {
    if (!file) { showToast("Please select a file first.", "error"); return; }
    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await axios.post("/user-management/upload", formData, { headers: { "Content-Type": "multipart/form-data" } });
      setUploadResult(res.data);
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      showToast(res.data.message);
      loadHistory();
    } catch (err) {
      showToast(err.response?.data?.message || "Upload failed.", "error");
    } finally {
      setUploading(false);
    }
  };

  const downloadExcel = async () => {
    setDownloading(true);
    try {
      const res = await axios.get("/user-management/credentials/download", { responseType: "blob" });
      const cd       = res.headers["content-disposition"] || "";
      const match    = cd.match(/filename="?([^"]+)"?/);
      const filename = match ? match[1] : "credentials.xlsx";
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a   = document.createElement("a");
      a.href = url; a.download = filename; a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      showToast("Failed to download Excel.", "error");
    } finally {
      setDownloading(false);
    }
  };

  const deleteOne = async (id) => {
    setDeletingId(id);
    try {
      await axios.delete(`/user-management/credentials/${id}`);
      setHistory(prev => prev.filter(r => r._id !== id));
      showToast("Credential record deleted.");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to delete record.", "error");
    } finally {
      setDeletingId(null);
      setConfirmDelId(null);
    }
  };

  const deleteAll = async () => {
    setDeletingAll(true);
    try {
      const res = await axios.delete("/user-management/credentials");
      setHistory([]);
      showToast(res.data.message || "All records deleted.");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to delete records.", "error");
    } finally {
      setDeletingAll(false);
      setConfirmDelId(null);
    }
  };

  const sendEmailOne = async (id) => {
    setSendingEmailId(id);
    try {
      const res = await axios.post(`/user-management/credentials/${id}/send-email`);
      showToast(res.data.message || "Email sent successfully.", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to send email.", "error");
    } finally {
      setSendingEmailId(null);
    }
  };

  const sendEmailAll = async () => {
    setSendingAllEmail(true);
    setEmailResult(null);
    try {
      const res = await axios.post("/user-management/credentials/send-all-emails");
      setEmailResult(res.data);
      showToast(res.data.message || "Bulk email complete.", res.data.failed > 0 ? "error" : "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to send bulk emails.", "error");
    } finally {
      setSendingAllEmail(false);
    }
  };

  const inputSt  = { width: "100%", padding: "11px 14px", borderRadius: "8px", background: C.inputBg, border: `1px solid ${C.border}`, color: C.text, outline: "none", fontSize: "13px", boxSizing: "border-box" };
  const selectSt = { ...inputSt, appearance: "none", cursor: "pointer", color: manualRole ? C.text : C.dim };

  const ConfirmModal = () => {
    if (!confirmDelId) return null;
    const isAll = confirmDelId === "all";
    return (
      <div style={{ position: "fixed", inset: 0, zIndex: 8000, background: "rgba(0,0,0,0.75)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ background: C.surface, border: "1px solid #dc262644", borderRadius: "14px", padding: "32px", maxWidth: "380px", width: "90%", boxShadow: "0 24px 48px rgba(0,0,0,0.6)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "14px" }}>
            <svg width="20" height="20" fill="none" stroke="#dc2626" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span style={{ color: "#f87171", fontWeight: 700, fontSize: "14px", letterSpacing: "1px", textTransform: "uppercase" }}>
              {isAll ? "Delete All Records?" : "Delete This Record?"}
            </span>
          </div>
          <p style={{ color: C.muted, fontSize: "13px", lineHeight: 1.7, margin: "0 0 24px 0" }}>
            {isAll ? "This will permanently remove all credential records visible to you. This cannot be undone." : "This will permanently remove this credential record. This cannot be undone."}
          </p>
          <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
            <button onClick={() => setConfirmDelId(null)} style={{ padding: "8px 20px", background: "none", border: `1px solid ${C.border}`, borderRadius: "7px", color: C.muted, fontSize: "12px", cursor: "pointer" }}>Cancel</button>
            <button onClick={() => isAll ? deleteAll() : deleteOne(confirmDelId)} disabled={isAll ? deletingAll : deletingId === confirmDelId} style={{ padding: "8px 20px", background: "#dc262622", border: "1px solid #dc262655", borderRadius: "7px", color: "#f87171", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}>
              {(isAll ? deletingAll : deletingId === confirmDelId) ? "Deleting..." : "Delete"}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div style={{ position: "relative" }}>
      <ConfirmModal />
      {toast && (
        <div style={{ position: "fixed", top: "20px", left: "50%", transform: "translateX(-50%)", zIndex: 9000, background: toast.type === "error" ? "#7f1d1d" : "#064e3b", border: `1px solid ${toast.type === "error" ? "#dc2626" : "#10b981"}`, borderRadius: "10px", padding: "12px 24px", color: toast.type === "error" ? "#f87171" : "#6ee7b7", fontSize: "13px", fontWeight: 600, letterSpacing: "0.5px", boxShadow: "0 8px 32px rgba(0,0,0,0.4)" }}>
          {toast.msg}
        </div>
      )}

      <div style={{ marginBottom: "28px" }}>
        <h2 style={{ color: C.text, fontSize: "18px", fontWeight: 700, margin: "0 0 6px 0", letterSpacing: "1px" }}>Create User Credentials</h2>
        <p style={{ color: C.dim, fontSize: "12px", margin: 0 }}>Generate Operator IDs and passwords for personnel. All credentials are persisted and survive page refreshes.</p>
      </div>

      <div style={{ display: "flex", gap: "8px", marginBottom: "28px", background: C.surface, padding: "6px", borderRadius: "10px", border: `1px solid ${C.border}`, width: "fit-content" }}>
        {[
          { key: "manual",  label: "Manual Entry", icon: "✏️" },
          { key: "excel",   label: "Excel Upload",  icon: "📊" },
          { key: "history", label: "History",       icon: "🗂️" },
        ].map(s => (
          <button key={s.key} onClick={() => setActiveSection(s.key)} style={{ padding: "8px 20px", borderRadius: "7px", background: activeSection === s.key ? C.accent + "33" : "none", border: `1px solid ${activeSection === s.key ? C.accent : "transparent"}`, color: activeSection === s.key ? C.accent : C.dim, fontSize: "12px", fontWeight: 700, letterSpacing: "1px", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px" }}>
            {s.icon} {s.label}
            {s.key === "history" && history.length > 0 && (
              <span style={{ background: C.accent + "44", color: C.accent, borderRadius: "10px", padding: "1px 7px", fontSize: "10px", fontWeight: 700 }}>{history.length}</span>
            )}
          </button>
        ))}
      </div>

      {/* ── Manual Entry ── */}
      {activeSection === "manual" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px", alignItems: "start" }}>
          <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: "12px", padding: "24px" }}>
            <div style={{ color: C.text, fontSize: "13px", fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <svg width="14" height="14" fill="none" stroke={C.accent} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
              New Personnel
            </div>
            <div style={{ marginBottom: "14px" }}>
              <label style={{ color: C.muted, fontSize: "11px", fontWeight: 600, letterSpacing: "1px", textTransform: "uppercase", display: "block", marginBottom: "6px" }}>Role *</label>
              <div style={{ position: "relative" }}>
                <select style={selectSt} value={manualRole} onChange={e => setManualRole(e.target.value)} onFocus={e => e.target.style.borderColor = C.accent} onBlur={e => e.target.style.borderColor = C.border}>
                  <option value="" style={{ background: C.inputBg }}>Select role...</option>
                  <option value="cadet"       style={{ background: C.inputBg }}>Cadet</option>
                  <option value="army_men"    style={{ background: C.inputBg }}>Army Men</option>
                  <option value="ptsd_victim" style={{ background: C.inputBg }}>PTSD Victim</option>
                </select>
                <div style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                  <svg width="12" height="12" fill="none" stroke={C.dim} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                </div>
              </div>
            </div>
            <div style={{ marginBottom: "14px" }}>
              <label style={{ color: C.muted, fontSize: "11px", fontWeight: 600, letterSpacing: "1px", textTransform: "uppercase", display: "block", marginBottom: "6px" }}>Full Name <span style={{ color: C.dim }}>(optional)</span></label>
              <input style={inputSt} placeholder="e.g. Rajan Mehta" value={manualName} onChange={e => setManualName(e.target.value)} onFocus={e => e.target.style.borderColor = C.accent} onBlur={e => e.target.style.borderColor = C.border} />
            </div>
            <div style={{ marginBottom: "22px" }}>
              <label style={{ color: C.muted, fontSize: "11px", fontWeight: 600, letterSpacing: "1px", textTransform: "uppercase", display: "block", marginBottom: "6px" }}>Email *</label>
              <input style={inputSt} placeholder="personnel@example.com" value={manualEmail} onChange={e => setManualEmail(e.target.value)} onKeyDown={e => e.key === "Enter" && submitManual()} onFocus={e => e.target.style.borderColor = C.accent} onBlur={e => e.target.style.borderColor = C.border} />
            </div>
            <button onClick={submitManual} disabled={creating} style={{ width: "100%", padding: "12px", background: "linear-gradient(to right, #059669, #047857)", border: "none", borderRadius: "8px", color: "white", fontSize: "12px", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase", cursor: creating ? "not-allowed" : "pointer", opacity: creating ? 0.7 : 1 }}>
              {creating ? "CREATING..." : "GENERATE CREDENTIALS →"}
            </button>
          </div>
          <div>
            {manualResult ? (
              <div style={{ background: C.surface, border: "1px solid #05966933", borderRadius: "12px", padding: "24px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "20px" }}>
                  <svg width="16" height="16" fill="none" stroke="#059669" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                  <span style={{ color: "#059669", fontSize: "12px", fontWeight: 700, letterSpacing: "1.5px", textTransform: "uppercase" }}>Credentials Generated</span>
                </div>
                {[
                  { label: "Name",        value: manualResult.name || "—" },
                  { label: "Email",       value: manualResult.email },
                  { label: "Role",        value: manualResult.role },
                  { label: "Operator ID", value: manualResult.operatorId, mono: true, color: C.accent },
                  { label: "Password",    value: manualResult.password,   mono: true, color: "#fbbf24" },
                ].map(field => (
                  <div key={field.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: `1px solid ${C.border}` }}>
                    <span style={{ color: C.muted, fontSize: "12px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "1px" }}>{field.label}</span>
                    <span style={{ color: field.color || C.text, fontSize: "13px", fontFamily: field.mono ? "monospace" : "inherit", fontWeight: field.mono ? 700 : 400 }}>{field.value}</span>
                  </div>
                ))}
                <div style={{ marginTop: "16px", padding: "10px 14px", background: "rgba(217,119,6,0.08)", border: "1px solid rgba(217,119,6,0.25)", borderRadius: "8px", display: "flex", gap: "8px", alignItems: "flex-start" }}>
                  <svg width="14" height="14" fill="none" stroke="#d97706" viewBox="0 0 24 24" style={{ marginTop: "1px", flexShrink: 0 }}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  <span style={{ color: "#d97706", fontSize: "11px", lineHeight: 1.6 }}>Credentials saved — find them in the History tab or download as Excel.</span>
                </div>
                <button onClick={() => setManualResult(null)} style={{ marginTop: "14px", width: "100%", padding: "8px", background: "none", border: `1px solid ${C.border}`, borderRadius: "7px", color: C.dim, fontSize: "11px", cursor: "pointer" }}>
                  Clear & Create Another
                </button>
              </div>
            ) : (
              <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: "12px", padding: "32px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "12px", minHeight: "200px" }}>
                <svg width="32" height="32" fill="none" stroke={C.dim} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" /></svg>
                <span style={{ color: C.dim, fontSize: "12px", textAlign: "center" }}>Generated credentials will appear here</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Excel Upload ── */}
      {activeSection === "excel" && (
        <div>
          <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: "12px", padding: "20px 24px", marginBottom: "20px" }}>
            <div style={{ color: C.text, fontSize: "13px", fontWeight: 700, marginBottom: "12px" }}>Excel Format Requirements</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px" }}>
              {[
                { col: "name",  desc: "Full name (optional)",          example: "Rajan Mehta" },
                { col: "email", desc: "Email address (required)",       example: "r.mehta@army.in" },
                { col: "role",  desc: "cadet / army_men / ptsd_victim", example: "cadet" },
              ].map(f => (
                <div key={f.col} style={{ background: C.inputBg, border: `1px solid ${C.border}`, borderRadius: "8px", padding: "12px" }}>
                  <div style={{ color: C.accent, fontSize: "12px", fontWeight: 700, fontFamily: "monospace", marginBottom: "4px" }}>{f.col}</div>
                  <div style={{ color: C.muted, fontSize: "11px", marginBottom: "6px" }}>{f.desc}</div>
                  <div style={{ color: C.dim, fontSize: "10px", fontFamily: "monospace", background: C.bg, padding: "3px 7px", borderRadius: "4px" }}>e.g. {f.example}</div>
                </div>
              ))}
            </div>
          </div>
          <div onClick={() => fileInputRef.current?.click()} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) setFile(f); }} style={{ border: `2px dashed ${file ? C.accent : C.border}`, borderRadius: "12px", padding: "40px", textAlign: "center", cursor: "pointer", background: file ? C.accent + "08" : "transparent", transition: "all 0.2s", marginBottom: "16px" }}>
            <input ref={fileInputRef} type="file" accept=".xlsx,.xls" style={{ display: "none" }} onChange={e => setFile(e.target.files[0] || null)} />
            <svg width="32" height="32" fill="none" stroke={file ? C.accent : C.dim} viewBox="0 0 24 24" style={{ margin: "0 auto 12px" }}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
            {file ? (
              <div><div style={{ color: C.accent, fontSize: "14px", fontWeight: 700, marginBottom: "4px" }}>{file.name}</div><div style={{ color: C.muted, fontSize: "11px" }}>{(file.size / 1024).toFixed(1)} KB — Click to change</div></div>
            ) : (
              <div><div style={{ color: C.text, fontSize: "14px", marginBottom: "4px" }}>Drop your Excel file here</div><div style={{ color: C.dim, fontSize: "11px" }}>or click to browse — .xlsx / .xls only</div></div>
            )}
          </div>
          <button onClick={submitExcel} disabled={uploading || !file} style={{ padding: "12px 32px", background: "linear-gradient(to right, #1d4ed8, #1e40af)", border: "none", borderRadius: "8px", color: "white", fontSize: "12px", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase", cursor: (uploading || !file) ? "not-allowed" : "pointer", opacity: (uploading || !file) ? 0.6 : 1 }}>
            {uploading ? "PROCESSING..." : "UPLOAD & CREATE USERS →"}
          </button>
          {uploadResult && (
            <div style={{ marginTop: "24px" }}>
              <div style={{ display: "flex", gap: "12px", marginBottom: "16px", flexWrap: "wrap", alignItems: "center" }}>
                <div style={{ background: "#05966918", border: "1px solid #05966933", borderRadius: "8px", padding: "10px 18px", display: "flex", gap: "8px", alignItems: "center" }}>
                  <span style={{ color: "#059669", fontSize: "20px", fontWeight: 700 }}>{uploadResult.created?.length || 0}</span>
                  <span style={{ color: "#059669", fontSize: "11px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "1px" }}>Created</span>
                </div>
                {uploadResult.failed?.length > 0 && (
                  <div style={{ background: "#dc262618", border: "1px solid #dc262633", borderRadius: "8px", padding: "10px 18px", display: "flex", gap: "8px", alignItems: "center" }}>
                    <span style={{ color: "#dc2626", fontSize: "20px", fontWeight: 700 }}>{uploadResult.failed.length}</span>
                    <span style={{ color: "#dc2626", fontSize: "11px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "1px" }}>Failed</span>
                  </div>
                )}
                <span style={{ color: "#d97706", fontSize: "11px", marginLeft: "auto" }}>Credentials saved — view in History tab</span>
              </div>
              {uploadResult.created?.length > 0 && <CredentialsTable rows={uploadResult.created} onClear={() => setUploadResult(null)} />}
              {uploadResult.failed?.length > 0 && (
                <div style={{ marginTop: "20px" }}>
                  <div style={{ color: "#dc2626", fontSize: "12px", fontWeight: 700, letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "10px" }}>Failed Rows</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    {uploadResult.failed.map((f, i) => (
                      <div key={i} style={{ background: C.inputBg, border: "1px solid #dc262633", borderRadius: "8px", padding: "10px 14px", display: "flex", gap: "16px", alignItems: "center", fontSize: "12px" }}>
                        <span style={{ color: "#dc2626", fontWeight: 700, flexShrink: 0 }}>Row {f.row}</span>
                        <span style={{ color: C.muted }}>{f.email || "—"}</span>
                        <span style={{ color: "#f87171", flex: 1 }}>{f.reason}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── History Tab ── */}
      {activeSection === "history" && (
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
            <div>
              <div style={{ color: C.text, fontSize: "14px", fontWeight: 700, marginBottom: "4px" }}>Credential History</div>
              <div style={{ color: C.dim, fontSize: "12px" }}>{loadingHistory ? "Loading..." : `${history.length} record${history.length !== 1 ? "s" : ""} found`}</div>
            </div>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button onClick={loadHistory} disabled={loadingHistory} style={{ padding: "9px 16px", background: "none", border: `1px solid ${C.border}`, borderRadius: "8px", color: C.muted, fontSize: "11px", fontWeight: 700, letterSpacing: "1px", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px" }}>
                <svg width="13" height="13" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                Refresh
              </button>
              <button onClick={downloadExcel} disabled={downloading || history.length === 0} style={{ padding: "9px 16px", background: "linear-gradient(to right, #059669, #047857)", border: "none", borderRadius: "8px", color: "white", fontSize: "11px", fontWeight: 700, letterSpacing: "1px", cursor: (downloading || history.length === 0) ? "not-allowed" : "pointer", opacity: (downloading || history.length === 0) ? 0.6 : 1, display: "flex", alignItems: "center", gap: "6px" }}>
                <svg width="13" height="13" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                {downloading ? "Downloading..." : "Download Excel"}
              </button>
              {history.length > 0 && (
                <button onClick={sendEmailAll} disabled={sendingAllEmail} style={{ padding: "9px 16px", background: sendingAllEmail ? "none" : "linear-gradient(to right, #7c3aed, #6d28d9)", border: sendingAllEmail ? `1px solid ${C.border}` : "none", borderRadius: "8px", color: sendingAllEmail ? C.dim : "white", fontSize: "11px", fontWeight: 700, letterSpacing: "1px", cursor: sendingAllEmail ? "not-allowed" : "pointer", opacity: sendingAllEmail ? 0.6 : 1, display: "flex", alignItems: "center", gap: "6px" }}>
                  <svg width="13" height="13" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                  {sendingAllEmail ? "Sending..." : `Email All (${history.length})`}
                </button>
              )}
              {history.length > 0 && (
                <button onClick={() => setConfirmDelId("all")} style={{ padding: "9px 16px", background: "#dc262618", border: "1px solid #dc262644", borderRadius: "8px", color: "#f87171", fontSize: "11px", fontWeight: 700, letterSpacing: "1px", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px" }}>
                  <svg width="13" height="13" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  Delete All
                </button>
              )}
            </div>
          </div>

          {emailResult && (
            <div style={{ marginBottom: "16px", background: emailResult.failed > 0 ? "#7f1d1d22" : "#064e3b22", border: `1px solid ${emailResult.failed > 0 ? "#dc262644" : "#05966644"}`, borderRadius: "10px", padding: "14px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                <svg width="16" height="16" fill="none" stroke={emailResult.failed > 0 ? "#f87171" : "#6ee7b7"} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                <span style={{ color: emailResult.failed > 0 ? "#fca5a5" : "#6ee7b7", fontSize: "12px", fontWeight: 700 }}>
                  {emailResult.sent} sent successfully{emailResult.failed > 0 && `, ${emailResult.failed} failed`}
                </span>
                {emailResult.errors?.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                    {emailResult.errors.map((e, i) => (
                      <span key={i} style={{ background: "#dc262622", border: "1px solid #dc262644", borderRadius: "5px", padding: "2px 8px", color: "#f87171", fontSize: "10px" }}>{e.email}: {e.reason}</span>
                    ))}
                  </div>
                )}
              </div>
              <button onClick={() => setEmailResult(null)} style={{ background: "none", border: "none", color: C.dim, cursor: "pointer", fontSize: "16px", lineHeight: 1 }}>×</button>
            </div>
          )}

          {loadingHistory ? (
            <div style={{ textAlign: "center", padding: "48px 0", color: C.dim, fontSize: "13px", letterSpacing: "2px" }}>LOADING...</div>
          ) : history.length === 0 ? (
            <div style={{ textAlign: "center", padding: "48px 0" }}><div style={{ color: C.dim, fontSize: "13px" }}>No credentials generated yet.</div></div>
          ) : (
            <div style={{ overflowX: "auto", borderRadius: "10px", border: `1px solid ${C.border}` }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: C.surface }}>
                    {["Name", "Email", "Role", "Operator ID", "Password", "Source", "Created By", "Date", "Actions"].map((col, i) => (
                      <th key={i} style={{ padding: "10px 14px", textAlign: "left", color: C.muted, fontSize: "10px", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase", borderBottom: `1px solid ${C.border}`, whiteSpace: "nowrap" }}>{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {history.map((row, i) => {
                    const rm  = ROLE_META[row.role]                || { label: row.role,          color: C.dim };
                    const atm = ADMIN_TYPE_META[row.createdByType] || { label: row.createdByType, color: C.dim };
                    const isDeleting     = deletingId === row._id;
                    const isSendingEmail = sendingEmailId === row._id;
                    return (
                      <tr key={row._id} style={{ background: i % 2 === 0 ? C.inputBg : C.bg, borderBottom: i < history.length - 1 ? `1px solid ${C.border}` : "none", opacity: isDeleting ? 0.5 : 1, transition: "opacity 0.2s" }}>
                        <td style={{ padding: "10px 14px", color: C.text,   fontSize: "12px" }}>{row.name || "—"}</td>
                        <td style={{ padding: "10px 14px", color: C.text,   fontSize: "12px" }}>{row.email}</td>
                        <td style={{ padding: "10px 14px" }}>
                          <span style={{ background: rm.color + "22", border: `1px solid ${rm.color}44`, color: rm.color, borderRadius: "5px", padding: "2px 8px", fontSize: "10px", fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase" }}>{rm.label}</span>
                        </td>
                        <td style={{ padding: "10px 14px", color: C.accent,  fontSize: "12px", fontFamily: "monospace", fontWeight: 600 }}>{row.operatorId}</td>
                        <td style={{ padding: "10px 14px", color: "#fbbf24", fontSize: "12px", fontFamily: "monospace", fontWeight: 600 }}>{row.password}</td>
                        <td style={{ padding: "10px 14px" }}>
                          <span style={{ background: C.surface, border: `1px solid ${C.border}`, color: C.muted, borderRadius: "5px", padding: "2px 8px", fontSize: "10px", fontWeight: 600, letterSpacing: "1px", textTransform: "uppercase" }}>{row.source}</span>
                        </td>
                        <td style={{ padding: "10px 14px" }}>
                          <span style={{ background: atm.color + "18", border: `1px solid ${atm.color}33`, color: atm.color, borderRadius: "5px", padding: "2px 8px", fontSize: "10px", fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase" }}>{atm.label}</span>
                        </td>
                        <td style={{ padding: "10px 14px", color: C.dim, fontSize: "11px", whiteSpace: "nowrap" }}>{new Date(row.createdAt).toLocaleString()}</td>
                        <td style={{ padding: "10px 14px" }}>
                          <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                            <button onClick={() => sendEmailOne(row._id)} disabled={isSendingEmail || isDeleting} title={`Send credentials to ${row.email}`} style={{ padding: "5px 10px", background: isSendingEmail ? "none" : "#7c3aed14", border: `1px solid ${isSendingEmail ? C.border : "#7c3aed44"}`, borderRadius: "6px", color: isSendingEmail ? C.dim : "#a78bfa", fontSize: "11px", cursor: (isSendingEmail || isDeleting) ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: "4px", opacity: (isSendingEmail || isDeleting) ? 0.5 : 1, whiteSpace: "nowrap" }}>
                              <svg width="11" height="11" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                              {isSendingEmail ? "Sending" : "Email"}
                            </button>
                            <button onClick={() => setConfirmDelId(row._id)} disabled={isDeleting || isSendingEmail} title="Delete record" style={{ padding: "5px 10px", background: "#dc262614", border: "1px solid #dc262633", borderRadius: "6px", color: "#f87171", fontSize: "11px", cursor: (isDeleting || isSendingEmail) ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: "4px", opacity: (isDeleting || isSendingEmail) ? 0.5 : 1 }}>
                              <svg width="11" height="11" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                              {isDeleting ? "..." : "Del"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main Dashboard ────────────────────────────────────────────────────────────
export default function Dashboard() {
  const nav = useNavigate();
  const [users,        setUsers]        = useState([]);
  const [adminType,    setAdminType]    = useState("");
  const [scopeLabel,   setScopeLabel]   = useState("");
  const [search,       setSearch]       = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [userData,     setUserData]     = useState(null);
  const [activeModule, setActiveModule] = useState("baeReports");
  const [topTab,       setTopTab]       = useState("users");
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingData,  setLoadingData]  = useState(false);
  const [lightboxImg,  setLightboxImg]  = useState(null);
  const [error,        setError]        = useState("");
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    (async () => {
      try {
        const res = await axios.get("/dashboard/users");
        setUsers(res.data.users);
        setAdminType(res.data.adminType || "");
        setScopeLabel(res.data.scopeLabel || "");
        if (res.data.adminType === "super_admin") {
          try { const sa = await axios.get("/super-admin/admins"); setPendingCount(sa.data.pending?.length || 0); } catch { /* non-critical */ }
        }
      } catch { setError("Failed to load users."); }
      finally { setLoadingUsers(false); }
    })();
  }, []);

  const selectUser = async (user) => {
    setSelectedUser(user); setUserData(null); setActiveModule("baeReports"); setError(""); setLoadingData(true);
    try { const res = await axios.get(`/dashboard/users/${user._id}`); setUserData(res.data); }
    catch (err) { setError(err.response?.status === 403 ? "Access denied. You are not authorized to view this user's data." : "Failed to load user data."); }
    finally { setLoadingData(false); }
  };

  const logout = () => { localStorage.removeItem("token"); nav("/login"); };

  const filteredUsers = users.filter(u =>
    u.operatorId?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  const moduleCount = (key) => userData?.[key]?.length || 0;
  const isSuperAdmin = adminType === "super_admin";

  const navTabs = [
    { key: "users",  label: "Users",        badge: null },
    { key: "create", label: "Create Users", badge: null },
    ...(isSuperAdmin ? [{ key: "manage", label: "Manage Admins", badge: pendingCount > 0 ? pendingCount : null }] : []),
  ];

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "system-ui, -apple-system, sans-serif", display: "flex", flexDirection: "column" }}>
      <ImageLightbox src={lightboxImg} onClose={() => setLightboxImg(null)} />

      {/* Top bar */}
      <div style={{ background: C.surface, borderBottom: `1px solid ${C.border}`, padding: "0 28px", height: "56px", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <svg width="22" height="22" fill="none" stroke={C.accent} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
            <span style={{ color: C.text, fontWeight: 700, fontSize: "16px", letterSpacing: "3px", fontStyle: "italic" }}>NEURO Z</span>
          </div>
          <div style={{ display: "flex", gap: "2px", marginLeft: "8px" }}>
            {navTabs.map(tab => (
              <button key={tab.key} onClick={() => setTopTab(tab.key)} style={{ padding: "6px 16px", background: topTab === tab.key ? C.accent + "22" : "none", border: `1px solid ${topTab === tab.key ? C.accent : "transparent"}`, borderRadius: "7px", color: topTab === tab.key ? C.accent : C.dim, fontSize: "11px", fontWeight: 700, letterSpacing: "1.5px", textTransform: "uppercase", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px" }}>
                {tab.label}
                {tab.badge && <span style={{ background: "#d97706", color: "white", borderRadius: "10px", padding: "1px 7px", fontSize: "9px", fontWeight: 700 }}>{tab.badge}</span>}
              </button>
            ))}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          {adminType && (() => { const meta = ADMIN_TYPE_META[adminType] || { label: adminType, color: C.accent }; return <span style={{ background: meta.color + "22", border: `1px solid ${meta.color}44`, color: meta.color, borderRadius: "6px", padding: "4px 12px", fontSize: "10px", fontWeight: 700, letterSpacing: "1.5px", textTransform: "uppercase" }}>{meta.label}</span>; })()}
          <button onClick={logout} style={{ background: "none", border: `1px solid ${C.border}`, borderRadius: "7px", color: C.muted, fontSize: "11px", letterSpacing: "2px", textTransform: "uppercase", padding: "6px 16px", cursor: "pointer" }}>Logout</button>
        </div>
      </div>

      {topTab === "manage" && isSuperAdmin && (
        <div style={{ flex: 1, overflowY: "auto", padding: "32px" }}><ManageAdminsPanel /></div>
      )}

      {topTab === "create" && (
        <div style={{ flex: 1, overflowY: "auto", padding: "32px" }}><ManageUsersPanel /></div>
      )}

      {topTab === "users" && (
        <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
          {/* Sidebar */}
          <div style={{ width: "280px", flexShrink: 0, borderRight: `1px solid ${C.border}`, display: "flex", flexDirection: "column", background: C.surface }}>
            <div style={{ padding: "16px", borderBottom: `1px solid ${C.border}` }}>
              <div style={{ position: "relative" }}>
                <svg width="15" height="15" fill="none" stroke={C.dim} viewBox="0 0 24 24" style={{ position: "absolute", left: "11px", top: "50%", transform: "translateY(-50%)" }}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                <input style={{ width: "100%", padding: "9px 12px 9px 34px", background: C.inputBg, border: `1px solid ${C.border}`, borderRadius: "8px", color: C.text, fontSize: "13px", outline: "none", boxSizing: "border-box" }} placeholder="Search operator..." value={search} onChange={e => setSearch(e.target.value)} onFocus={e => e.target.style.borderColor = C.accent} onBlur={e => e.target.style.borderColor = C.border} />
              </div>
            </div>
            <div style={{ flex: 1, overflowY: "auto" }}>
              {loadingUsers ? (
                <div style={{ color: C.dim, fontSize: "12px", textAlign: "center", padding: "24px" }}>Loading users...</div>
              ) : filteredUsers.length === 0 ? (
                <div style={{ color: C.dim, fontSize: "12px", textAlign: "center", padding: "24px" }}>No users found.</div>
              ) : filteredUsers.map(u => {
                const roleMeta = ROLE_META[u.role] || { label: u.role, color: C.dim };
                return (
                  <div key={u._id} onClick={() => selectUser(u)} style={{ padding: "14px 16px", borderBottom: `1px solid ${C.border}`, cursor: "pointer", background: selectedUser?._id === u._id ? C.accent + "18" : "transparent", borderLeft: selectedUser?._id === u._id ? `3px solid ${C.accent}` : "3px solid transparent", transition: "all 0.15s" }} onMouseEnter={e => { if (selectedUser?._id !== u._id) e.currentTarget.style.background = "#ffffff08"; }} onMouseLeave={e => { if (selectedUser?._id !== u._id) e.currentTarget.style.background = "transparent"; }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: C.accent + "33", border: `1px solid ${C.accent}55`, display: "flex", alignItems: "center", justifyContent: "center", color: C.accent, fontSize: "13px", fontWeight: 700, flexShrink: 0 }}>{u.operatorId?.[0]?.toUpperCase() || "?"}</div>
                      <div style={{ overflow: "hidden", flex: 1 }}>
                        <div style={{ color: C.text, fontSize: "13px", fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{u.operatorId}</div>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "3px" }}>
                          <span style={{ background: roleMeta.color + "22", border: `1px solid ${roleMeta.color}44`, color: roleMeta.color, borderRadius: "4px", padding: "1px 6px", fontSize: "9px", fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase", flexShrink: 0 }}>{roleMeta.label}</span>
                          <div style={{ color: C.dim, fontSize: "10px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{u.email}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Main panel */}
          <div style={{ flex: 1, overflowY: "auto", padding: "28px" }}>
            {!loadingUsers && adminType && scopeLabel && <ScopeBanner adminType={adminType} scopeLabel={scopeLabel} />}
            {error && <div style={{ padding: "12px 16px", background: "rgba(127,29,29,0.3)", border: "1px solid rgba(185,28,28,0.4)", borderRadius: "8px", color: "#f87171", fontSize: "13px", marginBottom: "20px" }}>{error}</div>}

            {!selectedUser && (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "60vh", gap: "16px" }}>
                <svg width="48" height="48" fill="none" stroke={C.dim} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                <span style={{ color: C.dim, fontSize: "14px", letterSpacing: "1px" }}>Select a user to view their data</span>
              </div>
            )}

            {selectedUser && loadingData && (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "60vh" }}>
                <span style={{ color: C.muted, fontSize: "13px", letterSpacing: "2px" }}>LOADING DATA...</span>
              </div>
            )}

            {selectedUser && userData && !loadingData && (
              <>
                <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: "12px", padding: "20px 24px", marginBottom: "24px", display: "flex", alignItems: "center", gap: "16px" }}>
                  <div style={{ width: "48px", height: "48px", borderRadius: "50%", background: C.accent + "33", border: `1px solid ${C.accent}66`, display: "flex", alignItems: "center", justifyContent: "center", color: C.accent, fontSize: "20px", fontWeight: 700, flexShrink: 0 }}>{userData.user.operatorId?.[0]?.toUpperCase()}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ color: C.text, fontSize: "16px", fontWeight: 700 }}>{userData.user.operatorId}</div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "4px" }}>
                      <div style={{ color: C.dim, fontSize: "12px" }}>{userData.user.email}</div>
                      {userData.user.role && (() => { const rm = ROLE_META[userData.user.role] || { label: userData.user.role, color: C.dim }; return <span style={{ background: rm.color + "22", border: `1px solid ${rm.color}44`, color: rm.color, borderRadius: "5px", padding: "2px 8px", fontSize: "10px", fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase" }}>{rm.label}</span>; })()}
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "8px", marginBottom: "24px", flexWrap: "wrap" }}>
                  {Object.entries(MODULE_META).map(([key, meta]) => (
                    <button key={key} onClick={() => setActiveModule(key)} style={{ padding: "8px 16px", borderRadius: "8px", border: `1px solid ${activeModule === key ? meta.color : C.border}`, background: activeModule === key ? meta.color + "22" : "transparent", color: activeModule === key ? meta.color : C.muted, fontSize: "12px", fontWeight: 600, letterSpacing: "1px", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px", transition: "all 0.15s" }}>
                      {meta.label}
                      <span style={{ background: activeModule === key ? meta.color : C.border, color: activeModule === key ? "white" : C.dim, borderRadius: "10px", padding: "1px 7px", fontSize: "10px" }}>{moduleCount(key)}</span>
                    </button>
                  ))}
                </div>

                {activeModule === "baeReports"  && <BAEDetail  records={userData.baeReports}  onImage={setLightboxImg} />}
                {activeModule === "cbdtReports" && <CBDTDetail records={userData.cbdtReports} onImage={setLightboxImg} />}
                {activeModule === "emaResults"  && <EMADetail  records={userData.emaResults}  />}
                {activeModule === "miReports"   && <MIDetail   records={userData.miReports}   />}
                {activeModule === "ocResults"   && <OCDetail   records={userData.ocResults}   />}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}