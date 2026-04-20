import { useState, useRef } from "react";
import { axiosInstance } from "../configs/axios";
import { Presentation, Sparkles, Download, RefreshCw, ChevronDown, ChevronUp, Image, Palette, Hash, CheckCircle, AlertCircle, Loader2 } from "lucide-react";

// ── Phases shown during generation ──────────────────────────────────────────
const PHASES = [
  { icon: "🧠", label: "Analyzing your topic…",        pct: 22 },
  { icon: "📝", label: "Creating slide structure…",     pct: 50 },
  { icon: "🎨", label: "Fetching images & design…",    pct: 75 },
  { icon: "📦", label: "Building presentation file…",  pct: 95 },
];

const THEMES = [
  { id: "modern",  label: "Modern",  color: "#3B82F6" },
  { id: "dark",    label: "Dark",    color: "#A78BFA" },
  { id: "minimal", label: "Minimal", color: "#111827" },
  { id: "classic", label: "Classic", color: "#F59E0B" },
];

export default function PPTMaker() {
  const [prompt, setPrompt]           = useState("");
  const [slideCount, setSlideCount]   = useState(8);
  const [theme, setTheme]             = useState("modern");
  const [includeImages, setIncludeImages] = useState(true);
  const [showAdvanced, setShowAdvanced]   = useState(false);

  const [isGenerating, setIsGenerating] = useState(false);
  const [phase, setPhase]               = useState(0);
  const [progress, setProgress]         = useState(0);

  const [result, setResult]   = useState(null);
  const [error, setError]     = useState(null);
  const [history, setHistory] = useState([]);

  const phaseTimerRef = useRef(null);

  // ── Animated phase ticker ─────────────────────────────────────────────────
  function startPhaseAnimation() {
    let p = 0;
    setPhase(0);
    setProgress(0);
    phaseTimerRef.current = setInterval(() => {
      p += 1;
      setProgress(p);
      const currentPhase = PHASES.findIndex((ph, i) =>
        p < (PHASES[i + 1]?.pct ?? 100)
      );
      setPhase(Math.max(0, currentPhase));
      if (p >= 95) clearInterval(phaseTimerRef.current);
    }, 260);
  }

  function stopPhaseAnimation(finalPct = 100) {
    clearInterval(phaseTimerRef.current);
    setProgress(finalPct);
  }

  // ── Generate ──────────────────────────────────────────────────────────────
  async function handleGenerate(e) {
    e.preventDefault();
    if (!prompt.trim()) return;
    setError(null);
    setResult(null);
    setIsGenerating(true);
    startPhaseAnimation();

    try {
      const { data } = await axiosInstance.post("/ppt/generate", {
        prompt: prompt.trim(),
        slideCount,
        theme,
        includeImages,
      });
      stopPhaseAnimation(100);
      setResult(data);
      setHistory(prev => [data, ...prev].slice(0, 5));
    } catch (err) {
      stopPhaseAnimation(0);
      setError(err?.response?.data?.error || "Generation failed. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  }

  function handleDownload(url, fileName) {
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function handleRegenerate() {
    setResult(null);
    setError(null);
  }

  // ── Layout icons for preview ──────────────────────────────────────────────
  function layoutBadge(layout) {
    const map = { title: "🏠", "title-content": "📋", "two-column": "⚡", conclusion: "✅" };
    return map[layout] || "📄";
  }

  const selectedTheme = THEMES.find(t => t.id === theme);

  return (
    <div style={styles.page}>
      {/* ── Header ── */}
      <div style={styles.header}>
        <div style={styles.headerIcon}>
          <Presentation size={28} color="#fff" />
        </div>
        <div>
          <h1 style={styles.headerTitle}>AI Presentation Maker</h1>
          <p style={styles.headerSub}>Describe your topic → get a polished .pptx in seconds</p>
        </div>
      </div>

      <div style={styles.grid}>
        {/* ── Left: Form ── */}
        <div style={styles.card}>
          <form onSubmit={handleGenerate}>
            {/* Prompt */}
            <label style={styles.label}>What's your presentation about?</label>
            <textarea
              id="ppt-prompt"
              style={styles.textarea}
              placeholder='e.g. "Introduction to Machine Learning", "Climate Change Effects", "Q4 Marketing Strategy"…'
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              maxLength={600}
              rows={4}
              disabled={isGenerating}
            />
            <div style={styles.charCount}>{prompt.length}/600</div>

            {/* Advanced toggle */}
            <button
              type="button"
              style={styles.advancedToggle}
              onClick={() => setShowAdvanced(v => !v)}
            >
              {showAdvanced ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              Advanced Options
            </button>

            {showAdvanced && (
              <div style={styles.advancedPanel}>
                {/* Slide count */}
                <div style={styles.optionRow}>
                  <Hash size={15} color="#94a3b8" />
                  <label style={styles.optLabel}>Slides</label>
                  <input
                    id="slide-count"
                    type="number"
                    min={5} max={15}
                    value={slideCount}
                    onChange={e => setSlideCount(Number(e.target.value))}
                    style={styles.numInput}
                    disabled={isGenerating}
                  />
                </div>

                {/* Theme */}
                <div style={styles.optionRow}>
                  <Palette size={15} color="#94a3b8" />
                  <label style={styles.optLabel}>Theme</label>
                  <div style={styles.themeRow}>
                    {THEMES.map(t => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTheme(t.id)}
                        style={{
                          ...styles.themePill,
                          background: theme === t.id ? t.color : "rgba(255,255,255,0.06)",
                          color: theme === t.id ? "#fff" : "#94a3b8",
                          border: `1.5px solid ${theme === t.id ? t.color : "rgba(255,255,255,0.1)"}`,
                        }}
                        disabled={isGenerating}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Include images */}
                <div style={styles.optionRow}>
                  <Image size={15} color="#94a3b8" />
                  <label style={styles.optLabel}>Include slide images</label>
                  <button
                    type="button"
                    onClick={() => setIncludeImages(v => !v)}
                    style={{
                      ...styles.toggle,
                      background: includeImages ? "#3B82F6" : "rgba(255,255,255,0.1)",
                    }}
                    disabled={isGenerating}
                  >
                    <span style={{
                      ...styles.toggleKnob,
                      transform: includeImages ? "translateX(20px)" : "translateX(2px)",
                    }} />
                  </button>
                </div>
              </div>
            )}

            {/* Error */}
            {error && (
              <div style={styles.errorBox}>
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            {/* Generate button */}
            <button
              id="generate-ppt-btn"
              type="submit"
              style={{
                ...styles.generateBtn,
                opacity: (isGenerating || !prompt.trim()) ? 0.6 : 1,
                cursor: (isGenerating || !prompt.trim()) ? "not-allowed" : "pointer",
              }}
              disabled={isGenerating || !prompt.trim()}
            >
              {isGenerating ? (
                <><Loader2 size={18} style={{ animation: "spin 1s linear infinite" }} /> Generating…</>
              ) : (
                <><Sparkles size={18} /> Generate Presentation</>
              )}
            </button>
          </form>

          {/* ── Progress ── */}
          {isGenerating && (
            <div style={styles.progressCard}>
              <div style={styles.progressPhase}>
                <span style={styles.phaseIcon}>{PHASES[phase].icon}</span>
                <span style={styles.phaseLabel}>{PHASES[phase].label}</span>
              </div>
              <div style={styles.progressBar}>
                <div style={{ ...styles.progressFill, width: `${progress}%` }} />
              </div>
              <div style={styles.progressPct}>{progress}%</div>
            </div>
          )}
        </div>

        {/* ── Right: Result / History ── */}
        <div style={styles.rightCol}>
          {result ? (
            <div style={styles.resultCard}>
              <div style={styles.successHeader}>
                <CheckCircle size={22} color="#22c55e" />
                <span style={styles.successTitle}>Presentation Ready!</span>
              </div>

              <div style={styles.resultMeta}>
                <h2 style={styles.resultTitle}>{result.title}</h2>
                {result.subtitle && <p style={styles.resultSubtitle}>{result.subtitle}</p>}
                <div style={styles.metaRow}>
                  <span style={styles.metaBadge}>📊 {result.slideCount} slides</span>
                  <span style={styles.metaBadge} title={selectedTheme?.label}>
                    <span style={{ display: "inline-block", width: 10, height: 10, borderRadius: "50%", background: selectedTheme?.color, marginRight: 4 }} />
                    {result.theme}
                  </span>
                  <span style={styles.metaBadge}>💾 {result.fileSize}</span>
                </div>
              </div>

              {/* Slide previews */}
              {result.previewSlides?.length > 0 && (
                <div>
                  <p style={styles.previewLabel}>Preview (first {result.previewSlides.length} slides)</p>
                  <div style={styles.previewRow}>
                    {result.previewSlides.map((s, i) => (
                      <div key={i} style={styles.previewSlide}>
                        <div style={styles.previewEmoji}>{s.emoji || layoutBadge(s.layout)}</div>
                        <div style={styles.previewSlideNum}>#{s.slide_number}</div>
                        <div style={styles.previewSlideTitle}>{s.title?.slice(0, 30)}{s.title?.length > 30 ? "…" : ""}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div style={styles.actionRow}>
                <button
                  id="download-ppt-btn"
                  style={styles.downloadBtn}
                  onClick={() => handleDownload(result.downloadUrl, result.fileName)}
                >
                  <Download size={17} /> Download .pptx
                </button>
                <button style={styles.regenBtn} onClick={handleRegenerate}>
                  <RefreshCw size={15} /> New
                </button>
              </div>
            </div>
          ) : (
            /* ── Empty / History ── */
            <div style={styles.emptyCard}>
              <div style={styles.emptyIcon}>📊</div>
              <p style={styles.emptyText}>Your generated presentation will appear here.</p>

              {history.length > 0 && (
                <div style={styles.historySection}>
                  <p style={styles.historyTitle}>Recent generations</p>
                  {history.map((h, i) => (
                    <div key={i} style={styles.historyItem}>
                      <div>
                        <p style={styles.historyName}>{h.title}</p>
                        <p style={styles.historyMeta}>{h.slideCount} slides · {h.fileSize}</p>
                      </div>
                      <button
                        style={styles.historyDl}
                        onClick={() => handleDownload(h.downloadUrl, h.fileName)}
                      >
                        <Download size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        textarea:focus { outline: none; border-color: #3B82F6 !important; box-shadow: 0 0 0 3px rgba(59,130,246,0.18); }
        input[type=number]:focus { outline: none; border-color: #3B82F6 !important; }
      `}</style>
    </div>
  );
}

// ── Styles ───────────────────────────────────────────────────────────────────
const styles = {
  page: {
    minHeight: "100vh",
    background: "linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)",
    padding: "88px 20px 40px",
    fontFamily: "'Inter', 'Segoe UI', sans-serif",
    color: "#f1f5f9",
  },
  header: {
    display: "flex", alignItems: "center", gap: 16,
    maxWidth: 1000, margin: "0 auto 32px",
  },
  headerIcon: {
    width: 52, height: 52, borderRadius: 14,
    background: "linear-gradient(135deg, #3B82F6, #8B5CF6)",
    display: "flex", alignItems: "center", justifyContent: "center",
    boxShadow: "0 4px 20px rgba(59,130,246,0.4)",
  },
  headerTitle: {
    margin: 0, fontSize: 26, fontWeight: 700,
    background: "linear-gradient(135deg, #f1f5f9, #94a3b8)",
    WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
  },
  headerSub: { margin: "2px 0 0", fontSize: 14, color: "#64748b" },

  grid: {
    display: "grid", gridTemplateColumns: "1fr 1fr",
    gap: 24, maxWidth: 1000, margin: "0 auto",
  },
  card: {
    background: "rgba(255,255,255,0.04)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 18, padding: 28,
    backdropFilter: "blur(12px)",
  },
  label: { display: "block", fontSize: 13, fontWeight: 600, color: "#94a3b8", marginBottom: 8, letterSpacing: "0.04em" },
  textarea: {
    width: "100%", boxSizing: "border-box",
    background: "rgba(255,255,255,0.06)", border: "1.5px solid rgba(255,255,255,0.12)",
    borderRadius: 10, color: "#f1f5f9", fontSize: 15, padding: "12px 14px",
    resize: "vertical", transition: "border-color 0.2s, box-shadow 0.2s",
    fontFamily: "inherit",
  },
  charCount: { textAlign: "right", fontSize: 11, color: "#475569", marginTop: 4 },

  advancedToggle: {
    display: "flex", alignItems: "center", gap: 6,
    background: "none", border: "none", color: "#64748b",
    fontSize: 13, cursor: "pointer", padding: "10px 0", fontFamily: "inherit",
  },
  advancedPanel: {
    background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)",
    borderRadius: 10, padding: "14px 16px", marginBottom: 12,
    display: "flex", flexDirection: "column", gap: 14,
  },
  optionRow: { display: "flex", alignItems: "center", gap: 10 },
  optLabel: { fontSize: 13, color: "#94a3b8", flex: "0 0 auto", minWidth: 110 },
  numInput: {
    width: 64, background: "rgba(255,255,255,0.07)",
    border: "1.5px solid rgba(255,255,255,0.12)", borderRadius: 7,
    color: "#f1f5f9", fontSize: 14, padding: "5px 10px", fontFamily: "inherit",
  },
  themeRow: { display: "flex", gap: 6, flexWrap: "wrap" },
  themePill: {
    padding: "4px 12px", borderRadius: 20, fontSize: 12,
    fontWeight: 600, cursor: "pointer", transition: "all 0.18s",
    fontFamily: "inherit",
  },
  toggle: {
    width: 44, height: 24, borderRadius: 12, border: "none",
    cursor: "pointer", position: "relative", transition: "background 0.2s", padding: 0,
  },
  toggleKnob: {
    position: "absolute", top: 2, width: 20, height: 20,
    borderRadius: "50%", background: "#fff", transition: "transform 0.2s",
    display: "block",
  },

  errorBox: {
    display: "flex", alignItems: "center", gap: 8,
    background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.3)",
    borderRadius: 8, padding: "10px 14px", fontSize: 13, color: "#fca5a5", marginBottom: 12,
  },
  generateBtn: {
    width: "100%", padding: "14px 0", borderRadius: 12, border: "none",
    background: "linear-gradient(135deg, #3B82F6, #8B5CF6)",
    color: "#fff", fontSize: 16, fontWeight: 700,
    display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
    cursor: "pointer", transition: "opacity 0.2s, transform 0.1s",
    boxShadow: "0 4px 20px rgba(59,130,246,0.35)", fontFamily: "inherit", marginTop: 8,
  },

  progressCard: {
    marginTop: 20, background: "rgba(59,130,246,0.08)",
    border: "1px solid rgba(59,130,246,0.2)", borderRadius: 12, padding: "16px 18px",
  },
  progressPhase: { display: "flex", alignItems: "center", gap: 10, marginBottom: 10 },
  phaseIcon: { fontSize: 22 },
  phaseLabel: { fontSize: 14, fontWeight: 600, color: "#93c5fd" },
  progressBar: {
    height: 6, background: "rgba(255,255,255,0.08)", borderRadius: 99, overflow: "hidden",
  },
  progressFill: {
    height: "100%", background: "linear-gradient(90deg, #3B82F6, #8B5CF6)",
    borderRadius: 99, transition: "width 0.25s ease",
  },
  progressPct: { textAlign: "right", fontSize: 11, color: "#64748b", marginTop: 5 },

  rightCol: {},
  resultCard: {
    background: "rgba(255,255,255,0.04)", border: "1px solid rgba(34,197,94,0.25)",
    borderRadius: 18, padding: 28, backdropFilter: "blur(12px)",
  },
  successHeader: {
    display: "flex", alignItems: "center", gap: 10, marginBottom: 16,
  },
  successTitle: { fontSize: 18, fontWeight: 700, color: "#22c55e" },
  resultMeta: { marginBottom: 18 },
  resultTitle: { margin: "0 0 4px", fontSize: 20, fontWeight: 700, color: "#f1f5f9" },
  resultSubtitle: { margin: "0 0 10px", fontSize: 13, color: "#64748b", fontStyle: "italic" },
  metaRow: { display: "flex", gap: 8, flexWrap: "wrap" },
  metaBadge: {
    background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 20, padding: "3px 10px", fontSize: 12, color: "#94a3b8",
    display: "flex", alignItems: "center",
  },
  previewLabel: { fontSize: 12, color: "#64748b", marginBottom: 8 },
  previewRow: { display: "flex", gap: 10, marginBottom: 20 },
  previewSlide: {
    flex: 1, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 10, padding: "12px 10px", textAlign: "center",
  },
  previewEmoji: { fontSize: 22, marginBottom: 4 },
  previewSlideNum: { fontSize: 10, color: "#475569", marginBottom: 3 },
  previewSlideTitle: { fontSize: 11, color: "#94a3b8", lineHeight: 1.3 },

  actionRow: { display: "flex", gap: 10 },
  downloadBtn: {
    flex: 1, padding: "12px 0", borderRadius: 10, border: "none",
    background: "linear-gradient(135deg, #22c55e, #16a34a)",
    color: "#fff", fontSize: 15, fontWeight: 700,
    display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
    cursor: "pointer", boxShadow: "0 4px 14px rgba(34,197,94,0.3)", fontFamily: "inherit",
  },
  regenBtn: {
    padding: "12px 16px", borderRadius: 10,
    background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)",
    color: "#94a3b8", fontSize: 14, fontWeight: 600,
    display: "flex", alignItems: "center", gap: 6,
    cursor: "pointer", fontFamily: "inherit",
  },

  emptyCard: {
    background: "rgba(255,255,255,0.03)", border: "1.5px dashed rgba(255,255,255,0.1)",
    borderRadius: 18, padding: 32, textAlign: "center", minHeight: 220,
    display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-start",
  },
  emptyIcon: { fontSize: 48, marginBottom: 12, opacity: 0.4 },
  emptyText: { color: "#475569", fontSize: 14 },
  historySection: { width: "100%", marginTop: 20, textAlign: "left" },
  historyTitle: { fontSize: 12, color: "#475569", marginBottom: 10, fontWeight: 600, letterSpacing: "0.05em" },
  historyItem: {
    display: "flex", alignItems: "center", justifyContent: "space-between",
    background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)",
    borderRadius: 10, padding: "10px 14px", marginBottom: 8,
  },
  historyName: { margin: 0, fontSize: 13, fontWeight: 600, color: "#cbd5e1" },
  historyMeta: { margin: "2px 0 0", fontSize: 11, color: "#475569" },
  historyDl: {
    background: "rgba(59,130,246,0.15)", border: "1px solid rgba(59,130,246,0.25)",
    borderRadius: 8, color: "#60a5fa", padding: "6px 8px",
    cursor: "pointer", display: "flex", alignItems: "center",
  },
};
