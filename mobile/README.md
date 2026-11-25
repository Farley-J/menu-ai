# Menu Restriction Analyzer — Mobile (Expo)

Pilote mobile : **photo → restrictions → analyse → résultats**.  
Même backend que le web (`POST /api/analyze-menu`). Pas de profils, historique ni tarifs.

## Prérequis

- Node.js
- [Expo Go](https://expo.dev/go) sur le téléphone
- Backend local démarré (port **8001**)

## Démarrage

```powershell
cd mobile
copy .env.example .env
# Éditer .env : EXPO_PUBLIC_API_URL = IP LAN de ton PC si tu testes sur un vrai téléphone
npm start
```

Scanne le QR code avec Expo Go.

### URL API selon l’appareil

| Appareil | `EXPO_PUBLIC_API_URL` |
|---|---|
| Simulateur iOS | `http://127.0.0.1:8001` |
| Émulateur Android | `http://10.0.2.2:8001` |
| Téléphone (même Wi‑Fi) | `http://192.168.x.x:8001` |

Le backend doit être joignable depuis le téléphone (pare-feu Windows éventuellement).  
Sur le PC, lance uvicorn avec accès réseau :

```powershell
# depuis backend/, avec le venv adapté
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8001
```

### Si le téléphone n’atteint pas le PC (Wi‑Fi ≠ Ethernet)

Expose le backend via un tunnel HTTPS, puis mets l’URL dans `mobile/.env` :

```powershell
npx -y cloudflared tunnel --url http://127.0.0.1:8001
# Exemple : EXPO_PUBLIC_API_URL=https://xxxx.trycloudflare.com
```

Relance Expo (`npm start`) après chaque changement de `.env`.  
Sur l’écran d’accueil, le bandeau **Serveur OK / KO** confirme si le téléphone joint l’API.

## Flux

1. Prendre une photo (ou galerie)
2. Cocher au moins une restriction
3. Analyser → écran d’attente → résultats (détails, nom original, alerte serveur si non FR/EN)
