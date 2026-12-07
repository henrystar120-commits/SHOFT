# SHOFT API — fondation de développement

## Démarrer en local

Depuis la racine du projet : `npm.cmd run api`. L'API écoute sur `http://127.0.0.1:4000`; test : `/health`.

Pour le web Expo local, `SHOFT_WEB_ORIGIN` doit correspondre exactement à l'origine du navigateur, par exemple `http://localhost:8081`.

## Routes livrées

- Authentification : inscription, connexion, déconnexion, session courante, mise à jour du profil et changement de mot de passe.
- Boutiques : lecture et mise à jour de la boutique du compte vendeur.
- Catalogue : lecture publique des produits/boutiques et gestion privée des produits du vendeur.
- Commandes : création d'une commande impayée et lecture des commandes du client/vendeur.
- Finance : résumé du journal financier après événement de paiement confirmé.
- Paiement : le checkout retourne volontairement `501` tant qu'aucun prestataire n'est configuré. Le webhook de démonstration exige un secret serveur mais n'est pas une intégration PSP.

Les routes métier utilisent `Authorization: Bearer <token>`. Les mots de passe sont dérivés avec `scrypt`.

## Limites avant production

La persistance actuelle est un fichier JSON local (`backend/data/shoft-db.json`) et les sessions sont en mémoire. Cela ne convient pas à un déploiement multi-instance ou à des transactions réelles. Avant lancement commercial, remplacer ce stockage par une base persistante, ajouter les sessions durables, sauvegardes, contrôles d'accès et tests de sécurité, puis intégrer un prestataire de paiement dont les webhooks sont vérifiés cryptographiquement. Ne jamais utiliser le webhook de démonstration pour confirmer un paiement réel.
