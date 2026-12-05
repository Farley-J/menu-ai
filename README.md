# MenuSafe (TECH 60711)

Application web et mobile : importer un menu de restaurant (PDF ou photo), choisir des restrictions alimentaires, obtenir des plats classés (**recommandé / à vérifier / déconseillé**) avec justifications.

## Sommaire

- [Aperçu du prototype web](#aperçu-du-prototype-web)
- [Menus de test](#menus-de-test)
- [Interfaces de l’application](#interfaces-de-lapplication)
- [Architecture](#architecture)
- [Prérequis](#prérequis)
- [Démarrage local](#démarrage-local)
- [Tester sur un téléphone](#tester-sur-un-téléphone-expo-go)
- [Variables d’environnement](#variables-denvironnement)
- [Dépannage](#dépannage)
- [Sécurité et coûts](#sécurité-et-coûts)

## Aperçu du prototype web

Une démonstration vidéo du parcours web (import du menu → restrictions → résultats) est disponible ici :

**[VideoPrototype.mp4](./VideoPrototype.mp4)** — aperçu du résultat sur l’interface web.


## Menus de test

Les PDF suivants, placés dans le dossier [`menus-test/`](./menus-test/), ont été utilisés pour **tester l’application** (web et pipeline d’analyse), notamment sur des menus dans plusieurs langues :

| Fichier | Langue |
|---|---|
| [`menu_francais.pdf`](./menus-test/menu_francais.pdf) | Français |
| [`menu_anglais.pdf`](./menus-test/menu_anglais.pdf) | Anglais |
| [`menu_espagnol.pdf`](./menus-test/menu_espagnol.pdf) | Espagnol |
| [`menu_arabe.pdf`](./menus-test/menu_arabe.pdf) | Arabe |
| [`menu_japonais.pdf`](./menus-test/menu_japonais.pdf) | Japonais |

Pour reproduire un test : démarrer le backend + le frontend, ouvrir [http://localhost:3000](http://localhost:3000), importer l’un de ces fichiers et sélectionner une ou plusieurs restrictions.

## Interfaces de l’application

MenuSafe propose **deux interfaces clientes** qui partagent le **même backend** d’analyse. L’objectif métier est le même partout : aider une personne avec des restrictions alimentaires à comprendre rapidement quels plats d’un menu sont compatibles, à vérifier, ou à éviter.

```text
┌─────────────────────┐     ┌──────────────────────┐
│  Interface WEB      │     │  Interface MOBILE    │
│  Next.js (:3000)    │     │  Expo / Expo Go      │
│  PDF ou photo       │     │  Photo (caméra /     │
│  + pages pitch      │     │   galerie)           │
└──────────┬──────────┘     └──────────┬───────────┘
           │                           │
           └─────────────┬─────────────┘
                         ▼
              FastAPI  POST /api/analyze-menu
                         ▼
              Analyse IA + classement des plats
```

### 1. Interface web (navigateur)

URL locale : [http://localhost:3000](http://localhost:3000)

Parcours principal :

| Écran | Route | Rôle |
|---|---|---|
| **Accueil** | `/` | Téléverser un menu (PDF ou image), choisir un profil pitch optionnel, sélectionner une ou plusieurs restrictions, lancer l’analyse |
| **Analyse en cours** | `/analyzing` | État de chargement pendant l’appel au backend |
| **Résultats** | `/results` | Liste des plats classés (**recommandé / à vérifier / déconseillé**), justifications par restriction, éventuelle carte d’aide pour le serveur (menus non FR/EN) |
| **Erreur** | `/error-analysis` | Message clair si l’analyse échoue (fichier, serveur, clé API, etc.) |

Pages complémentaires (démo / pitch produit, données locales dans le navigateur — pas de base de données) :

| Écran | Route | Rôle |
|---|---|---|
| **Historique** | `/history` | Retrouver des analyses récentes déjà faites sur cet appareil |
| **Plats sauvegardés** | `/saved` | Consulter les plats marqués comme favoris |
| **Offres** | `/pricing` | Présenter les formules (découverte / abonnement) du modèle d’affaires |

Navigation : menu latéral (Accueil, Historique, Plats sauvegardés, Offres).

**À retenir pour le web :** idéal pour importer un **PDF** de menu (site du restaurant) avant d’arriver à table, et pour démontrer le produit complet (résultats + historique + offres).

### 2. Interface mobile (Expo Go)

Lancement : Metro sur [http://localhost:8081](http://localhost:8081), puis scan du QR code avec **Expo Go**.

Écrans de l’app mobile :

| Écran | Rôle |
|---|---|
| **Accueil** | Photographier la carte ou choisir une image en galerie, sélectionner les restrictions, voir le bandeau **Serveur OK / Injoignable** |
| **Analyse** | Attente pendant l’appel API |
| **Résultats** | Même logique de classement et de justifications que le web ; affichage de la carte serveur si présente |
| **Erreur** | Message actionnable si l’analyse ou le réseau échoue |

**À retenir pour le mobile :** pensé pour un usage **à table** (photo de la carte), sur le même Wi‑Fi que le PC qui héberge le backend.

### 3. Ce qui est commun aux deux interfaces

- Même catalogue de restrictions : `dairy_free`, `gluten_free`, `peanuts`, `tree_nuts`, `shellfish`, `vegetarian`, `vegan`, `pork_free`
- Même endpoint : `POST /api/analyze-menu`
- Même lecture des résultats : statuts `PASS` / `FAIL` / `UNKNOWN` → recommandation **recommandé / à vérifier / déconseillé**
- Aucun appel OpenAI depuis le navigateur ou le téléphone : seule l’API FastAPI est contactée

### 4. Backend (pas une interface utilisateur)

Le backend (`backend/`, port **8001**) n’est pas une UI : c’est le service d’API consommé par le web et le mobile (`/health`, `/api/restrictions`, `/api/analyze-menu`).

## Architecture

```text
Navigateur (Next.js, :3000) ┐
                            ├→ FastAPI (:8001)  POST /api/analyze-menu
App mobile (Expo, :8081)    ┘        │
                                     ▼
                         backend/app  (validation, contrat public, classement)
                                     │
                                     ▼
                         backend/AI   (extraction + analyse par IA)  →  OpenAI
```

| Service | Dossier | Techno | URL locale |
|---|---|---|---|
| Backend | `backend/` | FastAPI (Python) | http://127.0.0.1:8001 |
| Web | `frontend/` | Next.js, React, TypeScript, Tailwind | http://localhost:3000 |
| Mobile | `mobile/` | Expo / React Native (Expo Go) | Metro http://localhost:8081 |

### Structure

```text
backend/
  app/
    main.py          # routes FastAPI, CORS, validation des entrées
    schemas/menu.py  # contrat public (MenuAnalysisResponse)
    services/
      ai_service.py  # pont vers le module AI
      scoring.py     # PASS/FAIL/UNKNOWN → RECOMMENDED / VERIFY / NOT_RECOMMENDED
  AI/                # module d’analyse IA (pipeline, prompts, garde-fous)
frontend/            # pages Next.js (app/), composants, client HTTP
mobile/              # écrans Home, Analyzing, Results, Error
VideoPrototype.mp4   # aperçu vidéo du prototype web
menus-test/          # menus PDF utilisés pour les tests (plusieurs langues)
```

### Flux d’une analyse

1. L’utilisateur choisit un fichier (PDF, JPG, PNG, WEBP, 20 Mo max) et une ou plusieurs restrictions.
2. Le client envoie `POST /api/analyze-menu` en `multipart/form-data` : `file` + `restrictions` (liste JSON d’identifiants).
3. Le backend valide le fichier et les identifiants, puis appelle le module `backend/AI`.
4. Pour chaque plat et chaque restriction, l’IA renvoie un statut `PASS` / `FAIL` / `UNKNOWN` avec une justification.
5. `scoring.py` en déduit la recommandation du plat et trie la liste.
6. Le client affiche les résultats. Côté web, historique et favoris restent dans le stockage du navigateur (pas de base de données).

### API

| Méthode | Route | Rôle |
|---|---|---|
| GET | `/health` | `{"status":"ok","openai_configured":true\|false}` |
| GET | `/api/restrictions` | catalogue des restrictions (`id` → description) |
| POST | `/api/analyze-menu` | analyse d’un menu |

Réponse de `/api/analyze-menu` : `restaurant_name`, `menu_language`, `server_alert` (message optionnel à montrer au serveur, jamais pour un menu FR/EN) et `meals[]` (`name`, `original_name`, `description`, `ingredients`, `restriction_checks[]`, `recommendation`).

## Prérequis

| Outil | Version | Pour |
|---|---|---|
| Python | 3.10+ | backend |
| Node.js + npm | 20+ (LTS) | frontend et mobile |
| Clé API OpenAI | — | analyse des menus (sans elle, `/api/analyze-menu` répond 503) |
| Expo Go (téléphone) | compatible Expo SDK 58 | test mobile sur appareil physique |
| Compte Expo | — | si Expo le demande (`npx expo login`) |

Placer le projet dans un dossier **local non synchronisé** (pas OneDrive / Dropbox / iCloud) limite les problèmes de `node_modules` et de venv Python.

## Démarrage local

Ouvrir **trois terminaux** à la racine du projet. Ordre : **backend → frontend → mobile**.

### 1. Backend (port 8001)

Windows (PowerShell) :

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
# Éditer backend\.env et renseigner OPENAI_API_KEY
uvicorn app.main:app --reload --host 0.0.0.0 --port 8001
```

macOS / Linux :

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Éditer backend/.env et renseigner OPENAI_API_KEY
uvicorn app.main:app --reload --host 0.0.0.0 --port 8001
```

Vérification : [http://127.0.0.1:8001/health](http://127.0.0.1:8001/health) doit renvoyer `{"status":"ok","openai_configured":true}`.

> Port **8001** (pas 8000). `--host 0.0.0.0` rend l’API joignable depuis un téléphone sur le même réseau.
>
> Si `Activate.ps1` est refusé : `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, ou lancer directement `.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8001`.

### 2. Frontend web (port 3000)

```powershell
cd frontend
copy .env.example .env.local    # macOS/Linux : cp .env.example .env.local
npm install
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000).

### 3. Mobile Expo (port 8081)

```powershell
cd mobile
copy .env.example .env          # macOS/Linux : cp .env.example .env
npm install
npx expo login                  # si un compte Expo est demandé
npm start
```

Scanner le QR code avec Expo Go.

## Tester sur un téléphone (Expo Go)

Le téléphone ne peut pas utiliser `127.0.0.1` : il faut l’**adresse IP du PC sur le réseau local**.

1. PC et téléphone sur le **même Wi‑Fi**.
2. Trouver l’IP du PC : `ipconfig` (Windows) ou `ipconfig getifaddr en0` (macOS) / `hostname -I` (Linux).
3. Dans `mobile/.env` : `EXPO_PUBLIC_API_URL=http://<IP-du-PC>:8001`
4. **Redémarrer Expo** après modification du `.env`.
5. Rescanner le QR code. Le bandeau **Serveur OK** confirme que l’API est joignable.

Si le téléphone n’atteint pas l’API : vérifier le Wi‑Fi, le pare-feu (ports **8001** et **8081**), ou exposer l’API via un tunnel (`cloudflared` / `ngrok`) et mettre l’URL HTTPS dans `EXPO_PUBLIC_API_URL`.

Émulateur Android : `http://10.0.2.2:8001`. Simulateur iOS : `http://127.0.0.1:8001`.

## Variables d’environnement

| Fichier | Variable | Exemple |
|---|---|---|
| `backend/.env` | `OPENAI_API_KEY` | `sk-...` |
| `frontend/.env.local` | `NEXT_PUBLIC_API_URL` | `http://127.0.0.1:8001` |
| `mobile/.env` | `EXPO_PUBLIC_API_URL` | `http://127.0.0.1:8001` ou `http://<IP-du-PC>:8001` |

Copier les `.env.example`. Ne jamais committer les `.env`.

## Dépannage

| Symptôme | Cause probable / solution |
|---|---|
| `/health` → `openai_configured: false`, ou erreur 503 à l’analyse | `OPENAI_API_KEY` absente ou vide dans `backend/.env` ; redémarrer le backend |
| Le frontend affiche « Impossible de joindre le serveur » | Backend arrêté ou mauvais port ; vérifier `/health` et `NEXT_PUBLIC_API_URL` |
| Mobile : bandeau serveur rouge / « Injoignable » | Mauvaise IP dans `mobile/.env`, Wi‑Fi différent, pare-feu, ou Expo non redémarré |
| `Activate.ps1` refusé | Voir la note de politique d’exécution plus haut |
| Port 8001 / 3000 / 8081 déjà utilisé | Arrêter l’ancien processus (`Get-NetTCPConnection -LocalPort 8001` pour trouver le PID) |
| `npm install` signale des vulnérabilités | Sans incidence pour un usage local ; ne pas lancer `npm audit fix --force` sans vérifier |

## Sécurité et coûts

- Aucune clé OpenAI dans le frontend ni le mobile.
- Les clients appellent uniquement FastAPI.
- CORS ouvert (`*`) pour le développement local : à restreindre avant un déploiement public.
- Chaque analyse consomme des crédits OpenAI ; limite de fichier : 20 Mo.
