/* eslint-disable */
import { useState } from "react";
import { tr } from "../../i18n";
import { db } from "../../firebase";
import { collection, addDoc } from "firebase/firestore";

export default function NPSWidget({ user, onClose, t }) {
  const [score, setScore]       = useState(null);
  const [comment, setComment]   = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading]   = useState(false);

  var labels = t && t.npsLabels ? t.npsLabels : ["Pas du tout", "", "", "", "", "", tr("Neutre"), "", "", "", tr("Certainement")];

  async function submit() {
    if (score === null) return;
    setLoading(true);
    try {
      await addDoc(collection(db, "reviews"), {
        userId:    user && user.id || "anonymous",
        userName:  user && user.name || tr("Utilisateur"),
        score,
        comment:   comment.trim(),
        createdAt: new Date().toISOString(),
        approved:  false,
      });
      setSubmitted(true);
      var key = user && user.id ? "tm_nps_" + user.id : "tm_nps";
      localStorage.setItem(key, "1");
      setTimeout(onClose, 2500);
    } catch(e) {
      console.error("NPS error:", e);
    }
    setLoading(false);
  }

  if (submitted) return (
    <div style={{ position:"fixed", bottom:24, right:24, zIndex:1000, background:"var(--tm-surface2)", border:"1px solid rgba(39,174,96,0.4)", borderRadius:16, padding:"20px 24px", maxWidth:320, boxShadow:"0 8px 40px rgba(0,0,0,0.5)", fontFamily:"Inter,sans-serif" }}>
      <div style={{ fontSize:28, marginBottom:8 }}>🙏</div>
      <div style={{ fontWeight:700, color:"#27AE60", fontSize:15 }}>
        {t && t.npsThanks || tr("Merci pour votre avis !")}
      </div>
      <div style={{ fontSize:13, color:"rgba(var(--tm-ink),0.74)", marginTop:4 }}>
        {t && t.npsHelps || tr("Votre retour nous aide à améliorer TableMaître.")}
      </div>
    </div>
  );

  return (
    <div style={{ position:"fixed", bottom:24, right:24, zIndex:1000, background:"var(--tm-surface2)", border:"1px solid rgba(201,151,58,0.25)", borderRadius:16, padding:"24px", maxWidth:340, boxShadow:"0 8px 40px rgba(0,0,0,0.5)", fontFamily:"Inter,sans-serif" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:16 }}>
        <div>
          <div style={{ fontWeight:700, fontSize:15, color:"var(--tm-strong)" }}>
            {t && t.npsQuestion || tr("Recommanderiez-vous TableMaître ?")}
          </div>
          <div style={{ fontSize:12, color:"rgba(var(--tm-ink),0.66)", marginTop:2 }}>
            {t && t.npsScale || tr("0 = Pas du tout · 10 = Certainement")}
          </div>
        </div>
        <button onClick={onClose} style={{ background:"none", border:"none", color:"rgba(var(--tm-ink),0.58)", cursor:"pointer", fontSize:18, padding:0, lineHeight:1 }}>✕</button>
      </div>

      {/* Score 0-10 */}
      <div style={{ display:"flex", gap:4, marginBottom:16, flexWrap:"wrap" }}>
        {Array.from({length:11}, function(_,i) { return (
          <button key={i} onClick={function(){setScore(i);}} style={{
            width:34, height:34, borderRadius:8, border:"none", cursor:"pointer",
            background: score===i ? (i>=9?"#27AE60":i>=7?"#C9973A":"#e05252") : "var(--tm-surface)",
            color: score===i ? "#ffffff" : "rgba(var(--tm-ink),0.5)",
            fontSize:12, fontWeight:700, fontFamily:"inherit", transition:"all .15s",
          }}>{i}</button>
        ); })}
      </div>

      {score !== null && (
        <div style={{ fontSize:12.5, color: score>=9?"#27AE60":score>=7?"var(--tm-gold-text)":"#e05252", marginBottom:12, fontWeight:600 }}>
          {score>=9 ? "😊 " : score>=7 ? "🙂 " : "😕 "}{labels[score] || ""}
        </div>
      )}

      <textarea
        value={comment}
        onChange={function(e){setComment(e.target.value);}}
        placeholder={t && t.npsCommentPlaceholder || tr("Qu'est-ce qu'on pourrait améliorer ? (optionnel)")}
        rows={3}
        style={{ width:"100%", boxSizing:"border-box", padding:"10px 12px", background:"var(--tm-surface)", border:"1px solid rgba(var(--tm-ink),0.08)", borderRadius:8, color:"var(--tm-strong)", fontSize:12, fontFamily:"inherit", resize:"vertical", outline:"none", marginBottom:12 }}
      />

      <button onClick={submit} disabled={score===null||loading} style={{
        width:"100%", padding:"10px", border:"none", borderRadius:8,
        cursor: score!==null ? "pointer" : "not-allowed",
        background: score!==null ? "linear-gradient(135deg,#C9973A,#F0C97A)" : "rgba(var(--tm-ink),0.08)",
        color: score!==null ? "#0d0d14" : "rgba(var(--tm-ink),0.58)",
        fontWeight:800, fontSize:13, fontFamily:"inherit",
      }}>
        {loading ? "…" : (t && t.npsSend || tr("Envoyer mon avis →"))}
      </button>

      <div style={{ fontSize:12, color:"rgba(var(--tm-ink),0.5)", textAlign:"center", marginTop:8 }}>
        {t && t.npsDisclaimer || tr("Anonymisé · Modéré avant publication")}
      </div>
    </div>
  );
}
