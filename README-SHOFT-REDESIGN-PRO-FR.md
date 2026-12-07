# SHOFT — Refonte visuelle Professional Glass

## Direction artistique

SHOFT adopte une interface e-commerce plus sobre et professionnelle, inspirée des standards des grandes plateformes marchandes :
- fond blanc cassé / gris très clair ;
- surfaces blanches légèrement translucides ;
- navigation claire avec séparateurs discrets ;
- cartes et panneaux aux bordures fines ;
- typographie graphite et hiérarchie plus nette ;
- boutons principaux graphite, boutons secondaires gris clair ;
- bannières claires et neutres, avec contraste élevé ;
- adaptation de l'espace Business, des formulaires vendeur et des vues d'administration.

Le rendu vise une sensation de verre dépoli légère, sans transparence excessive qui nuirait à la lisibilité.

## Préservation fonctionnelle

Cette livraison est une refonte de présentation. Elle conserve les routes, états React, appels API, logique de panier, favoris, recherche, catalogue, espace vendeur, authentification, commandes et logique serveur du projet source. Le backend `backend/server.mjs` n'a pas été modifié.

## Installation Windows / GitHub

1. Extraire l'archive.
2. Ouvrir le dossier `SHOFT` obtenu.
3. Envoyer **tout le contenu** de ce dossier à la racine du dépôt GitHub `henrystar120-commits/SHOFT` (pas le dossier parent imbriqué).
4. Commit : `SHOFT professional white glass redesign`.
5. Sur le PC, dans le dossier du projet :

```powershell
npm.cmd install
npm.cmd run check:monochrome
npm.cmd run api:check
npm.cmd run build
```

Pour lancer l'API localement dans un terminal : `npm.cmd run api`.

## Contrôles exécutés lors de la préparation

- Vérification monochrome : réussie (palette en niveaux de gris).
- Syntaxe du serveur Node : réussie.
- Le build Expo complet doit être exécuté sur la machine de développement après installation des dépendances.

Aucun fichier `.env`, secret, dossier `.git` ou `node_modules` n'est inclus.
