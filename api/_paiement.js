// Outils partagés du paiement (fichier en « _ » : Vercel ne le publie pas comme une route).
//
// Variables d'environnement Vercel (jamais dans le code) :
//   STRIPE_SECRET_KEY          clé secrète Stripe (sk_test_… pour les essais, sk_live_… en production)
//   FIREBASE_SERVICE_ACCOUNT   JSON du compte de service Firebase (console Firebase > Paramètres > Comptes de service)
//   SITE_URL                   facultatif, ex. https://tableplan-seven.vercel.app (sinon l'adresse appelée)
//   STRIPE_CGV                 « 1 » une fois l'URL des CGV renseignée dans Stripe : case CGV obligatoire au paiement
//
// Sécurité : le navigateur ne choisit que l'événement et la formule ; le prix est fixé ici. Une formule n'est
// activée qu'après avoir relu la session auprès de Stripe (payée, bon compte) : une fausse notification ne sert à rien.
import { createRemoteJWKSet, jwtVerify, SignJWT, importPKCS8 } from "jose";

export const PROJECT_ID = "tableplan-c4a6b";

// Doit rester aligné avec OFFRES dans src/offres.js et guestsAllowed() dans firestore.rules
export const PRIX = { free: 0, medium: 1900, full: 2900 };   // centimes, TTC (TVA non applicable en micro-entreprise)
export const NOMS = {
  medium: "TableMaître Essentiel : un événement, jusqu'à 150 invités",
  full:   "TableMaître Complet : un événement, invités illimités",
};

// ── Jeton Firebase de l'utilisateur ───────────────────────────────────────────
const JWKS = createRemoteJWKSet(new URL(
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"
));
export async function utilisateur(req) {
  const m = /^Bearer (.+)$/.exec(req.headers.authorization || "");
  if (!m) return null;
  try {
    const { payload } = await jwtVerify(m[1], JWKS, {
      issuer: "https://securetoken.google.com/" + PROJECT_ID,
      audience: PROJECT_ID,
    });
    return payload.sub ? payload : null;
  } catch (e) {
    return null;
  }
}

// ── Stripe (API REST, sans bibliothèque) ──────────────────────────────────────
function formulaire(obj, prefixe = "", out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const cle = prefixe ? `${prefixe}[${k}]` : k;
    if (typeof v === "object") formulaire(v, cle, out);
    else out.append(cle, String(v));
  }
  return out;
}
export async function stripe(methode, chemin, corps) {
  const cle = process.env.STRIPE_SECRET_KEY;
  if (!cle) throw Object.assign(new Error("Paiement non configuré"), { statut: 503 });
  const r = await fetch("https://api.stripe.com/v1/" + chemin, {
    method: methode,
    headers: { Authorization: "Bearer " + cle, "Content-Type": "application/x-www-form-urlencoded" },
    body: corps ? formulaire(corps).toString() : undefined,
  });
  const d = await r.json();
  if (!r.ok) throw Object.assign(new Error((d.error && d.error.message) || "Erreur Stripe"), { statut: 502 });
  return d;
}

// ── Firestore côté serveur (compte de service, API REST) ──────────────────────
let jetonGoogle = { valeur: null, expire: 0 };
async function accesGoogle() {
  if (jetonGoogle.valeur && Date.now() < jetonGoogle.expire) return jetonGoogle.valeur;
  const brut = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!brut) throw Object.assign(new Error("Compte de service Firebase non configuré"), { statut: 503 });
  const sa = JSON.parse(brut);
  const cle = await importPKCS8(sa.private_key, "RS256");
  const assertion = await new SignJWT({ scope: "https://www.googleapis.com/auth/datastore" })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuer(sa.client_email).setAudience("https://oauth2.googleapis.com/token")
    .setIssuedAt().setExpirationTime("1h").sign(cle);
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }).toString(),
  });
  const d = await r.json();
  if (!r.ok) throw Object.assign(new Error("Accès Firebase refusé"), { statut: 502 });
  jetonGoogle = { valeur: d.access_token, expire: Date.now() + (d.expires_in - 120) * 1000 };
  return jetonGoogle.valeur;
}
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/`;
const enc = (chemin) => chemin.split("/").map(encodeURIComponent).join("/");

export async function lireDoc(chemin) {
  const r = await fetch(BASE + enc(chemin), { headers: { Authorization: "Bearer " + await accesGoogle() } });
  if (r.status === 404) return null;
  if (!r.ok) throw Object.assign(new Error("Lecture Firestore impossible"), { statut: 502 });
  return r.json();
}
async function ecrireDoc(chemin, champs) {
  const r = await fetch(BASE + enc(chemin), {
    method: "PATCH",
    headers: { Authorization: "Bearer " + await accesGoogle(), "Content-Type": "application/json" },
    body: JSON.stringify({ fields: champs }),
  });
  if (!r.ok) throw Object.assign(new Error("Écriture Firestore impossible"), { statut: 502 });
}
const texte = (doc, champ) => doc && doc.fields && doc.fields[champ] && doc.fields[champ].stringValue;

export const idPaiement = (uid, eventId) => `${uid}_${eventId}`;
export async function planPaye(uid, eventId) {
  return texte(await lireDoc("paidEvents/" + idPaiement(uid, eventId)), "plan") || "free";
}

// ── Activation d'une formule après un paiement : relit la session chez Stripe, puis écrit paidEvents ──
export async function activerSession(sessionId, uidAttendu) {
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(String(sessionId || ""))) throw Object.assign(new Error("Session invalide"), { statut: 400 });
  const s = await stripe("GET", "checkout/sessions/" + sessionId);
  const { uid, eventId, plan } = s.metadata || {};
  if (uidAttendu && uid !== uidAttendu) throw Object.assign(new Error("Ce paiement appartient à un autre compte"), { statut: 403 });
  if (s.payment_status !== "paid") return { statut: "en attente", plan: null };
  if (!uid || !eventId || !PRIX[plan]) throw Object.assign(new Error("Session incomplète"), { statut: 400 });

  const chemin = "paidEvents/" + idPaiement(uid, eventId);
  const existant = await lireDoc(chemin);
  const sessions = ((existant && existant.fields.sessions && existant.fields.sessions.arrayValue.values) || []).map((v) => v.stringValue);
  if (sessions.includes(sessionId)) return { statut: "déjà activé", plan: texte(existant, "plan"), eventId };
  const actuel = texte(existant, "plan") || "free";
  const nouveau = PRIX[plan] > PRIX[actuel] ? plan : actuel;
  const total = Number((existant && existant.fields.amount && existant.fields.amount.integerValue) || 0) + (s.amount_total || 0);
  await ecrireDoc(chemin, {
    uid: { stringValue: uid },
    eventId: { stringValue: eventId },
    plan: { stringValue: nouveau },
    amount: { integerValue: String(total) },
    sessions: { arrayValue: { values: [...sessions, sessionId].map((x) => ({ stringValue: x })) } },
    at: { timestampValue: new Date().toISOString() },
  });
  return { statut: "activé", plan: nouveau, eventId };
}

export function repondreErreur(res, e) {
  console.error("[paiement]", e.message);
  res.status(e.statut || 500).json({ error: e.statut ? e.message : "Erreur interne" });
}
