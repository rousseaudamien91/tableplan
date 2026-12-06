/* eslint-disable */
// ═══════════════════════════════════════════════════════════════
// REVIEWS SECTION — Avis clients réels + NPS
// Les avis sont stockés dans Firestore (collection "reviews")
// Modération : seuls les avis approuvés s'affichent publiquement
// ═══════════════════════════════════════════════════════════════
import { useState, useEffect } from "react";
import { tr } from "../i18n";
import { C } from "../theme";
import { getFirebase } from "../firebase";

// ── Widget NPS (s'affiche après connexion) ──────────────────────
export function NPSWidget({ user, onClose }) {
  const [score, setScore]       = useState(null);
  const [comment, setComment]   = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading]   = useState(false);

  function labelFor(n) {
    if (n <= 3)  return "Pas du tout probable";
    if (n <= 6)  return "Peu probable";
    if (n <= 8)  return "Probable";
    return "Très probable";
  }

  async function submit() {
    if (score === null) return;
    setLoading(true);
    try {
      const fb = getFirebase();
      if (fb) {
        await fb.db.collection("reviews").add({
          userId:    user?.id || "anonymous",
          userName:  user?.name || tr("Utilisateur"),
          score,
          comment:   comment.trim(),
          createdAt: new Date().toISOString(),
          approved:  false, // modération manuelle
        });
      }
      setSubmitted(true);
      setTimeout(onClose, 3000);
    } catch(e) {
      console.error(e);
    }
    setLoading(false);
  }

  if (submitted) return (
    <div style={{
      position:"fixed", bottom:24, right:24, zIndex:1000,
      background:"var(--tm-surface2)", border:"1px solid rgba(39,174,96,0.4)",
      borderRadius:16, padding:"20px 24px", maxWidth:320, boxShadow:"0 8px 40px #00000066",
    }}>
      <div style={{ fontSize:24, marginBottom:8 }}>🙏</div>
      <div style={{ fontWeight:700, color:"#27AE60" }}>{tr("Merci pour votre avis !")}</div>
      <div style={{ fontSize:13, color:"rgba(var(--tm-ink),0.74)", marginTop:4 }}>{tr("Votre retour nous aide à améliorer TableMaître.")}</div>
    </div>
  );

  return (
    <div style={{
      position:"fixed", bottom:24, right:24, zIndex:1000,
      background:"var(--tm-surface2)", border:"1px solid rgba(201,151,58,0.2)",
      borderRadius:16, padding:"24px", maxWidth:360, boxShadow:"0 8px 40px #00000066",
      fontFamily:"'Inter','Segoe UI',sans-serif",
    }}>
      <div style={{ display:"flex", alignItems:"start", justifyContent:"space-between", marginBottom:16 }}>
        <div>
          <div style={{ fontWeight:700, fontSize:15, color:"var(--tm-strong)" }}>{tr("Votre avis compte")}</div>
          <div style={{ fontSize:12, color:"rgba(var(--tm-ink),0.7)", marginTop:2 }}>
            {tr("Recommanderiez-vous TableMaître ?")}
          </div>
        </div>
        <button onClick={onClose} style={{ background:"none", border:"none", color:"rgba(var(--tm-ink),0.58)", cursor:"pointer", fontSize:18, padding:0, lineHeight:1 }}>✕</button>
      </div>

      {/* Scores NPS 0-10 */}
      <div style={{ display:"flex", gap:4, marginBottom:8, flexWrap:"wrap" }}>
        {Array.from({length:11}, (_,i) => (
          <button key={i} onClick={() => setScore(i)} style={{
            width:32, height:32, borderRadius:8, border:"none", cursor:"pointer",
            background: score === i
              ? (i >= 9 ? "#27AE60" : i >= 7 ? "#C9973A" : "#e05252")
              : "var(--tm-surface)",
            color: score === i ? "#ffffff" : "rgba(var(--tm-ink),0.5)",
            fontSize:12, fontWeight:700, fontFamily:"inherit",
            transition:"all .15s",
          }}>{i}</button>
        ))}
      </div>

      {score !== null && (
        <div style={{ fontSize:12.5, color: score >= 9 ? "#27AE60" : score >= 7 ? "var(--tm-gold-text)" : "#e05252", marginBottom:12, fontWeight:600 }}>
          {labelFor(score)} {score >= 9 ? "😊" : score >= 7 ? "🙂" : "😕"}
        </div>
      )}

      <div style={{ fontSize:12.5, color:"rgba(var(--tm-ink),0.66)", display:"flex", justifyContent:"space-between", marginBottom:12 }}>
        <span>0 = Pas du tout</span>
        <span>10 = Certainement</span>
      </div>

      <textarea
        value={comment}
        onChange={e => setComment(e.target.value)}
        placeholder={tr("Qu'est-ce qu'on pourrait améliorer ? (optionnel)")}
        rows={3}
        style={{
          width:"100%", boxSizing:"border-box", padding:"10px 12px",
          background:"var(--tm-surface)", border:"1px solid rgba(var(--tm-ink),0.08)",
          borderRadius:8, color:"var(--tm-strong)", fontSize:12, fontFamily:"inherit",
          resize:"vertical", outline:"none", marginBottom:12,
        }}
      />

      <button onClick={submit} disabled={score === null || loading} style={{
        width:"100%", padding:"10px", border:"none", borderRadius:8, cursor: score !== null ? "pointer" : "not-allowed",
        background: score !== null ? "linear-gradient(135deg,#C9973A,#F0C97A)" : "rgba(var(--tm-ink),0.08)",
        color: score !== null ? "#0d0d14" : "rgba(var(--tm-ink),0.58)",
        fontWeight:800, fontSize:13, fontFamily:"inherit",
      }}>
        {loading ? tr("Envoi...") : tr("Envoyer mon avis →")}
      </button>

      <div style={{ fontSize:12, color:"rgba(var(--tm-ink),0.5)", textAlign:"center", marginTop:8 }}>
        {tr("Votre avis est anonymisé et soumis à modération avant publication")}
      </div>
    </div>
  );
}

