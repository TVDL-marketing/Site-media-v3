Prototype Media Center privé Trigano VDL (statique vanilla)

1) Ouverture locale
- Décompressez le dossier.
- Ouvrez `index.html` directement dans un navigateur moderne.
- Si votre navigateur bloque `fetch` en `file://`, lancez un serveur local simple :
  - `python -m http.server 8080`
  - puis ouvrez `http://localhost:8080`

2) Rôles de démo à tester
- Personnel Trigano VDL (`staff`) : accès complet (toutes marques, catégories, contenus, outil fiche prix).
- Distributeur / Agent (`dealer`) : accès catalogues, photos, vidéos, implantations, documents vendeur, outil fiche prix.
- Presse spécialisée (`press-specialized`) : accès photos HD, vidéos, brochures + quelques contenus techniques presse.
- Presse généraliste (`press-general`) : accès photos HD, vidéos, brochures (sans contenus techniques restreints).

3) Fonctionnalités implémentées
- Login obligatoire (mode démo sans backend) avec rôle simulé.
- Sélection de marque avec cartes premium cliquables.
- Dashboard marque avec cartes catégories + compteurs.
- Header fixe (recherche globale, switch marque, badge utilisateur/rôle, déconnexion).
- Sidebar desktop pliable (drawer mobile), accès rapide catégorie / filtre 2026 / outil.
- Liste de contenus : recherche intelligente, filtres dynamiques (année, type, modèle, langue), chips tags, vue grille/liste.
- Gestion des droits par rôle : contenu masqué/neutralisé selon autorisation.
- Sélection multi-fichiers + simulation de téléchargement ZIP.
- Page détail contenu (aperçu image/pdf/vidéo simulé + métadonnées + actions).
- Outil “Génération fiche prix 2026” redesigné : saisie options, calcul dynamique prix/poids, aperçu imprimable.
- États UX : chargement, vide, erreur fictive, toasts, micro-interactions et transitions.
- Données locales JSON réalistes : 6 marques, 96 contenus multilingues, multi-modèles, forte part 2026.

4) Limites connues
- ZIP simulé (génération factice via blob local).
- PDF simulé (aperçu HTML + `window.print()`).
- Authentification purement front-end (pas de sécurité serveur réelle).
