# SHOFT — Phase 2 : vraie fondation serveur

Cette mise à jour ajoute une API locale indépendante de l'interface Expo : comptes marchands, authentification par jeton, création de boutique, gestion des produits, commandes en attente, calcul de commission côté serveur et journal financier basé sur les confirmations reçues.

## Installation / démarrage (Windows PowerShell)

À la racine de SHOFT :

```powershell
npm.cmd install
npm.cmd run api
```

L'API démarre sur `http://127.0.0.1:4000`. Dans un autre terminal, lancer le frontend :

```powershell
npm.cmd run web -- --clear
```

Vérifier `http://127.0.0.1:4000/health`.

Pour utiliser l'API depuis un frontend sur une origine différente, définir `SHOFT_WEB_ORIGIN` avant le démarrage de l'API. Le client HTTP partagé est disponible dans `src/lib/shoft-api.ts`; les écrans Phase 1 ne sont pas encore basculés automatiquement vers cette API, afin de ne pas casser leur mode local existant.

## Ce qui fonctionne

- Inscription et connexion marchands avec mots de passe hachés via `scrypt`.
- Sessions Bearer expirant après 14 jours (mémoire serveur, donc invalidées au redémarrage).
- Boutique privée, produits et stock gérés côté serveur.
- Commandes créées en attente, sans débit automatique.
- Commission SHOFT de 3 % calculée côté serveur.
- Journal financier créé seulement après une confirmation de paiement serveur autorisée.
- Protection de base : limites de requêtes, taille de corps, CORS d'origine configurée, validation et écritures atomiques.
- Test automatisé de parcours : `node backend/test/smoke.mjs`.

## Ce qui n'est PAS encore activé

Aucun prestataire Mobile Money/carte n'est intégré. `/api/payments/checkout` répond volontairement `501`; aucun vrai paiement, retrait, remboursement ou transfert n'est possible. Le webhook fourni est un point de développement protégé par secret partagé, pas une validation conforme à un PSP : il doit être remplacé par la vérification de signature officielle du prestataire retenu avant toute utilisation publique.

Le stockage est un fichier JSON local et non une base PostgreSQL. Les sessions ne survivent pas au redémarrage. Il faut encore migrer vers PostgreSQL, ajouter des migrations, rôles détaillés, invitations d'équipe, publication publique des boutiques, paiements réels, webhooks signés/idempotents, remboursements, retraits, livraison, analytics et déploiement HTTPS avant une ouverture commerciale.
