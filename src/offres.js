/* eslint-disable */
// Formules et codes promo — source unique côté application.
// La sécurité ne repose PAS sur ce fichier : les limites et les codes sont vérifiés par les règles
// Firestore (firestore.rules). Les codes promo ne sont jamais présents dans le code du site :
// ils vivent dans la collection « vouchers », illisible pour les utilisateurs.
import { useEffect, useState } from "react";
import { tr } from "./i18n";
import { doc, collection, query, where, onSnapshot, writeBatch, increment, serverTimestamp } from "firebase/firestore";
import { db, auth } from "./firebase";

// Formules PAR ÉVÉNEMENT. Doit rester aligné avec guestsAllowed() dans firestore.rules
// et avec PRIX dans api/_paiement.js (montants facturés par Stripe).
export const OFFRES = {
  free:   { label: tr("Gratuit"),   price: 0,  maxGuests: 30,   description: tr("Jusqu'à 30 invités") },
  medium: { label: tr("Essentiel"), price: 19, maxGuests: 150,  description: tr("Jusqu'à 150 invités") },
  full:   { label: tr("Complet"),   price: 29, maxGuests: 2000, description: tr("Invités illimités (2 000)") },
};
const RANG = { free: 0, medium: 1, full: 2 };

export function offreDe(plan) {
  return OFFRES[plan] || OFFRES.free;
}

// Meilleure des deux : formule du compte (code promo, geste commercial) ou formule payée pour cet événement.
export function planEvenement(entitlement, payes, eventId) {
  const a = (entitlement && entitlement.plan) || "free";
  const b = (payes && payes[String(eventId)]) || "free";
  return (RANG[b] || 0) > (RANG[a] || 0) ? b : a;
}

// Droits du compte : document entitlements/{uid}, écrit uniquement via un code promo valide
// (vérifié par les règles) ou par l'administrateur.
export function useEntitlement(uid) {
  const [ent, setEnt] = useState({ plan: "free", loaded: false });
  useEffect(() => {
    if (!uid || uid === "guest") { setEnt({ plan: "free", loaded: true }); return; }
    return onSnapshot(
      doc(db, "entitlements", uid),
      snap => setEnt(snap.exists() ? { ...snap.data(), loaded: true } : { plan: "free", loaded: true }),
      ()   => setEnt({ plan: "free", loaded: true })
    );
  }, [uid]);
  return ent;
}

// Événements payés : documents paidEvents/{uid}_{eventId}, écrits UNIQUEMENT par le serveur
// (api/_paiement.js, après vérification du paiement auprès de Stripe). Renvoie { eventId: plan }.
export function useEvenementsPayes(uid) {
  const [payes, setPayes] = useState({});
  useEffect(() => {
    if (!uid || uid === "guest") { setPayes({}); return; }
    return onSnapshot(
      query(collection(db, "paidEvents"), where("uid", "==", uid)),
      snap => { const m = {}; snap.docs.forEach(d => { m[d.data().eventId] = d.data().plan; }); setPayes(m); },
      ()   => setPayes({})
    );
  }, [uid]);
  return payes;
}

// Ouvre la page de paiement Stripe pour un événement. Le serveur fixe le prix (le navigateur ne choisit que la formule).
export async function payerEvenement(eventId, plan) {
  const jeton = await auth.currentUser.getIdToken();
  const r = await fetch("/api/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + jeton },
    body: JSON.stringify({ eventId: String(eventId), plan }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.url) throw new Error(d.error || "Paiement indisponible");
  window.location.href = d.url;
}

// Retour de Stripe (?paiement=ok&session=…) : le serveur vérifie le paiement et active la formule
// (au cas où la notification de Stripe arriverait après le retour).
export async function confirmerPaiement(sessionId) {
  const jeton = await auth.currentUser.getIdToken();
  const r = await fetch("/api/confirm", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + jeton },
    body: JSON.stringify({ session: sessionId }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Vérification impossible");
  return d;
}

export function normaliserCode(code) {
  return String(code || "").trim().toUpperCase().replace(/\s+/g, "");
}

// Utilise un code promo. Les règles Firestore n'acceptent l'écriture groupée que si le code existe,
// est actif, n'a pas atteint son nombre d'utilisations et donne bien la formule demandée.
// Le plan visé est inconnu du client : on essaie du plus élevé au plus bas.
export async function utiliserCode(uid, code) {
  const c = normaliserCode(code);
  if (!/^[A-Z0-9-]{6,40}$/.test(c)) throw new Error("invalide");
  for (const plan of ["full", "medium"]) {
    const batch = writeBatch(db);
    batch.update(doc(db, "vouchers", c), { uses: increment(1) });
    batch.set(doc(db, "entitlements", uid), { plan, code: c, source: "voucher", at: serverTimestamp() });
    try {
      await batch.commit();
      return plan;
    } catch (e) {
      if (e.code !== "permission-denied" && e.code !== "not-found") throw e;
    }
  }
  throw new Error("invalide");
}
