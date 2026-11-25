"""Perimetre public, aliments ecrits et decoupage du document. Aucun ancien cache."""
from collections import Counter
from copy import deepcopy
import base64
from io import BytesIO
from pathlib import Path
import re
import unicodedata
from pypdf import PdfReader, PdfWriter
from pypdf.errors import PdfReadError
from lite_models import Menu
from guardrails import guard_check, reconcile_components, clean_ingredients, deduplicate, inclusion_description
from settings import RESTRICTIONS, MAX_BYTES

class AnalysisError(RuntimeError):
    def __init__(self, message, diagnostics=None):
        super().__init__(message)
        self.diagnostics = diagnostics or {}

def select_restrictions(values):
    if (not isinstance(values, list) or not values or len(values) > len(RESTRICTIONS)
        or any(not isinstance(v, str) or v not in RESTRICTIONS for v in values)):
        raise AnalysisError('Selection invalide : utilise les identifiants du catalogue.')
    return list(dict.fromkeys(values))

def normalized(text):
    text = str(text).lower().replace('œ', 'oe').replace('’', "'")
    return ' '.join(''.join(c for c in unicodedata.normalize('NFKD', text) if not unicodedata.combining(c)).split())

def keep_meal(name, category=None, section=''):
    """Tri de perimetre ; pas une inference de recette."""
    name, section = normalized(name), normalized(section or '')
    if re.search(r'\b(boissons?|breuvages?|beverages?|accompagnements?|sides?|condiments?)\b', section):
        return False
    if re.fullmatch(r'(?:les |nos |our )?(?:riz|pains?|rice|breads?)(?:\s*(?:/|&|et|and)\s*(?:riz|pains?|rice|breads?))*', section):
        return False
    if re.search(r'\b(pain perdu|french toast|bread pudding|rice pudding|riz au lait|cafe gourmand|the gourmand)\b', name):
        return True
    if category == 'dessert' or 'dessert' in section:
        return True
    if category in {'side', 'drink', 'other', 'option'}:
        return False
    # Simple breads/rice stay outside meals even if the model mislabeled them.
    if re.match(r'^(naan|roti|paratha|poori|chapati|papadum|papadom)\b', name):
        return False
    if re.match(r'^riz (basmati|nature|blanc|pilaf|jeera|kashmiri|aux (pois|champignons|legumes)|frit special)\b|^(plain|steamed) rice\b', name):
        return False
    if re.fullmatch(r'riz|rice|pain(?: nature)?|bread|sauce(?: maison)?|extra|supplement', name):
        return False
    if re.match(r'^(cafe|coffee|the\b|tea\b|espresso|cappuccino|eau\b|water\b|sparkling water|jus\b|juice\b|soda\b|vin\b|wine\b|biere\b|beer\b)', name):
        return False
    if category != 'starter' and not re.search(r'\b(entrees?|starters?|appetizers?)\b', section) and re.fullmatch(
        r'riz(?: basmati|blanc|nature)?|(?:plain|steamed) rice|rice|naan(?: tandoori)?|roti(?: tandoori)?|paratha|poori|pain(?: nature)?|bread|sauce(?: maison)?|extra|supplement', name):
        return False
    if category in {'main', 'starter', 'set_menu'} or re.search(r'\b(entrees?|starters?|appetizers?)\b', section):
        return True
    return not re.match(r'^(pain\b|naan\b|roti\b|paratha\b|poori\b|riz (basmati|nature|pilaf|jeera|kashmiri|aux legumes)|plain rice\b|steamed rice\b|sauce\b|extra\b|supplement\b|condiment\b)', name)

def _merge_meals(meals):
    """Fusion seulement si nom/categorie identiques et descriptions egales ou absentes."""
    result = []
    for meal in meals:
        existing = next((m for m in result if normalized(m['name']) == normalized(meal['name'])
            and m['category'] == meal['category'] and
            (not m['description'] or not meal['description'] or normalized(m['description']) == normalized(meal['description']))), None)
        if existing is None:
            result.append(deepcopy(meal)); continue
        if not existing['description']:
            existing['description'] = meal['description']
        if not existing.get('original_name') and meal.get('original_name'):
            existing['original_name'] = meal['original_name']
        known = {normalized(i) for i in existing['ingredients']}
        for ingredient in meal['ingredients']:
            if normalized(ingredient) not in known:
                existing['ingredients'].append(ingredient); known.add(normalized(ingredient))
        other = {c['restriction']: c for c in meal['restriction_checks']}
        rank = {'PASS': 0, 'UNKNOWN': 1, 'FAIL': 2}
        for i, check in enumerate(existing['restriction_checks']):
            candidate = other[check['restriction']]
            if rank[candidate['status']] > rank[check['status']]:
                existing['restriction_checks'][i] = deepcopy(candidate)
    for meal in result:
        meal['ingredients'] = deduplicate(meal['ingredients'])
    return result

