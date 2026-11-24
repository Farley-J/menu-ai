# Restaurant AI — Guide d'intégration

## Contenu du dossier

| Fichier | Rôle |
|---|---|
| `api.py` | Serveur FastAPI — 2 endpoints REST |
| `pipeline.py` | Orchestration des appels OpenAI |
| `core.py` | Lecture PDF/image, périmètre des plats |
| `guardrails.py` | Validation locale des conflits alimentaires |
| `lite_models.py` | Modèles Pydantic internes |
| `calibration.py` | Test de cohérence du modèle (pipeline complet) |
| `source_inventory.py` | Inventaire des titres (pipeline complet) |
| `settings.py` | Modèle, effort, restrictions, limites |
| `extract_prompt.txt` | Prompt lecture/traduction du menu |
| `review_prompt.txt` | Prompt évaluation des restrictions |
| `inventory_prompt.txt` | Prompt inventaire des titres |
| `audit_prompt.txt` | Prompt double vérification |
| `requirements.txt` | Dépendances Python |

---

## Démarrage rapide

```bash
pip install -r requirements.txt
set OPENAI_API_KEY=sk-...
python -m uvicorn api:app --host 127.0.0.1 --port 8000
```

---

## Endpoints disponibles

### `GET /restrictions`
Retourne le catalogue des 13 restrictions disponibles.

```json
{
  "vegan": "Sans produits animaux...",
  "dairy_free": "Sans lait ni produits laitiers...",
  ...
}
```

### `POST /analyze/fast` ⚡ (recommandé)
Pipeline rapide : extraction parallèle + évaluation. **~1 min pour 3 pages.**

| Champ | Type | Description |
|---|---|---|
| `menu` | fichier | Photo JPG/PNG/WEBP ou PDF (max 20 Mo) |
| `restrictions` | string | JSON array ex: `["vegan","gluten_free"]` |
| `reuse_cache` | bool | `false` = analyse fraîche (défaut) |

### `POST /analyze`
Pipeline complet avec calibration, inventaire et audit. **~3-5 min.** Meilleure fiabilité.

---

## Appel depuis un frontend (JavaScript/fetch)

```javascript
async function analyzeMenu(file, restrictions) {
  const form = new FormData();
  form.append('menu', file);                            // File object
  form.append('restrictions', JSON.stringify(restrictions)); // ex: ["vegan","gluten_free"]
  form.append('reuse_cache', 'false');

  const response = await fetch('http://127.0.0.1:8000/analyze/fast', {
    method: 'POST',
    body: form,
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.detail?.message || 'Erreur analyse');
  }

  return await response.json();
}
```

---

## Format de réponse JSON

```json
{
  "restaurant_name": "Yamazato",
  "meals": [
    {
      "name": "Saumon grillé",
      "description": "Saumon, légumes de saison et riz basmati",
      "ingredients": ["saumon", "légumes", "riz"],
      "restriction_checks": [
        {
          "restriction": "fish",
          "status": "FAIL",
          "reason": "Saumon explicitement indiqué."
        },
        {
          "restriction": "dairy_free",
          "status": "UNKNOWN",
          "reason": "Sauce non détaillée : produit laitier possible."
        },
        {
          "restriction": "gluten_free",
          "status": "PASS",
          "reason": "Composition décrite sans gluten."
        }
      ]
    }
  ]
}
```

### Statuts possibles

| Statut | Signification |
|---|---|
| `PASS` | Compatible estimé sur base décrite |
| `FAIL` | Aliment incompatible explicitement présent |
| `UNKNOWN` | Doute concret (sauce, pâte, composant non détaillé) |

---

## En-têtes de réponse HTTP

| En-tête | Description |
|---|---|
| `X-Api-Calls` | Nombre total d'appels OpenAI |
| `X-Input-Tokens` | Tokens d'entrée consommés |
| `X-Output-Tokens` | Tokens de sortie consommés |
| `X-Reasoning-Tokens` | Tokens de raisonnement (inclus dans output) |
| `X-Extraction-Calls` | Appels pour la lecture des pages |
| `X-Review-Calls` | Appels pour l'évaluation des restrictions |

---

## Restrictions disponibles (MVP Menu AI)

```
dairy_free, gluten_free, peanuts, tree_nuts,
shellfish, vegetarian, vegan, pork_free
```

---

## Variables d'environnement

| Variable | Description |
|---|---|
| `OPENAI_API_KEY` | Clé API OpenAI (obligatoire) |
| `MENU_CACHE_DIR` | Dossier de cache (optionnel, défaut: `./analyses`) |

---

## Notes importantes

- **PASS n'est pas une certification** — toujours confirmer avec le restaurant pour une allergie.
- **Coût** : ~4-7 appels OpenAI par analyse avec `/analyze/fast`.
- **CORS** : non configuré par défaut — à ajouter avant déploiement public.
- **Auth** : aucune authentification — à implémenter avant mise en production.
