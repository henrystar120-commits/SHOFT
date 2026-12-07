# SHOFT — Phase 1 : Business Suite & Storefront

## Ce que contient cette mise à jour

Cette livraison fait évoluer l'application Expo existante sans remplacer son socle.

- Nouvelle identité sombre premium : noir profond, surfaces anthracite et accents or.
- Navigation Expo Router simplifiée pour laisser fonctionner la navigation SHOFT intégrée à l'écran.
- Espace SHOFT BUSINESS enrichi avec des entrées vers :
  - SHOFT STORES (identité de boutique et aperçu local)
  - Catalogue produits (ajout/suppression de produits locaux)
  - Commandes
  - Finance
  - Marketing (brouillons de campagnes)
  - Analytics
  - Livraison
  - Équipe (liste locale de collaborateurs à inviter)
  - Applications
  - SHOFT AI (interface de préparation)
- Les brouillons de boutique, produits personnalisés, campagnes et membres sont sauvegardés dans le stockage local du navigateur.
- Les écrans Finance, Commandes et Analytics n'inventent pas de transactions, de ventes ou de soldes.
- L'ancien `src/app/page.js` qui contenait un écran SOCIALITY sans rapport avec SHOFT redirige désormais vers l'accueil SHOFT.
- La route Business conserve un formulaire d'inscription vendeur, avec l'identité sombre mise à jour.

## Démarrer sur Windows

Dans le dossier du projet `SHOFT` :

```powershell
npm.cmd install
npm.cmd run web -- --clear
```

Ouvre l'adresse affichée par Expo dans le terminal (souvent `http://localhost:8081`).

## Installer le patch

Extrais le ZIP à la racine du projet SHOFT en conservant les dossiers `src/` et le fichier `expo-env.d.ts`, puis accepte le remplacement des fichiers existants.

Pour GitHub, téléverse les chemins contenus dans le ZIP en conservant leur arborescence.

## Vérifications effectuées

- TypeScript : `tsc --noEmit` — réussi.
- Export Web Expo : `expo export --platform web --no-minify --max-workers 2` — réussi.

## Ce qui n'est PAS encore opérationnel en production

Le ZIP fourni contient un client Expo. Dans l'archive reçue, je n'ai trouvé ni backend commercial SHOFT, ni migrations de base de données, ni API de paiement, ni configuration d'un prestataire de paiement.

Par conséquent, les fonctions suivantes restent à connecter à des services serveur réels :
- Authentification et rôles vendeur/administrateur.
- Publication publique des boutiques et domaines personnalisés.
- Synchronisation multi-appareils des produits et stocks.
- Création/confirmation des commandes.
- Paiements, remboursements, retraits et portefeuille.
- Calcul et prélèvement effectifs de la commission de 3 %.
- Données Analytics issues de ventes réelles.
- Transporteurs et suivi réel.
- Envoi d'invitations d'équipe.
- Moteur SHOFT AI et catalogue d'applications.

Les éléments qualifiés de « local », « brouillon », « aperçu » ou « à configurer » ne sont pas présentés comme des opérations serveur. Ne branche pas de vrais paiements avant d'avoir ajouté et testé le backend, les webhooks et les contrôles de sécurité.

Cette livraison est une première phase de transformation de l'interface et des parcours Business, pas une déclaration que SHOFT est déjà un concurrent Shopify prêt pour la production.
