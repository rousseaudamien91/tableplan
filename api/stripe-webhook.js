// Notification de Stripe (Dashboard Stripe > Développeurs > Webhooks : checkout.session.completed et
// checkout.session.async_payment_succeeded vers https://<site>/api/stripe-webhook).
// On ne fait PAS confiance au contenu reçu : seul l'identifiant de session est utilisé, et la session est
// relue chez Stripe avec la clé secrète avant toute activation (activerSession).
import { activerSession, repondreErreur } from "./_paiement.js";

const TYPES = ["checkout.session.completed", "checkout.session.async_payment_succeeded"];

export default async function handler(req, res) {
  if (req.method !== "POST") { res.status(405).json({ error: "Méthode non autorisée" }); return; }
  const ev = req.body || {};
  if (!TYPES.includes(ev.type)) { res.status(200).json({ ignore: true }); return; }
  try {
    res.status(200).json(await activerSession(ev.data && ev.data.object && ev.data.object.id));
  } catch (e) {
    repondreErreur(res, e);
  }
}
