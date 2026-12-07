# SHOFT — projet complet

SHOFT est le projet Expo/React Native avec interface web et API Node.js. Cette archive rassemble le projet complet de base, la mise à jour des écrans de compte et vendeur, les corrections API correspondantes et la nouvelle identité visuelle noir & blanc.

## Identité visuelle intégrée

- Interface client, catalogue, panier, profil et espaces vendeur/finance en noir, blanc et gris.
- Écran Business en noir & blanc.
- Thème global et animation de démarrage monochromes.
- Navigation et éléments visuels conservés ; aucune fonctionnalité retirée volontairement par la mise à jour visuelle.

## Démarrage local sous Windows

1. Extraire le dossier `SHOFT` et ouvrir PowerShell dans ce dossier (celui qui contient `package.json`).
2. Installer les dépendances : `npm.cmd install`.
3. Terminal 1 : `npm.cmd run api` (laisser le terminal ouvert).
4. Terminal 2 : `npm.cmd run web -- --clear`.
5. Ouvrir l'adresse locale affichée par Expo.

L'API locale répond sur `http://127.0.0.1:4000/health`. Les données de développement sont écrites dans `backend/data/shoft-db.json`.

## Vérification et build web

- Vérifier la palette : `npm.cmd run check:monochrome`.
- Vérifier la syntaxe du serveur : `npm.cmd run api:check`.
- Tester les principales routes : `npm.cmd run test:api`.
- Construire le site statique : `npm.cmd run build` (sortie dans `dist/`).

## Déploiement GitHub / Vercel

Consulter `README_DEPLOIEMENT_GITHUB_VERCEL_FR.md`. Le dépôt GitHub vide doit recevoir le contenu du dossier `SHOFT`, pas le ZIP lui-même.

## Important — API et paiements

Le fichier `vercel.json` déploie le frontend web statique. Le serveur `backend/server.mjs` est un service Node distinct : il doit être hébergé séparément puis son URL HTTPS doit être renseignée dans `EXPO_PUBLIC_API_URL` au moment du build du frontend. Le backend fourni utilise actuellement un fichier JSON local et des sessions en mémoire ; il s'agit d'une fondation de développement, pas d'un stockage de production multi-instance. Aucun prestataire de paiement réel n'est configuré et aucune transaction réelle ne doit être considérée comme activée.

Ne jamais téléverser un fichier `.env` réel, un mot de passe, une clé privée ou des données de comptes.