def finalize(parsed, restrictions):
    meals = []
    for row in parsed.meals:
        meal = row.model_dump()
        meals.append(meal)
    for meal in meals:
        clean_ingredients(meal, meals)
        checks = meal['restriction_checks']
        if not checks and not keep_meal(meal['name'], meal['category'], meal['section']):
            checks = [{'restriction':r, 'status':'UNKNOWN', 'trigger':None,
                       'reason':'Composition du composant à confirmer.'} for r in restrictions]
        ids = [c['restriction'] for c in checks]
        if len(ids) != len(set(ids)) or set(ids) != set(restrictions):
            raise AnalysisError('Reponse incomplete : restriction absente, dupliquee ou inconnue.')
        by_id = {c['restriction']: c for c in checks}
        meal['restriction_checks'] = [guard_check(by_id[r], meal) for r in restrictions]
    reconcile_components(meals, restrictions)
    for meal in meals:meal['description']=inclusion_description(meal)
    result = _merge_meals([m for m in meals if keep_meal(m['name'], m['category'], m['section'])])
    for meal in result:
        for field in ['category','section','included_dishes']:
            meal.pop(field, None)
        for check in meal['restriction_checks']:
            check.pop('trigger', None)
    return {'restaurant_name': parsed.restaurant_name, 'meals': result}

def _stats():
    return {'api_calls': 0, 'cache_hits': 0, 'input_tokens': 0, 'output_tokens': 0, 'reasoning_tokens': 0}

def resolve_restaurant_name(names):
    """Ignore superficial spelling changes; never guess among distinct names."""
    candidates = {}
    for name in names:
        if name and name.strip():
            flat = re.sub(r'[^a-z0-9]', '', normalized(name))
            if re.fullmatch(r'(?:les|nos|our)?(?:recommandationsduchef|recommendationsduchef|chefsspecials|specialites|entrees|desserts|menus|accompagnements)', flat):
                continue
            key = ' '.join(re.findall(r'\w+', normalized(name)))
            if key:
                candidates.setdefault(key, name.strip())
    return (next(iter(candidates.values())) if len(candidates) == 1 else None,
            len(candidates) > 1)

def file_units(path):
    path = Path(path)
    if not path.is_file() or not 0 < path.stat().st_size <= MAX_BYTES:
        raise AnalysisError('Fichier absent, vide ou superieur a 20 Mio.')
    data = path.read_bytes()
    ext = path.suffix.lower()
    units = []
    if ext == '.pdf' and data.startswith(b'%PDF-'):
        try:
            reader = PdfReader(BytesIO(data))
            if reader.is_encrypted or not reader.pages:
                raise ValueError('PDF vide ou protege')
            for i, page in enumerate(reader.pages, 1):
                writer = PdfWriter(); writer.add_page(page)
                stream = BytesIO(); writer.write(stream)
                units.append({'type': 'input_file', 'filename': f'page_{i}.pdf',
                              'file_data': 'data:application/pdf;base64,' + base64.b64encode(stream.getvalue()).decode()})
        except (PdfReadError, ValueError, OSError) as exc:
            raise AnalysisError('PDF illisible, vide ou protege.') from exc
    else:
        formats = {'.jpg': ('image/jpeg', data.startswith(b'\xff\xd8\xff')),
                   '.jpeg': ('image/jpeg', data.startswith(b'\xff\xd8\xff')),
                   '.png': ('image/png', data.startswith(b'\x89PNG\r\n\x1a\n')),
                   '.webp': ('image/webp', data.startswith(b'RIFF') and data[8:12] == b'WEBP')}
        if ext not in formats or not formats[ext][1]:
            raise AnalysisError('Format invalide : photo JPG/PNG/WEBP ou PDF attendu.')
        units.append({'type': 'input_image', 'image_url': 'data:' + formats[ext][0] + ';base64,' + base64.b64encode(data).decode()})
    return units
