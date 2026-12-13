# TableMaître (tableplan)

Application web de plans de table pour événements : mariages, galas, anniversaires, conférences, lotos. Elle gère les invités, les tables, le plan de salle, le budget, les tâches, le menu et l'export PDF.

- **Pile technique** : React 18 (Create React App + craco), Firebase (authentification Google, Firestore), Vercel (hébergement et fonction `/api/ai`).
- **En ligne** : https://tableplan-seven.vercel.app (déployé depuis la branche `main`).
- **Firebase** : projet `tableplan-c4a6b` (offre gratuite Spark).

## Sécurité : où elle se joue

Le code du site s'exécute dans le navigateur et peut être contourné. Tout ce qui doit être garanti est vérifié par les **règles Firestore** ([firestore.rules](firestore.rules)), à publier dans la console Firebase (Firestore > Règles) après chaque modification.

| Sujet | Garanti par |
|---|---|
| Chacun ne voit et ne modifie que ses événements (`users/{uid}/events/{id}`) | règles Firestore |
| Nombre d'invités par événement (30 / 150 / 2 000) | règles Firestore (`guestsAllowed`) + contrôle dans l'appli |
| Formule payée d'un événement (`paidEvents/{uid}_{eventId}`) | écrite seulement par le serveur, après relecture du paiement chez Stripe ; règles : lecture par le propriétaire, aucune écriture |
| Codes promo : invisibles, usage limité, formule accordée | règles Firestore (`vouchers`, `entitlements`) |
| Assistant IA réservé aux comptes connectés, modèle imposé | [api/ai.js](api/ai.js) (vérification du jeton Firebase) |

## Formules et codes promo

Formules **par événement**, paiement unique (sans abonnement). Définies dans [src/offres.js](src/offres.js) ; doivent rester alignées avec `guestsAllowed()` dans les règles et `PRIX` dans [api/_paiement.js](api/_paiement.js) :

| Formule | Prix | Invités par événement |
|---|---|---|
| Gratuit | 0 € | 30 |
| Essentiel (`medium`) | 19 € | 150 |
| Complet (`full`) | 29 € | 2 000 |

Toutes les fonctions sont dans toutes les formules ; seule la taille de la liste change. Passer de l'Essentiel au Complet coûte la différence (10 €). Une formule de **compte** (code promo, geste commercial dans `entitlements`) vaut pour tous les événements du compte.

## Paiement (Stripe Checkout)

1. Au-delà de la limite, l'appli ouvre les formules de l'événement ([PricingPage](src/components/PricingPage.js)) ; « Payer » appelle [api/checkout.js](api/checkout.js), qui vérifie le compte et l'événement, **fixe le prix** et renvoie la page de paiement Stripe (facture automatique, codes promo Stripe acceptés, mention de renonciation à la rétractation).
2. Au retour (`/?paiement=ok&session=…`), [api/confirm.js](api/confirm.js) relit la session chez Stripe (payée, même compte) et écrit `paidEvents/{uid}_{eventId}`. [api/stripe-webhook.js](api/stripe-webhook.js) fait de même sur notification de Stripe (paiements validés plus tard, onglet fermé). Le contenu de la notification n'est pas cru : seule la session relue chez Stripe compte. Rejouer une session ne l'active qu'une fois.
3. Aucune bibliothèque ajoutée : API REST de Stripe et de Firestore (compte de service, jeton signé avec `jose`).

**Mise en service (à faire une fois)** :

| Étape | Où |
|---|---|
| Statut d'entrepreneur (micro-entreprise), puis compléter les `[À COMPLÉTER]` de [public/legal/](public/legal/) et choisir un médiateur de la consommation | formalites.entreprises.gouv.fr |
| Compte Stripe ; Paramètres > Informations publiques : URL des CGV `https://<site>/legal/cgv.html` ; factures : mention « TVA non applicable, art. 293 B du CGI » | dashboard.stripe.com |
| Webhook : `https://<site>/api/stripe-webhook`, événements `checkout.session.completed` et `checkout.session.async_payment_succeeded` | Stripe > Développeurs > Webhooks |
| Compte de service : générer une clé JSON | console Firebase > Paramètres du projet > Comptes de service |
| Variables Vercel : `STRIPE_SECRET_KEY` (sk_test_… pour essayer, puis sk_live_…), `FIREBASE_SERVICE_ACCOUNT` (contenu du JSON), `SITE_URL`, `STRIPE_CGV=1` | Vercel > Settings > Environment Variables |
| Publier [firestore.rules](firestore.rules) (nouvelles limites et `paidEvents`) **en même temps** que la mise en ligne du code | console Firebase > Firestore > Règles |

