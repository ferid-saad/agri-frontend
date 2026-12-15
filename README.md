# agri-frontend

Interface web du projet **AgriIrrigation**, une application de suivi de l'irrigation agricole à architecture microservices.

Projet semestriel du Master DevOps & Cloud, ISET Tozeur, année universitaire 2026 / 2027.

## Rôle dans l'architecture

| Composant | Rôle | Dépôt |
|---|---|---|
| **agri-frontend** (ce dépôt) | Interface web et point d'entrée (Nginx) | `agri-frontend` |
| auth-service | Inscription, connexion, jetons JWT | `agri-auth-service` |
| irrigation-service | Parcelles, planning d'arrosage | `agri-irrigation-service` |
| reporting-service | Statistiques et historique | `agri-reporting-service` |

Les manifests Kubernetes de l'ensemble sont dans le dépôt `agri-gitops`.

L'interface est une page HTML, CSS et JavaScript pur, sans framework. Elle est servie par **Nginx**, qui joue aussi le rôle de reverse proxy : le navigateur ne connaît qu'une seule adresse, et Nginx redirige les appels vers les bons services. Cela évite le problème du CORS sans modifier les services. Dans Kubernetes, l'objet Ingress reprendra ce rôle de routage.

| Adresse appelée par le navigateur | Destination |
|---|---|
| `/` | Page web (fichiers statiques) |
| `/api/auth/...` | auth-service (port 3000) |
| `/api/irrigation/...` | irrigation-service (port 3001) |

## Fonctionnalités

- Inscription et connexion (le jeton JWT est conservé dans `sessionStorage`)
- Liste des parcelles de l'utilisateur, ajout d'une parcelle (nom, surface en hectares, culture) et suppression avec confirmation
- Planification d'un arrosage en choisissant la parcelle dans une liste (date, durée, volume prévu)
- Liste des arrosages avec le volume prévu, le volume réel et l'écart entre les deux
- Saisie de la consommation réelle de chaque arrosage directement dans le tableau
- Messages de succès et d'erreur ; déconnexion automatique si le jeton a expiré (réponse `401`)

Chaque utilisateur ne voit que ses propres données : le filtrage est fait côté serveur, à partir du jeton. L'interface suppose qu'`irrigation-service` expose les routes `GET`, `PATCH` et `DELETE` (stories SCRUM-12, SCRUM-13 et SCRUM-26).

## Prérequis

- Git
- Docker (Docker Desktop doit être démarré)
- auth-service et irrigation-service en fonctionnement sur les ports 3000 et 3001, avec PostgreSQL

## Installation

```bash
git clone https://github.com/ferid-saad/agri-frontend.git
cd agri-frontend
```

## Lancer l'interface

Démarrer d'abord les deux services (`npm start` dans `agri-auth-service` et dans `agri-irrigation-service`), puis lancer Nginx dans le dossier `agri-frontend`.

Sous PowerShell :

```powershell
docker run -d --name agri-frontend -p 8080:80 -v "${PWD}\public:/usr/share/nginx/html:ro" -v "${PWD}\nginx.conf:/etc/nginx/conf.d/default.conf:ro" nginx:alpine
```

Sous Linux ou macOS :

```bash
docker run -d --name agri-frontend -p 8080:80 \
  -v "$PWD/public:/usr/share/nginx/html:ro" \
  -v "$PWD/nginx.conf:/etc/nginx/conf.d/default.conf:ro" \
  nginx:alpine
```

Ouvrir ensuite **http://localhost:8080**.

Arrêter et supprimer le conteneur :

```bash
docker rm -f agri-frontend
```

> `host.docker.internal` (utilisé dans `nginx.conf`) désigne la machine hôte depuis le conteneur. Il fonctionne avec Docker Desktop. Un Dockerfile dédié et la configuration Kubernetes seront ajoutés aux étapes suivantes du projet.

## Scénario d'utilisation

1. Saisir un email et un mot de passe de 6 caractères minimum, puis cliquer sur **Créer un compte**.
2. Cliquer sur **Se connecter**.
3. Ajouter une parcelle : elle apparaît dans le tableau « Mes parcelles ».
4. Planifier un arrosage en choisissant la parcelle dans la liste.
5. Saisir la consommation réelle dans la ligne de l'arrosage et cliquer sur **Enregistrer** : l'écart avec le volume prévu s'affiche (par exemple −10 L pour 990 L réels sur 1 000 L prévus).
6. Supprimer une parcelle de test avec le bouton **Supprimer** (une confirmation est demandée ; ses arrosages sont supprimés aussi).
7. Se connecter avec un autre compte : les tableaux sont vides, car les données du premier utilisateur ne sont pas visibles.

## Sécurité

- Les messages sont affichés avec `textContent` et non `innerHTML`, ce qui évite l'injection de code dans la page (XSS)
- Le jeton JWT est conservé dans `sessionStorage` : il disparaît à la fermeture de l'onglet (un cookie `HttpOnly` serait plus sûr en production)
- Les contrôles de sécurité restent côté serveur : l'interface ne remplace pas la vérification du jeton dans chaque service

## Structure du projet

```
agri-frontend/
├── public/
│   ├── index.html     # Page : connexion, parcelles, arrosages
│   ├── style.css      # Mise en forme
│   └── app.js         # Appels aux API, gestion du jeton
├── nginx.conf         # Fichiers statiques et reverse proxy
└── README.md
```

## Workflow Git

| Branche | Usage |
|---|---|
| `main` | Code stable |
| `develop` | Intégration |
| `feature/SCRUM-<n>-<description>` | Une branche par ticket Jira |

Chaque fonctionnalité est intégrée dans `develop` par une pull request relue. Les messages de commit commencent par la clé du ticket Jira, par exemple `SCRUM-23: interface web (connexion, parcelles, arrosages)`.

## Avancement

| Fonctionnalité (epic Interface) | État |
|---|---|
| Inscription et connexion depuis l'interface | Terminé |
| Ajout d'une parcelle et planification d'un arrosage | Terminé |
| Liste des parcelles et des arrosages, choix de la parcelle par liste | Terminé |
| Saisie de la consommation réelle avec l'écart prévu / réel | Terminé |
| Suppression d'une parcelle avec confirmation | Terminé |
| Dockerfile, pipeline CI avec Trivy, déploiement Kubernetes | À faire |

## Auteur

Ferid Saad, Master DevOps & Cloud, ISET Tozeur.