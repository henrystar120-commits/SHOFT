# SHOFT — Patch identité noir & blanc

## Objectif

Appliquer une identité monochrome cohérente à l'interface SHOFT :
- surfaces principales blanches ;
- textes noirs et gris neutres ;
- boutons et actions principales noirs avec libellés blancs ;
- cartes, champs, séparateurs et arrière-plans secondaires en nuances de gris ;
- aucune couleur d'accent bleue, verte, rouge ou dorée dans les écrans concernés.

## Fichiers inclus

- `src/app/index.tsx` — accueil, catalogue, panier, profil, espaces vendeur et finance intégrés à l'écran principal.
- `src/app/business.tsx` — création/configuration de boutique.
- `src/components/themed-text.tsx` — liens et typographie des composants thémés de secours.

## Application

Extraire le contenu de ce ZIP directement à la racine du dossier `SHOFT` et accepter le remplacement des trois fichiers. Les chemins sont déjà relatifs à la racine du projet.

## Préservation

Ce patch est visuel : il ne modifie ni `backend/`, ni les routes API, ni les données, ni les règles de commande, de compte ou de commission. Il n'ajoute aucune dépendance et ne demande aucune migration.

Le patch a été construit à partir des derniers fichiers SHOFT disponibles dans la bibliothèque de conversation (source Account UI du 6 décembre 2026). Le projet local actuel n'étant pas directement monté dans cette session, vérifie que ces trois chemins correspondent bien à la version de ton dossier avant de remplacer les fichiers.

## Contrôle local facultatif

Depuis la racine du projet, exécute :

```powershell
node .\scripts\check-shoft-monochrome-theme.mjs
```

Le script vérifie que les codes couleur des trois fichiers livrés restent strictement monochromes.
