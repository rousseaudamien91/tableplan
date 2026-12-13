// Crée une page de paiement Stripe pour passer UN événement à une formule supérieure.
// POST { eventId, plan } avec Authorization: Bearer <jeton Firebase>  →  { url }
import { utilisateur, stripe, lireDoc, planPaye, PRIX, NOMS, repondreErreur } from "./_paiement.js";

export default async function handler(req, res) {
  if (req.method !== "POST") { res.status(405).json({ error: "Méthode non autorisée" }); return; }
  const user = await utilisateur(req);
  if (!user) { res.status(401).json({ error: "Connexion requise" }); return; }
  try {
    const { eventId, plan } = req.body || {};
    if (!NOMS[plan]) { res.status(400).json({ error: "Formule inconnue" }); return; }
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(String(eventId || ""))) { res.status(400).json({ error: "Événement invalide" }); return; }

    // l'événement doit exister dans le compte de la personne
    const ev = await lireDoc(`users/${user.sub}/events/${eventId}`);
    if (!ev) { res.status(404).json({ error: "Événement introuvable" }); return; }
    const nomEv = ((ev.fields && ev.fields.name && ev.fields.name.stringValue) || "").slice(0, 80);

    // montée en gamme : on ne paie que la différence
    const deja = await planPaye(user.sub, eventId);
    const montant = PRIX[plan] - PRIX[deja];
    if (montant <= 0) { res.status(409).json({ error: "Cet événement a déjà cette formule" }); return; }

    const site = process.env.SITE_URL || `https://${req.headers.host}`;
    const meta = { uid: user.sub, eventId: String(eventId), plan, base: deja };
    const session = await stripe("POST", "checkout/sessions", {
      mode: "payment",
      locale: "fr",
      line_items: { 0: { quantity: 1, price_data: { currency: "eur", unit_amount: montant,
        product_data: { name: NOMS[plan] + (deja !== "free" ? " (complément)" : ""), description: nomEv ? "Événement : " + nomEv : undefined } } } },
      client_reference_id: user.sub,
      customer_email: user.email || undefined,
      metadata: meta,
      payment_intent_data: { metadata: meta },
      invoice_creation: { enabled: "true" },
      allow_promotion_codes: "true",
      consent_collection: process.env.STRIPE_CGV === "1" ? { terms_of_service: "required" } : undefined,
      custom_text: { submit: { message: "Accès immédiat après paiement : en validant, vous demandez l'exécution immédiate du service et renoncez à votre droit de rétractation (art. L221-28 du Code de la consommation)." } },
      success_url: `${site}/?paiement=ok&session={CHECKOUT_SESSION_ID}`,
      cancel_url: `${site}/?paiement=annule`,
    });
    res.status(200).json({ url: session.url });
  } catch (e) {
    repondreErreur(res, e);
  }
}
