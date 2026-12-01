# Menu AI (TECH 60711)

Application web et mobile : importer un menu de restaurant (PDF ou photo), choisir des restrictions alimentaires, obtenir des plats classés (**recommandé / à vérifier / déconseillé**) avec justifications.

## Structure

```text
frontend/     # Next.js (React, TypeScript, Tailwind)
mobile/       # Expo (photo + restrictions + résultats)
backend/
  app/        # API FastAPI (contrat public)
  AI/         # Module d'analyse IA (dépendance)
```

## Architecture

```text
Browser / Next.js  ┐
Expo mobile        ┼→ FastAPI  POST /api/analyze-menu  →  pipeline IA  →  JSON
```

Les clients ne parlent **jamais** directement à OpenAI. La clé reste côté backend (`OPENAI_API_KEY`).

| Service | Dossier | URL locale |
|---|---|---|
| Backend FastAPI | `backend/` | http://127.0.0.1:8001 |
| Web Next.js | `frontend/` | http://localhost:3000 |
| Mobile Expo | `mobile/` | Metro http://localhost:8081 |

## Démarrage local (système complet)

Ordre recommandé : **backend → frontend → mobile**.

### 1. Backend (port 8001)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
# Éditer .env et renseigner OPENAI_API_KEY
uvicorn app.main:app --reload --host 0.0.0.0 --port 8001
```

Vérification : [http://127.0.0.1:8001/health](http://127.0.0.1:8001/health) → `{"status":"ok", ...}`

Endpoints utiles :
- `GET /health`
- `GET /api/restrictions`
- `POST /api/analyze-menu`

> Utiliser le port **8001** (pas 8000). `0.0.0.0` permet l’accès depuis un téléphone sur le même Wi‑Fi.

**Note Windows / OneDrive :** si le venv dans `backend/.venv` est bloqué (DLL / Application Control), utiliser un venv hors OneDrive, par exemple :

```powershell
$venvPy = Join-Path $env:LOCALAPPDATA "menu-ai-backend-venv\Scripts\python.exe"
# Créer une fois avec Python, puis : pip install -r backend/requirements.txt
& $venvPy -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8001
```

### 2. Frontend web (port 3000)

```powershell
cd frontend
copy .env.example .env.local
# NEXT_PUBLIC_API_URL=http://127.0.0.1:8001
npm install
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000).

### 3. Mobile Expo (port 8081)

```powershell
cd mobile
copy .env.example .env
npm install
npm start
```

Sur un **téléphone physique** :
1. Même Wi‑Fi que le PC
2. Dans `mobile/.env`, mettre l’IP LAN du PC, ex. `EXPO_PUBLIC_API_URL=http://192.168.x.x:8001`
3. Redémarrer Expo après tout changement de `.env`
4. Rescanner le QR code dans Expo Go
5. Le bandeau **Serveur OK** confirme que l’API est joignable

Si le LAN échoue : `npx expo start --tunnel` (et éventuellement un tunnel pour l’API).

## Variables d’environnement

| Fichier | Variable | Exemple |
|---|---|---|
| `backend/.env` | `OPENAI_API_KEY` | clé OpenAI |
| `frontend/.env.local` | `NEXT_PUBLIC_API_URL` | `http://127.0.0.1:8001` |
| `mobile/.env` | `EXPO_PUBLIC_API_URL` | `http://127.0.0.1:8001` ou IP LAN |

Ne jamais committer les fichiers `.env` (déjà ignorés). Utiliser les `.env.example` comme modèles.

## Sécurité

- Pas de clé OpenAI dans le frontend (`NEXT_PUBLIC_*` n’est pas pour les secrets)
- Le frontend / mobile appellent uniquement FastAPI