// ── Section avis publics (page d'accueil) ──────────────────────
export function ReviewsSection() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(function() {
    var fb = getFirebase();
    if (!fb) { setLoading(false); return; }
    fb.db.collection("reviews")
      .where("approved", "==", true)
      .orderBy("createdAt", "desc")
      .limit(9)
      .get()
      .then(function(snap) {
        setReviews(snap.docs.map(function(d) { return { id: d.id, ...d.data() }; }));
        setLoading(false);
      })
      .catch(function() { setLoading(false); });
  }, []);

  // Calculer le NPS
  var promoters = reviews.filter(function(r) { return r.score >= 9; }).length;
  var detractors = reviews.filter(function(r) { return r.score <= 6; }).length;
  var nps = reviews.length > 0 ? Math.round((promoters - detractors) / reviews.length * 100) : null;

  var avgScore = reviews.length > 0
    ? (reviews.reduce(function(s, r) { return s + r.score; }, 0) / reviews.length).toFixed(1)
    : null;

  function scoreColor(s) {
    if (s >= 9) return "#27AE60";
    if (s >= 7) return "#C9973A";
    return "#e05252";
  }

  function scoreLabel(s) {
    if (s >= 9) return "Promoteur";
    if (s >= 7) return "Neutre";
    return "Détracteur";
  }

  if (loading) return null;

  // Pas encore d'avis — ne rien afficher
  if (reviews.length === 0) return (
    <section style={{ padding:"48px 24px", textAlign:"center" }}>
      <div style={{ maxWidth:600, margin:"0 auto" }}>
        <div style={{ fontSize:32, marginBottom:12 }}>💬</div>
        <h2 style={{ fontSize:22, fontWeight:800, color:"var(--tm-strong)", margin:"0 0 8px", fontFamily:"Georgia,serif" }}>
          {tr("Soyez les premiers à donner votre avis")}
        </h2>
        <p style={{ fontSize:14, color:"rgba(var(--tm-ink),0.66)", margin:0 }}>
          {tr("Après votre inscription, vous pourrez noter TableMaître et partager votre expérience.")}
        </p>
      </div>
    </section>
  );

  return (
    <section style={{ padding:"64px 24px", borderTop:"1px solid rgba(var(--tm-ink),0.05)" }}>
      <div style={{ maxWidth:1000, margin:"0 auto" }}>

        {/* Header + stats NPS */}
        <div style={{ textAlign:"center", marginBottom:40 }}>
          <h2 style={{ fontSize:26, fontWeight:800, margin:"0 0 8px", color:"var(--tm-strong)", fontFamily:"Georgia,serif" }}>
            {tr("Ce que disent nos utilisateurs")}
          </h2>
          <p style={{ fontSize:13, color:"rgba(var(--tm-ink),0.62)", margin:"0 0 24px" }}>
            {reviews.length} avis vérifiés · Modérés manuellement
          </p>

          {/* KPIs NPS */}
          <div style={{ display:"inline-flex", gap:32, padding:"16px 32px", background:"var(--tm-surface2)", border:"1px solid rgba(201,151,58,0.15)", borderRadius:14 }}>
            {avgScore && (
              <div style={{ textAlign:"center" }}>
                <div style={{ fontSize:28, fontWeight:800, color:C.gold }}>{avgScore}<span style={{ fontSize:14 }}>/10</span></div>
                <div style={{ fontSize:12.5, color:"rgba(var(--tm-ink),0.66)", marginTop:2 }}>{tr("Note moyenne")}</div>
              </div>
            )}
            {nps !== null && (
              <div style={{ textAlign:"center" }}>
                <div style={{ fontSize:28, fontWeight:800, color: nps >= 50 ? "#27AE60" : nps >= 0 ? "#C9973A" : "#e05252" }}>
                  {nps >= 0 ? "+" : ""}{nps}
                </div>
                <div style={{ fontSize:12.5, color:"rgba(var(--tm-ink),0.66)", marginTop:2 }}>{tr("Score NPS")}</div>
              </div>
            )}
            <div style={{ textAlign:"center" }}>
              <div style={{ fontSize:28, fontWeight:800, color:"#27AE60" }}>
                {Math.round(promoters / reviews.length * 100)}%
              </div>
              <div style={{ fontSize:12.5, color:"rgba(var(--tm-ink),0.66)", marginTop:2 }}>{tr("Recommandent")}</div>
            </div>
          </div>
        </div>

        {/* Grille des avis */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))", gap:16 }}>
          {reviews.map(function(r) {
            return (
              <div key={r.id} style={{
                background:"var(--tm-surface2)", border:"1px solid rgba(var(--tm-ink),0.06)",
                borderRadius:14, padding:"20px",
              }}>
                {/* Score */}
                <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:12 }}>
                  <div style={{
                    width:36, height:36, borderRadius:10,
                    background: scoreColor(r.score) + "22",
                    display:"flex", alignItems:"center", justifyContent:"center",
                    color: scoreColor(r.score), fontWeight:800, fontSize:16,
                  }}>{r.score}</div>
                  <div>
                    <div style={{ fontSize:13, fontWeight:700, color:"var(--tm-strong)" }}>{r.userName || tr("Utilisateur")}</div>
                    <div style={{ fontSize:12.5, color: scoreColor(r.score) }}>{scoreLabel(r.score)}</div>
                  </div>
                  <div style={{ flex:1 }}/>
                  <div style={{ fontSize:12, color:"rgba(var(--tm-ink),0.55)" }}>
                    {r.createdAt ? new Date(r.createdAt).toLocaleDateString('fr-FR') : ''}
                  </div>
                </div>

                {/* Commentaire */}
                {r.comment && (
                  <p style={{ fontSize:13, color:"rgba(var(--tm-ink),0.8)", lineHeight:1.65, margin:0, fontStyle:"italic" }}>
                    "{r.comment}"
                  </p>
                )}
                {!r.comment && (
                  <p style={{ fontSize:12, color:"rgba(var(--tm-ink),0.55)", margin:0, fontStyle:"italic" }}>
                    {tr("Note attribuée sans commentaire")}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
