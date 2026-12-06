/* eslint-disable */
import { useState } from "react";
import { tr } from "../i18n";
import { C } from "../theme";
// Les codes promo ne sont plus vérifiés ici (ils étaient lisibles dans le site) :
// ils passent par « Code promo » dans le tableau de bord, validé par les règles Firestore.
const VOUCHERS = {};

// ─── Tarification par événement ───────────────────────────────
// Gratuit  : 0–10 invités
// Essentiel: 11–50 invités  → 20€
// Complet  : 51+ invités    → 39€
// ──────────────────────────────────────────────────────────────

const TIERS = [
  {
    id: "free",
    label: tr("Gratuit"),
    price: 0,
    color: "#27AE60",
    icon: "🌱",
    range: "Jusqu'à 10 invités",
    features: ["Plan de salle interactif", tr("RSVP & invitations"), tr("Export PDF"), tr("Chevalets imprimables")],
  },
  {
    id: "medium",
    label: tr("Essentiel"),
    price: 20,
    color: "var(--tm-gold)",
    icon: "⭐",
    range: "De 11 à 50 invités",
    popular: true,
    features: ["Tout le plan Gratuit", tr("Jusqu'à 50 invités"), tr("Assistant IA"), tr("QR codes invités"), tr("Support email")],
  },
  {
    id: "full",
    label: tr("Complet"),
    price: 39,
    color: "#e05252",
    icon: "🏆",
    range: "Au-delà de 50 invités",
    features: ["Tout le plan Essentiel", tr("Invités illimités"), tr("Multi-tables illimitées"), tr("Export CSV avancé"), tr("Support prioritaire")],
  },
];

function getRecommended(guestCount) {
  if (!guestCount || guestCount <= 10) return "free";
  if (guestCount <= 50) return "medium";
  return "full";
}

function getPrice(guestCount, voucher) {
  const tier = getRecommended(guestCount);
  const base = TIERS.find(t => t.id === tier)?.price || 0;
  if (!voucher || base === 0) return base;
  const discount = voucher.discount || 0;
  return Math.round(base * (1 - discount / 100));
}

