/* eslint-disable */
// Formules d'un événement et paiement par carte (Stripe Checkout).
// Le prix affiché vient de OFFRES (src/offres.js) ; le prix réellement facturé est fixé par le serveur
// (api/_paiement.js), qui ne fait payer que la différence en cas de montée en gamme.
import { useState } from "react";
import { tr } from "../i18n";
import { C } from "../theme";
import { OFFRES, payerEvenement } from "../offres";

const RANG = { free: 0, medium: 1, full: 2 };

// Toutes les fonctions sont dans toutes les formules : seule la taille de la liste d'invités change.
const TIERS = [
  { id: "free",   color: "#27AE60",        icon: "🌱",
    features: [tr("Toutes les fonctions"), tr("Jusqu'à 30 invités"), tr("Idéal pour essayer ou un petit repas")] },
  { id: "medium", color: "var(--tm-gold)", icon: "⭐",
    features: [tr("Toutes les fonctions"), tr("Jusqu'à 150 invités"), tr("La taille d'un mariage classique")] },
  { id: "full",   color: "#e05252",        icon: "🏆",
    features: [tr("Toutes les fonctions"), tr("Jusqu'à 2 000 invités"), tr("Grands mariages, galas, lotos, séminaires")] },
];

function PricingPage({ eventId, eventName, guestCount, limite, planActuel = "free", onClose }) {
  const [enCours, setEnCours] = useState(null);
  const [erreur,  setErreur]  = useState("");
  const rangActuel = RANG[planActuel] || 0;
  const recommande = guestCount > OFFRES.medium.maxGuests ? "full" : "medium";

  async function payer(id) {
    setErreur(""); setEnCours(id);
    try { await payerEvenement(eventId, id); }          // redirige vers Stripe
    catch (e) { setErreur(e.message); setEnCours(null); }
  }

  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.88)", backdropFilter:"blur(10px)", zIndex:1000,
      display:"flex", alignItems:"flex-start", justifyContent:"center", padding:24, overflowY:"auto" }}>
      <div style={{ maxWidth:900, width:"100%", margin:"auto" }}>
        {onClose && (
          <button onClick={onClose} aria-label={tr("Fermer")} style={{ position:"fixed", top:24, right:24, background:"rgba(var(--tm-ink),0.08)",
            border:"1px solid rgba(var(--tm-ink),0.12)", color:"rgba(var(--tm-ink),0.74)", fontSize:18, cursor:"pointer",
            width:36, height:36, borderRadius:"50%" }}>✕</button>
        )}

        <div style={{ textAlign:"center", marginBottom:32 }}>
          <div style={{ fontSize:12.5, color:C.gold, letterSpacing:3, textTransform:"uppercase", marginBottom:10, fontWeight:700 }}>
            {tr("UN PAIEMENT UNIQUE PAR ÉVÉNEMENT · SANS ABONNEMENT")}
          </div>
          <h1 style={{ fontSize:30, fontWeight:800, margin:"0 0 10px", color:"var(--tm-strong)", fontFamily:"Georgia,serif" }}>
            {eventName ? tr("Plus d'invités pour « ") + eventName + " »" : tr("Choisissez votre formule")}
          </h1>
          {limite ? (
            <p style={{ color:"rgba(var(--tm-ink),0.8)", fontSize:14, margin:0 }}>
              {tr("Votre formule actuelle est limitée à ")}<strong>{limite}</strong>{tr(" invités. Vos données sont conservées : passez à la formule supérieure pour continuer à en ajouter.")}
            </p>
          ) : guestCount !== undefined && (
            <p style={{ color:"rgba(var(--tm-ink),0.74)", fontSize:14, margin:0 }}>
              {tr("Votre événement compte ")}<strong style={{color:"var(--tm-strong)"}}>{guestCount}</strong>{tr(" invité(s).")}
            </p>
          )}
        </div>

        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(230px,1fr))", gap:16, marginBottom:20 }}>
          {TIERS.map(tier => {
            const o = OFFRES[tier.id];
            const rang = RANG[tier.id];
            const actuel = rang === rangActuel;
            const inclus = rang < rangActuel;
            const rec = tier.id === recommande && rang > rangActuel;
            const prix = Math.max(0, o.price - OFFRES[planActuel].price);
            return (
              <div key={tier.id} style={{
                background: rec ? "var(--tm-surface2)" : "var(--tm-surface)",
                border: rec ? `2px solid ${tier.color}` : "1px solid rgba(var(--tm-ink),0.08)",
                borderRadius:18, padding:"26px 22px", position:"relative", opacity: inclus ? 0.55 : 1 }}>
                {rec && <div style={{ position:"absolute", top:-13, left:"50%", transform:"translateX(-50%)",
                  background:"linear-gradient(135deg,#C9973A,#F0C97A)", color:"#0d0d14", fontSize:12, fontWeight:800,
                  padding:"3px 14px", borderRadius:99, whiteSpace:"nowrap" }}>{tr("✓ RECOMMANDÉ")}</div>}
                <div style={{ fontSize:30, marginBottom:8 }}>{tier.icon}</div>
                <div style={{ fontSize:18, fontWeight:800, color:tier.color }}>{o.label}</div>
                <div style={{ fontSize:13, color:"rgba(var(--tm-ink),0.66)", marginBottom:14, fontStyle:"italic" }}>{o.description}</div>
                <div style={{ marginBottom:18 }}>
                  <span style={{ fontSize:36, fontWeight:800, color:"var(--tm-strong)" }}>{o.price === 0 ? tr("Gratuit") : o.price + " €"}</span>
                  {o.price > 0 && <span style={{ fontSize:12, color:"rgba(var(--tm-ink),0.66)" }}>{tr(" / événement")}</span>}
                  {o.price > 0 && rangActuel > 0 && rang > rangActuel && (
                    <div style={{ fontSize:12.5, color:C.green, fontWeight:700 }}>{tr("Vous ne payez que la différence : ")}{prix} €</div>)}
                </div>
                <div style={{ display:"flex", flexDirection:"column", gap:8, marginBottom:22 }}>
                  {tier.features.map(f => (
                    <div key={f} style={{ display:"flex", gap:8, fontSize:12.5, color:"rgba(var(--tm-ink),0.75)" }}>
                      <span style={{ color:tier.color }}>✓</span>{f}</div>))}
                </div>
                {actuel ? (
                  <div style={{ textAlign:"center", fontSize:13, color:"rgba(var(--tm-ink),0.7)", padding:12 }}>{tr("Formule actuelle")}</div>
                ) : inclus || tier.id === "free" ? (
                  <div style={{ textAlign:"center", fontSize:13, color:"rgba(var(--tm-ink),0.5)", padding:12 }}>{tr("Inclus")}</div>
                ) : (
                  <button disabled={!!enCours || !eventId} onClick={() => payer(tier.id)} style={{
                    width:"100%", padding:13, border:"none", borderRadius:10, cursor: enCours ? "wait" : "pointer",
                    background: rec ? "linear-gradient(135deg,#C9973A,#F0C97A)" : "rgba(201,151,58,0.15)",
                    color: rec ? "#0d0d14" : "var(--tm-gold)", fontWeight:800, fontSize:14, fontFamily:"inherit" }}>
                    {enCours === tier.id ? tr("Redirection vers le paiement…") : tr("Payer ") + prix + tr(" € par carte")}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {erreur && <div role="alert" style={{ background:"#7f1d1d", color:"#fff", borderRadius:10, padding:"10px 16px", marginBottom:14, fontSize:14 }}>⚠️ {erreur}</div>}

        <div style={{ background:"var(--tm-surface2)", border:"1px solid rgba(201,151,58,0.2)", borderRadius:14, padding:"14px 20px", marginBottom:14, fontSize:13, color:"rgba(var(--tm-ink),0.8)" }}>
          {tr("🎟️ Un code promo ? Saisissez-le sur la page de paiement, ou via le bouton « Code promo » du tableau de bord pour un accès offert.")}
        </div>
        <div style={{ textAlign:"center", fontSize:12, color:"rgba(var(--tm-ink),0.6)", lineHeight:1.7 }}>
          {tr("🔒 Paiement sécurisé par Stripe (carte bancaire, Apple Pay, Google Pay). Facture envoyée par e-mail. Accès immédiat.")}<br/>
          <a href="/legal/cgv.html" target="_blank" rel="noopener" style={{ color:"var(--tm-gold)" }}>{tr("Conditions générales de vente")}</a>
          {" · "}<a href="/legal/confidentialite.html" target="_blank" rel="noopener" style={{ color:"var(--tm-gold)" }}>{tr("Confidentialité")}</a>
        </div>
      </div>
    </div>
  );
}

export default PricingPage;
