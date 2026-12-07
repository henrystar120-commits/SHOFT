# Envoyer SHOFT sur GitHub puis Vercel

## 1. Préparer l'archive

1. Télécharge `SHOFT-TOTAL-NOIR-BLANC-COMPLET.zip`.
2. Clic droit → **Extraire tout**.
3. Ouvre le dossier extrait `SHOFT`. Tu dois voir `package.json`, `app.json`, `src`, `backend`, `assets` et `vercel.json`.

## 2. Dépôt GitHub vide

Un dépôt vide n'a pas encore de branche `main`. Il faut créer le premier commit avant l'écran d'envoi de fichiers :

1. Ouvre `https://github.com/henrystar120-commits/SHOFT`.
2. Dans la section **Quick setup**, clique sur **creating a new file**.
3. Nomme le fichier `README.md` et écris `# SHOFT`.
4. Clique **Commit changes** pour créer la branche `main`.

## 3. Envoyer le projet complet

1. Ouvre `https://github.com/henrystar120-commits/SHOFT/upload/main`.
2. Depuis le dossier extrait `SHOFT`, sélectionne tout son CONTENU (pas le dossier parent, ni le ZIP) : `package.json`, `app.json`, `src`, `backend`, `assets`, etc.
3. Glisse cette sélection dans la zone GitHub. Attends la fin du chargement.
4. En bas, message : `SHOFT complete project - monochrome update`.
5. Clique **Commit changes**. Accepte le remplacement de `README.md` si GitHub le demande.

Si le navigateur ne prend pas le glisser-déposer de dossiers, envoie les fichiers par petits groupes en conservant exactement les dossiers `src`, `backend` et `assets`. Ne téléverse pas `node_modules`, `.git`, `.expo`, `dist` ou un fichier `.env` réel.

## 4. Relier Vercel

1. Dans Vercel, importe le dépôt GitHub `henrystar120-commits/SHOFT`.
2. Laisse le Root Directory sur `./` (le `package.json` doit être à la racine du dépôt).
3. Build Command : `npm run build`. Output Directory : `dist`. Ces valeurs sont déjà dans `vercel.json`.
4. Ajoute `EXPO_PUBLIC_API_URL` avec l'URL HTTPS du backend SHOFT hébergé séparément, puis redéploie.

## 5. Limite à connaître

Le fichier `vercel.json` ne déploie que le frontend statique. `backend/server.mjs` doit tourner sur un hébergeur Node compatible. Le backend livré utilise un fichier JSON local et des sessions en mémoire ; avant une vraie boutique en production, il faudra le remplacer par une base de données persistante et des sessions durables. Le paiement est désactivé tant qu'un prestataire réel et la vérification de ses webhooks ne sont pas intégrés.
