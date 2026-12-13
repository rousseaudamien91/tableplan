// Retour de Stripe : vérifie la session (payée, bon compte) et active la formule de l'événement.
// POST { session } avec Authorization: Bearer <jeton Firebase>
import { utilisateur, activerSession, repondreErreur } from "./_paiement.js";

export default async function handler(req, res) {
  if (req.method !== "POST") { res.status(405).json({ error: "Méthode non autorisée" }); return; }
  const user = await utilisateur(req);
  if (!user) { res.status(401).json({ error: "Connexion requise" }); return; }
  try {
    res.status(200).json(await activerSession((req.body || {}).session, user.sub));
  } catch (e) {
    repondreErreur(res, e);
  }
}