Essai : carte de test Stripe `4242 4242 4242 4242`, date future, CVC quelconque (avec la clé `sk_test_…`).

**Créer un code promo** (console Firebase > Firestore > Données, en tant qu'administrateur) : collection `vouchers`, identifiant du document = le code en MAJUSCULES (6 à 40 caractères, lettres, chiffres, tirets ; choisir un code long et imprévisible), champs :

| Champ | Type | Exemple |
|---|---|---|
| `plan` | string | `full` ou `medium` |
| `maxUses` | number | `1` (usage unique) |
| `uses` | number | `0` |
| `active` | boolean | `true` |

L'utilisateur le saisit via le bouton « Code promo » du tableau de bord (compte Google requis). Un compte ne peut utiliser qu'un seul code. Pour désactiver un code : `active = false`.

**Accorder une formule à la main** (par exemple après un paiement PayPal) : collection `entitlements`, document = UID de l'utilisateur (console Firebase > Authentication), champs `plan` (`medium`/`full`), `source` = `admin`.

## Assistant IA

Variables d'environnement Vercel : `ANTHROPIC_API_KEY` (obligatoire), `AI_MODEL` (facultatif, défaut `claude-haiku-4-5`). Sans clé, l'assistant répond « non configuré ». Ne jamais mettre de clé dans une variable `REACT_APP_…` : elles sont intégrées au site publié.

## Développement

```bash
npm install --legacy-peer-deps
npm start          # http://localhost:3000
npm run build
```

## Audit du 30 octobre 2026 : ce qui a été corrigé (en production le 30/10)

- **Rien n'était sauvegardé** : l'appli écrivait dans `events/…`, refusé par les règles ; tout était perdu au rechargement. Les événements sont maintenant dans `users/{uid}/events/…`.
- **Codes promo lisibles dans le site** (dont `FULL100`, accès complet gratuit) et limite d'usage jamais vérifiée : supprimés du code, remplacés par la collection `vouchers` protégée.
- **Formule choisie par le navigateur** (bouton « Activer » sans vérification de paiement) et limites jamais appliquées : limites désormais imposées par les règles.
- **Relais IA ouvert** (`api/ai.js` : clé Anthropic utilisable par n'importe qui, n'importe quel modèle, ouvert à tous les sites). Il n'était pas encore déployé. Il est maintenant réservé aux comptes connectés, avec modèle et longueur imposés.
- Version locale du 3 avril (assistant IA, invitations, éditeur découpé) intégrée : elle n'avait jamais été poussée. Code mort retiré (ancien éditeur de 2 294 lignes, seconde page de tarifs, panneau super-admin non branché).
- Nouveau type d'événement **Loto / Quine**.
- Vercel construit en mode CI (avertissements ESLint = erreurs) : la version du 3 avril n'avait jamais pu être déployée. ESLint est désactivé au build via [.env](.env) (aucun secret dans ce fichier).

Vérifié en production le 30/10 : site sans aucun code promo, `/api/ai` refuse sans jeton (401), événement créé puis retrouvé après rechargement, ancien code `FULL100` refusé, code à usage unique accepté puis épuisé (`uses` 1/1), formule « Complet » affichée.

## Reste à faire

- **Paiement** : code prêt sur la branche `paiement-stripe` (13/12/2026), en attente du statut d'entrepreneur, du compte Stripe et des variables Vercel (voir « Paiement »).
- **Page d'invitation des invités** (`/join/…`) : utilise l'ancienne API Firebase et n'est pas couverte par les règles ; à refaire (lien partagé en lecture seule).
- **Panneau super-admin** : retiré car non branché ; à reconstruire sur les règles (`isAdmin`) si besoin.
- Prix par événement (prévu par la page de tarifs) ou par compte (actuel) : décision commerciale à prendre.