function PricingPage({ user, eventName, guestCount, onClose, onPlanSelected }) {
  const [hovered, setHovered]   = useState(null);
  const [voucherInput, setVoucherInput] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [voucherError, setVoucherError]   = useState("");

  const paypalEmail = localStorage.getItem("tm_paypal_email") || "";
  const paypalName  = paypalEmail ? paypalEmail.split("@")[0] : "";
  const recommended = getRecommended(guestCount);

  // Appliquer un code promo
  const applyVoucher = () => {
    const code = voucherInput.trim().toUpperCase();
    if (!code) return;
    const v = VOUCHERS[code];
    if (!v) {
      setVoucherError(tr("Code invalide"));
      setAppliedVoucher(null);
      return;
    }
    setAppliedVoucher({ code, ...v });
    setVoucherError("");
  };

  const removeVoucher = () => {
    setAppliedVoucher(null);
    setVoucherInput("");
    setVoucherError("");
  };

  const handlePay = (tier) => {
    // Gratuit ou code promo 100% → accès direct sans paiement
    if (tier.price === 0) {
      if (onPlanSelected) onPlanSelected("free", null, 0);
      return;
    }
    const finalPrice = appliedVoucher
      ? Math.round(tier.price * (1 - appliedVoucher.discount / 100))
      : tier.price;

    // Code promo 100% → accès immédiat au palier max
    if (finalPrice === 0) {
      if (onPlanSelected) onPlanSelected("full", appliedVoucher?.code || null, 0);
      return;
    }

    if (paypalEmail && paypalName) {
      const link = `https://www.paypal.com/paypalme/${paypalName}/${finalPrice}EUR`;
      window.open(link, "_blank");
    } else {
      alert(tr("Le paiement n'est pas encore configuré. Contactez l'administrateur."));
    }
    if (onPlanSelected) onPlanSelected(tier.id, appliedVoucher?.code || null, finalPrice);
  };

  return (
    <div style={{
      position:"fixed", inset:0, background:"rgba(0,0,0,0.88)",
      backdropFilter:"blur(10px)", zIndex:1000,
      display:"flex", alignItems:"center", justifyContent:"center",
      padding:24, overflowY:"auto",
    }}>
      <div style={{ maxWidth:880, width:"100%", margin:"auto" }}>

        {/* Bouton fermer */}
        {onClose && (
          <button onClick={onClose} style={{
            position:"fixed", top:24, right:24,
            background:"rgba(var(--tm-ink),0.08)", border:"1px solid rgba(var(--tm-ink),0.12)",
            color:"rgba(var(--tm-ink),0.74)", fontSize:18, cursor:"pointer",
            width:36, height:36, borderRadius:"50%", display:"flex",
            alignItems:"center", justifyContent:"center",
          }}>✕</button>
        )}

        {/* Header */}
        <div style={{ textAlign:"center", marginBottom:40 }}>
          <div style={{ fontSize:12.5, color:C.gold, letterSpacing:3, textTransform:"uppercase", marginBottom:10, fontWeight:700 }}>
            {tr("TARIFICATION PAR ÉVÉNEMENT")}
          </div>
          <h1 style={{ fontSize:32, fontWeight:800, margin:"0 0 10px", color:"var(--tm-strong)", fontFamily:"Georgia,serif" }}>
            {eventName ? `Activer "${eventName}"` : tr("Choisissez votre formule")}
          </h1>
          {guestCount !== undefined && (
            <p style={{ color:"rgba(var(--tm-ink),0.74)", fontSize:14, margin:0 }}>
              Votre événement : <strong style={{color:"var(--tm-strong)"}}>{guestCount} invité{guestCount>1?"s":""}</strong>
              {" → "}
              <strong style={{color:TIERS.find(t=>t.id===recommended)?.color}}>
                {TIERS.find(t=>t.id===recommended)?.label} recommandé
              </strong>
            </p>
          )}
        </div>

        {/* Plans */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:16, marginBottom:28 }}>
          {TIERS.map(tier => {
            const isRec = tier.id === recommended;
            const finalPrice = appliedVoucher && tier.price > 0
              ? Math.round(tier.price * (1 - appliedVoucher.discount / 100))
              : tier.price;
            const discounted = finalPrice !== tier.price;

            return (
              <div key={tier.id}
                onMouseEnter={() => setHovered(tier.id)}
                onMouseLeave={() => setHovered(null)}
                style={{
                  background: isRec ? "var(--tm-surface2)" : "var(--tm-surface)",
                  border: isRec ? `2px solid ${tier.color}` : "1px solid rgba(255,255,255,0.07)",
                  borderRadius: 18,
                  padding: "28px 24px",
                  position: "relative",
                  transform: isRec ? "translateY(-6px)" : hovered===tier.id ? "translateY(-3px)" : "",
                  transition: "all .2s",
                  boxShadow: isRec ? `0 16px 48px ${tier.color}20` : "",
                }}>

                {isRec && (
                  <div style={{
                    position:"absolute", top:-13, left:"50%", transform:"translateX(-50%)",
                    background:`linear-gradient(135deg,${tier.color},#F0C97A)`,
                    color:"#0d0d14", fontSize:12, fontWeight:800,
                    padding:"3px 14px", borderRadius:99, letterSpacing:1, whiteSpace:"nowrap",
                  }}>{tr("✓ RECOMMANDÉ")}</div>
                )}

                <div style={{ fontSize:32, marginBottom:10 }}>{tier.icon}</div>
                <div style={{ fontSize:18, fontWeight:800, color:tier.color, marginBottom:4 }}>{tier.label}</div>
                <div style={{ fontSize:13, color:"rgba(var(--tm-ink),0.66)", marginBottom:16, fontStyle:"italic" }}>{tier.range}</div>

                {/* Prix */}
                <div style={{ marginBottom:20 }}>
                  {discounted && (
                    <div style={{ fontSize:14, color:"rgba(var(--tm-ink),0.58)", textDecoration:"line-through", marginBottom:2 }}>
                      {tier.price}€
                    </div>
                  )}
                  <span style={{ fontSize:38, fontWeight:800, color: discounted ? C.green : "#ffffff" }}>
                    {finalPrice === 0 ? tr("Gratuit") : finalPrice + "€"}
                  </span>
                  {finalPrice > 0 && (
                    <span style={{ fontSize:12, color:"rgba(var(--tm-ink),0.66)" }}>{tr("/ événement")}</span>
                  )}
                  {discounted && (
                    <div style={{ fontSize:12.5, color:C.green, marginTop:2, fontWeight:700 }}>
                      -{appliedVoucher.discount}{tr("% avec")}{" "}{appliedVoucher.code}
                    </div>
                  )}
                </div>

                {/* Features */}
                <div style={{ display:"flex", flexDirection:"column", gap:8, marginBottom:24 }}>
                  {tier.features.map(f => (
                    <div key={f} style={{ display:"flex", gap:8, fontSize:12, color:"rgba(var(--tm-ink),0.65)", alignItems:"flex-start" }}>
                      <span style={{ color:tier.color, flexShrink:0, marginTop:1 }}>✓</span>
                      {f}
                    </div>
                  ))}
                </div>

                {/* Bouton */}
                <button onClick={() => handlePay(tier)} style={{
                  width:"100%", padding:"13px", border:"none", borderRadius:10,
                  cursor:"pointer",
                  background: isRec
                    ? `linear-gradient(135deg,${tier.color},#F0C97A)`
                    : tier.price === 0 ? "rgba(39,174,96,0.15)" : `${tier.color}18`,
                  color: isRec ? "#0d0d14" : tier.color,
                  fontWeight:800, fontSize:14, fontFamily:"inherit",
                  transition:"all .15s",
                  boxShadow: isRec ? `0 6px 20px ${tier.color}33` : "",
                }}
                  onMouseEnter={e => { e.currentTarget.style.opacity="0.85"; }}
                  onMouseLeave={e => { e.currentTarget.style.opacity="1"; }}
                >
                  {tier.price === 0 || (appliedVoucher && Math.round(tier.price*(1-appliedVoucher.discount/100))===0) ? (tier.price===0?tr("Commencer gratuitement"):tr("✅ Accès gratuit avec ")+appliedVoucher.code) : paypalEmail ? tr("🅿️ Payer via PayPal") : tr("Choisir cette formule")}
                </button>
              </div>
            );
          })}
        </div>

        {/* Code promo : saisi dans le tableau de bord (bouton « Code promo »), vérifié côté serveur */}
        <div style={{ background:"var(--tm-surface2)", border:"1px solid rgba(201,151,58,0.2)", borderRadius:14, padding:"14px 20px", marginBottom:16, fontSize:13, color:"rgba(var(--tm-ink),0.8)" }}>
          {tr("🎟️ Vous avez un code promo ? Fermez cette fenêtre et utilisez le bouton « Code promo » en haut du tableau de bord.")}
        </div>

        {/* Footer */}
        <div style={{ textAlign:"center", fontSize:12, color:"rgba(var(--tm-ink),0.55)" }}>
          {paypalEmail
            ? tr("🔒 Paiement sécurisé via PayPal · Vous serez redirigé sur PayPal.me")
            : "⚙️ Paiement en cours de configuration par l'administrateur"}
        </div>

      </div>
    </div>
  );
}

export default PricingPage;
