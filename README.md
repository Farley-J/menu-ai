# MenuSafe (TECH 60711)

Application web et mobile : importer un menu de restaurant (PDF ou photo), choisir des restrictions alimentaires, obtenir des plats classés (**recommandé / à vérifier / déconseillé**) avec justifications.

## Sommaire

- [Architecture](#architecture)
- [Prérequis](#prérequis)
- [Démarrage local](#démarrage-local)
- [Tester sur un téléphone](#tester-sur-un-téléphone-expo-go)
- [Variables d’environnement](#variables-denvironnement)
- [Dépannage](#dépannage)
- [Runbook pour un agent IA / nouvelle session](#runbook-pour-un-agent-ia--nouvelle-session)
- [Sécurité et coûts](#sécurité-et-coûts)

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

Trois applications indépendantes, **un seul backend** :

| Service | Dossier | Techno | URL locale |
|---|---|---|---|
| Backend | `backend/` | FastAPI (Python) | http://127.0.0.1:8001 |
| Web | `frontend/` | Next.js, React, TypeScript, Tailwind | http://localhost:3000 |
| Mobile | `mobile/` | Expo / React Native (Expo Go) | Metro http://localhost:8081 |

Les clients ne parlent **jamais** directement à OpenAI : la clé reste côté backend (`OPENAI_API_KEY`). Web et mobile n’ont besoin que de l’URL du backend.

### Structure

```text
backend/
  app/
    main.py          # routes FastAPI, CORS, validation des entrées
    schemas/menu.py  # contrat public (MenuAnalysisResponse)
    services/
      ai_service.py  # pont vers le module AI (aucun appel OpenAI ici sauf création du client)
      scoring.py     # PASS/FAIL/UNKNOWN → RECOMMENDED / VERIFY / NOT_RECOMMENDED
  AI/                # module d’analyse IA (pipeline, prompts, garde-fous, catalogue de restrictions)
    settings.py      # modèle OpenAI, limites, catalogue RESTRICTIONS
frontend/            # pages Next.js (app/), composants, lib/api.ts (client HTTP)
mobile/              # App.tsx, src/screens (Home, Analyzing, Results, Error), src/lib/api.ts
Restrictions alimentaires.txt   # liste des restrictions prises en charge (notes)
```

### Flux d’une analyse

1. L’utilisateur choisit un fichier (PDF, JPG, PNG, WEBP, 20 Mo max) et une ou plusieurs restrictions.
2. Le client envoie `POST /api/analyze-menu` en `multipart/form-data` : `file` + `restrictions` (liste JSON d’identifiants, ex. `["vegan","peanuts"]`).
3. Le backend valide le fichier et les identifiants, puis appelle le module `backend/AI` (lecture du menu, extraction des plats, vérification de chaque restriction).
4. Pour chaque plat et chaque restriction, l’IA renvoie un statut `PASS` / `FAIL` / `UNKNOWN` avec une justification.
5. `backend/app/services/scoring.py` en déduit la recommandation du plat : au moins un `FAIL` → **déconseillé** ; sinon au moins un `UNKNOWN` → **à vérifier** ; sinon **recommandé**. Les plats sont triés dans cet ordre.
6. Le client affiche les résultats. Côté web, le résultat courant, l’historique et les plats sauvegardés sont gardés dans le stockage du navigateur ; il n’y a pas de base de données.

### API

| Méthode | Route | Rôle |
|---|---|---|
| GET | `/health` | `{"status":"ok","openai_configured":true\|false}` |
| GET | `/api/restrictions` | catalogue des restrictions (`id` → description) |
| POST | `/api/analyze-menu` | analyse d’un menu (voir ci-dessus) |

Réponse de `/api/analyze-menu` : `restaurant_name`, `menu_language`, `server_alert` (message optionnel à confirmer auprès du serveur, jamais pour un menu FR/EN) et `meals[]` (`name`, `original_name`, `description`, `ingredients`, `restriction_checks[]`, `recommendation`).

Restrictions disponibles : `dairy_free`, `gluten_free`, `peanuts`, `tree_nuts`, `shellfish`, `vegetarian`, `vegan`, `pork_free` (source de vérité : `backend/AI/settings.py`).

## Prérequis

| Outil | Version | Pour |
|---|---|---|
| Python | 3.10+ | backend |
| Node.js + npm | 20+ (LTS) | frontend et mobile |
| Clé API OpenAI | — | analyse des menus (sans elle, `/api/analyze-menu` répond 503) |
| Expo Go (téléphone) | compatible Expo SDK 58 | test mobile sur appareil physique |
| Compte Expo | — | si Expo le demande (`npx expo login`) |

Placer le projet dans un dossier **local non synchronisé** (pas OneDrive / Dropbox / iCloud) : les synchronisations peuvent bloquer des DLL du venv Python et ralentir `node_modules`.

## Démarrage local

Ouvrir **trois terminaux** à la racine du projet. Ordre : **backend → frontend → mobile**. Chaque service garde son terminal occupé tant qu’il tourne.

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

Vérification : [http://127.0.0.1:8001/health](http://127.0.0.1:8001/health) doit renvoyer `{"status":"ok","openai_configured":true}`. Le premier démarrage peut prendre quelques secondes.

> Utiliser le port **8001** (pas 8000). `--host 0.0.0.0` rend l’API joignable depuis un téléphone sur le même réseau.
>
> Si `Activate.ps1` est refusé : `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, ou lancer directement `.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8001`.

### 2. Frontend web (port 3000)

```powershell
cd frontend
copy .env.example .env.local    # macOS/Linux : cp .env.example .env.local
npm install
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000). `NEXT_PUBLIC_API_URL` vaut déjà `http://127.0.0.1:8001` dans `.env.example`.

### 3. Mobile Expo (port 8081)

```powershell
cd mobile
copy .env.example .env          # macOS/Linux : cp .env.example .env
npm install
npx expo login                  # si un compte Expo est demandé (interactif)
npm start
```

Scanner le QR code avec Expo Go. Détails réseau ci-dessous.

## Tester sur un téléphone (Expo Go)

Le téléphone ne peut pas utiliser `127.0.0.1` (ce serait lui-même) : il faut l’**adresse IP du PC sur le réseau local**.

1. PC et téléphone sur le **même Wi‑Fi**.
2. Trouver l’IP du PC : `ipconfig` (Windows, ligne « Adresse IPv4 ») ou `ipconfig getifaddr en0` (macOS) / `hostname -I` (Linux).
3. Dans `mobile/.env` : `EXPO_PUBLIC_API_URL=http://<IP-du-PC>:8001`
4. **Redémarrer Expo** (`Ctrl+C` puis `npm start`) : les variables `.env` sont lues au démarrage.
5. Rescanner le QR code. Le bandeau **Serveur OK** confirme que l’API est joignable.

**À chaque changement de Wi‑Fi ou de machine, l’IP change : refaire les étapes 2 à 5.**

Test rapide : ouvrir `http://<IP-du-PC>:8001/health` dans le navigateur du téléphone. Si ça ne répond pas :

- Le Wi‑Fi isole peut‑être les appareils (réseaux invités, écoles, entreprises) : utiliser le partage de connexion du téléphone ou un tunnel.
- Pare-feu Windows : autoriser les ports TCP **8001** et **8081** (réseaux privés) dans un PowerShell administrateur :
  ```powershell
  New-NetFirewallRule -DisplayName "MenuSafe 8001" -Direction Inbound -Protocol TCP -LocalPort 8001 -Action Allow -Profile Private
  New-NetFirewallRule -DisplayName "MenuSafe 8081" -Direction Inbound -Protocol TCP -LocalPort 8081 -Action Allow -Profile Private
  ```
- Tunnel : `npx expo start --tunnel` ne couvre que Metro. L’API doit aussi être exposée (par ex. `cloudflared tunnel --url http://localhost:8001` ou `ngrok http 8001`), puis son URL HTTPS va dans `EXPO_PUBLIC_API_URL`.

Émulateur Android : `http://10.0.2.2:8001`. Simulateur iOS : `http://127.0.0.1:8001`.

## Variables d’environnement

| Fichier | Variable | Exemple |
|---|---|---|
| `backend/.env` | `OPENAI_API_KEY` | `sk-...` (clé OpenAI) |
| `frontend/.env.local` | `NEXT_PUBLIC_API_URL` | `http://127.0.0.1:8001` |
| `mobile/.env` | `EXPO_PUBLIC_API_URL` | `http://127.0.0.1:8001` ou `http://<IP-du-PC>:8001` |

Chaque dossier fournit un `.env.example` à copier. Ne jamais committer les `.env` (ignorés par Git).

## Dépannage

| Symptôme | Cause probable / solution |
|---|---|
| `/health` → `openai_configured: false`, ou erreur 503 à l’analyse | `OPENAI_API_KEY` absente ou vide dans `backend/.env` ; redémarrer le backend |
| Le frontend affiche « Impossible de joindre le serveur » | Backend arrêté ou mauvais port ; vérifier `/health` et `NEXT_PUBLIC_API_URL` (redémarrer `npm run dev` après modification) |
| Mobile : bandeau serveur rouge / « Injoignable » | Mauvaise IP dans `mobile/.env`, Wi‑Fi différent, pare-feu, ou Expo non redémarré après modification |
| `Activate.ps1` refusé | Voir la note de politique d’exécution plus haut |
| Port 8001 / 3000 / 8081 déjà utilisé | Arrêter l’ancien processus (`Get-NetTCPConnection -LocalPort 8001` pour trouver le PID) |
| Erreurs de DLL / « Application Control » avec le venv | Dossier synchronisé (OneDrive…) ou stratégie de sécurité : déplacer le projet hors du dossier synchronisé et recréer le venv |
| `npm install` signale des vulnérabilités | Sans incidence pour un usage local ; ne pas lancer `npm audit fix --force` sans vérifier |

## Runbook pour un agent IA / nouvelle session

Résumé pour démarrer tout le système rapidement (nouvelle conversation, nouvelle machine) :

1. **Vérifier d’abord ce qui tourne déjà** : `http://127.0.0.1:8001/health` (backend), `http://localhost:3000` (web), `http://localhost:8081` (Metro). Ne pas relancer ce qui répond.
2. **Le projet n’est plus dans OneDrive.** Le venv standard `backend/.venv` fonctionne : ne pas utiliser l’ancien contournement (venv dans `%LOCALAPPDATA%`). Utiliser le Python du venv sans l’activer : `backend\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8001` (depuis `backend/`).
3. **Premier démarrage uniquement** : créer le venv + `pip install -r requirements.txt` (backend), `npm install` (frontend et mobile), copier les `.env.example` (`backend/.env`, `frontend/.env.local`, `mobile/.env`) sans écraser les fichiers existants. Les `.env` locaux contiennent déjà la clé et l’IP : ne jamais les afficher ni les committer.
4. **Lancer chaque service dans son propre terminal de l’IDE** (processus longue durée) : backend, `npm run dev` dans `frontend/`, `npm start` dans `mobile/`. Le backend doit écouter sur `0.0.0.0:8001`.
5. **Expo** : `npx expo whoami` indique si l’utilisateur est connecté. `npx expo login` est interactif (mot de passe / code) : c’est à l’utilisateur de le faire dans son terminal. Le QR code ne s’affiche que dans un terminal interactif.
6. **IP du téléphone** : comparer l’IPv4 du PC (`ipconfig`) à `EXPO_PUBLIC_API_URL` dans `mobile/.env` ; si elles diffèrent (nouveau Wi‑Fi), mettre à jour et redémarrer Expo. Ne modifier que cette ligne.
7. **Frontend Next.js** : cette version de Next.js a des changements incompatibles ; lire la doc dans `frontend/node_modules/next/dist/docs/` (et `frontend/AGENTS.md` s’il existe : généré par `next dev`, non versionné) avant de modifier du code Next.
8. Le module `backend/AI` est une dépendance fournie par un coéquipier : toute évolution de contrat passe par `backend/app` (`schemas/menu.py`, `services/ai_service.py`).
9. Ne pas lancer d’analyse réelle sans nécessité : chaque appel à `/api/analyze-menu` consomme des crédits OpenAI.

## Sécurité et coûts

- Aucune clé OpenAI dans le frontend ni le mobile (`NEXT_PUBLIC_*` et `EXPO_PUBLIC_*` sont visibles côté client, jamais pour des secrets).
- Les clients appellent uniquement FastAPI.
- CORS ouvert (`*`) pour faciliter le développement local et mobile : à restreindre avant un déploiement public.
- Chaque analyse appelle l’API OpenAI (modèle défini dans `backend/AI/settings.py`) et est facturée ; la limite de fichier est de 20 Mo.
