"""Controles sur les donnees structurees ; les raisons du modele restent intactes."""
from collections import defaultdict
from copy import deepcopy
import re
import unicodedata

def norm(text):
    text = str(text or '').lower().replace('œ', 'oe').replace('’', "'")
    return ' '.join(''.join(c for c in unicodedata.normalize('NFKD', text)
                           if not unicodedata.combining(c)).split())


# Reperage litteral de quelques produits laitiers oublies : aucune decomposition
# de recettes. Les substituts vegetaux et mentions negatives restent proteges.
DAIRY = r'beurre(?: indien)?|ghee|yaourt|yogourt|yogh?urt|fromage|paneer|panir|cr[eèé]me glac[eé]e|ice cream|lait|milk|cream|cr[eèé]me|butter|cheese'
PLANT = r'noix de coco|noix de cajou|coco|coconut|cacao|cocoa|karit[eé]|shea|soja|soy|amandes?|almonds?|avoine|oat|riz|rice|cajou|cashews?|arachides?|peanuts?|cacahu[eèé]tes?|v[eé]g[eé]tal\w*|vegan\w*'


def explicit_dairy(meal):
    source = meal['name'] + '. ' + (meal['description'] or '')
    found = []
    for match in re.finditer(r'\b(?:' + DAIRY + r')\b', source, re.I):
        before, after = source[max(0, match.start()-55):match.start()], source[match.end():match.end()+60]
        clause = norm(re.split(r'[.;,\n]', before)[-1])
        tail = norm(after)
        # Scope ambiguous or optional: do not invent an explicit base conflict.
        if re.search(r'\b(option\w*|extra\w*|supplement\w*|possible|peut|may|ou|or)\b', clause):
            continue
        if re.search(r'\b(sans|without|no|non)(?:\s+(?:lait|milk|beurre|butter|fromage|cheese|yaourt|ni|and|or|ou|ajoute|added))*\s*$', clause):
            continue
        if re.match(r'\s*(?:,?\s*(?:ou|or)\b)', after, re.I):
            continue
        if re.match(r'[- ]?free\b', tail):
            continue
        plant = norm(PLANT)
        if (re.match(r"\s*(?:(?:de|d'|a|aux|au|of|from|based)\s*)?(?:" + plant + r')\b', tail)
            or re.search(r'\b(?:' + plant + r')\s*$', clause)):
            continue
        food = match.group(0)
        if norm(food) in {'creme', 'cream'} and re.match(r"(?:de|d'|of)\b", tail):
            continue  # "Creme de champignons" is not an explicit milk ingredient.
        if norm(food) not in {norm(x) for x in found}:
            found.append(food)
    return found


# Small literal FR/EN vocabulary, never a recipe dictionary. Aliases identify
# the same food; the actual written wording is retained in the public output.
FOODS = {
    'butter': r'beurre(?: indien)?|butter', 'ghee': r'ghee',
    'yogurt': r'yaourt|yogourt|yogh?urt',
    'ice_cream': r'cr[eèé]me glac[eé]e|ice cream',
    'milk': r'lait|milk', 'cream': r'cr[eèé]me(?: fra[iî]che)?|cream',
    'cheese': r'fromage(?: maison)?|cheese', 'paneer': r'panir|paneer',
    'wheat': r'(?:farine de )?bl[eé]|wheat(?: flour)?', 'barley': r'orge|barley', 'rye': r'seigle|rye',
    'spelt': r'[eé]peautre|spelt', 'gluten': r'gluten',
    'chicken': r'poulet|chicken', 'beef': r'b[oœ]e?uf|beef',
    'lamb': r'agneau|lamb', 'duck': r'canard|duck',
    'shrimp': r'crevettes?|shrimps?|prawns?', 'fish': r'poisson|fish',
    'rice': r'riz(?: basmati)?|(?:basmati )?rice',
    'herbs': r'herbes?(?: fra[iî]ches?)?|(?:fresh )?herbs?',
    'spices': r'[eé]pices?|spices?', 'saffron': r'safran(?:[eé]e?s?)?|saffron',
    'garlic': r'ail|garlic', 'onion': r'oignons?|onions?',
    'tomato': r'tomates?|tomato(?:es)?', 'ginger': r'gingembre|ginger',
    'mint': r'menthe(?: fra[iî]che)?|(?:fresh )?mint',
    'cilantro': r'coriandre(?: fra[iî]che)?|(?:fresh )?(?:coriander|cilantro)',
    'cumin': r'(?:graines de )?cumin(?: seeds)?',
    'potato': r'patates?|pommes de terre|potato(?:es)?',
    'spinach': r'[eé]pinards?|spinach', 'mushroom': r'champignons?|mushrooms?',
    'cauliflower': r'choux?-fleurs?|cauliflower',
    'eggplant': r'aubergines?|eggplants?', 'okra': r'gombos?|okra',
    'peas': r'(?:petits )?pois(?: verts)?|(?:green )?peas',
    'lentils': r'lentilles(?: jaunes)?|(?:yellow )?lentils?',
    'chickpeas': r'pois chiches|chick[ -]?peas?',
    'vegetables': r'l[eé]gumes(?: frais| vari[eé]s)?|(?:fresh |mixed )?vegetables?',
    'lettuce': r'laitue|lettuce', 'salad': r'salade|salad',
    'coconut': r'noix de coco|coconuts?', 'pistachio': r'pistaches?|pistachios?',
    'cashew': r'(?:noix de )?cajou|cashews?', 'almond': r'amandes?|almonds?',
    'peanuts': r'arachides?|cacahu[eèé]tes?|peanuts?',
    'eggs': r'[oœ]e?ufs?|eggs?', 'honey': r'miel|honey',
    'soy': r'soja|soy', 'sesame': r's[eé]same|sesame', 'mustard': r'moutarde|mustard',
    'mango': r'mangue|mango', 'lychee': r'litchis?|lychees?',
    'pineapple': r'ananas|pineapple', 'raisins': r'raisins(?: sultanines)?|(?:sultana )?raisins?',
}
DAIRY_KEYS = {'butter', 'ghee', 'yogurt', 'milk', 'cream', 'cheese', 'paneer', 'ice_cream'}
GLUTEN_KEYS = {'wheat', 'barley', 'rye', 'spelt', 'gluten'}
ANIMAL_KEYS = {'chicken', 'beef', 'lamb', 'duck', 'shrimp', 'fish'}
CONFLICT_KEYS = {
    'dairy_free': DAIRY_KEYS, 'gluten_free': GLUTEN_KEYS,
    'vegan': DAIRY_KEYS | ANIMAL_KEYS | {'eggs','honey'},
    'vegetarian': ANIMAL_KEYS, 'tree_nuts': {'almond','pistachio','cashew'},
    'peanuts': {'peanuts'}, 'eggs': {'eggs'}, 'soy': {'soy'},
    'sesame': {'sesame'}, 'mustard': {'mustard'}, 'fish': {'fish'},
    'crustaceans': {'shrimp'}, 'molluscs': set(),
}


def exact_key(food):
    text = norm(food)
    # Keep plant compounds distinct from dairy, e.g. almond milk vs milk.
    if re.search(r'\b(?:' + norm(PLANT) + r')\b', text) and re.search(r'\b(?:' + norm(DAIRY) + r')\b', text):
        return text
    for key, pattern in FOODS.items():
        if re.fullmatch(r'(?:' + norm(pattern) + r')', text):
            return key
    return text


def _positive(source, start, end):
    before = norm(re.split(r'[.;,\n]', source[max(0,start-65):start])[-1])
    after = norm(source[end:end+40])
    if re.search(r'\b(option\w*|extra\w*|supplement\w*|possible|peut|may|ou|or)\b', before):
        return False
    if re.search(r'\b(sans|without|no|non)(?:\s+(?:lait|milk|beurre|butter|fromage|cheese|gluten|ble|wheat|ni|and|or|ou|ajoute|added))*\s*$', before):
        return False
    return not re.match(r'(?:ou|or|[- ]?free)\b', after)


def food_mentions(meal):
    source = meal['name'] + '. ' + (meal['description'] or '')
    dairy_keys = {exact_key(x) for x in explicit_dairy(meal)}
    candidates = []
    for key, pattern in FOODS.items():
        for match in re.finditer(r'(?<!\w)(?:' + pattern + r')(?!\w)', source, re.I):
            if key in ANIMAL_KEYS:
                before, after = norm(source[max(0,match.start()-30):match.start()]), norm(source[match.end():match.end()+35])
                if re.search(r'(?:vegan|vegetal\w*|plant-based)\s*$', before) or re.match(r'(?:vegan|vegetal\w*|de soja)\b', after):
                    continue
            if _positive(source, *match.span()) and (key not in DAIRY_KEYS or key in dairy_keys):
                food = match.group(0)
                if key == 'saffron' and norm(food).startswith('safran'):
                    food = food[:6]
                candidates.append((match.start(), match.end(), key, food))
    # "Ice cream" is one named food, not an inferred extra ingredient "cream".
    occupied, result = [], []
    for start, end, key, food in sorted(candidates, key=lambda x: (-(x[1]-x[0]), x[0])):
        if not any(start < b and a < end for a,b in occupied):
            occupied.append((start,end)); result.append((start,key,food))
    return [(key,food) for _,key,food in sorted(result)]


# Qualifiers help merge a generic translation with a more precise written food.
QUALIFIERS = {
    'blanc':'breast', 'blancs':'breast', 'breast':'breast',
    'hache':'ground', 'hachee':'ground', 'hachés':'ground', 'ground':'ground',
    'moulu':'ground', 'moulues':'ground', 'moulus':'ground',
    'frit':'fried', 'frits':'fried', 'frite':'fried', 'frites':'fried', 'fried':'fried',
    'frais':'fresh', 'fraiche':'fresh', 'fraiches':'fresh', 'fresh':'fresh',
    'filet':'fillet', 'filets':'fillet', 'fillet':'fillet', 'fillets':'fillet',
    'maison':'homemade', 'homemade':'homemade', 'indien':'indian', 'indian':'indian', 'basmati':'basmati',
    'assaisonne':'seasoned','assaisonnee':'seasoned','assaisonnes':'seasoned','assaisonnees':'seasoned',
    'seasoned':'seasoned','spiced':'seasoned',
    'farine':'flour','flour':'flour',
}
CONNECTORS = {'de','d','du','des','a','la','le','the','of','home','made'}


def food_identity(food):
    exact = exact_key(food)
    if exact in FOODS:
        return exact, frozenset(QUALIFIERS[word] for word in re.findall(r'\w+',norm(food)) if word in QUALIFIERS)
    text = norm(food)
    if re.search(r'\b(?:' + norm(PLANT) + r')\b', text) and re.search(r'\b(?:' + norm(DAIRY) + r')\b', text):
        return text, frozenset()  # Plant milk/butter is a distinct named food.
    for key, pattern in FOODS.items():
        for match in re.finditer(r'(?<!\w)(?:' + norm(pattern) + r')(?!\w)', text):
            rest = re.findall(r'\w+', text[:match.start()]+' '+text[match.end():])
            if rest and all(word in QUALIFIERS or word in CONNECTORS for word in rest):
                return key, frozenset(QUALIFIERS[word] for word in rest if word in QUALIFIERS)
    return text, frozenset()


def ingredient_key(food):
    return food_identity(food)[0]


def deduplicate(foods):
    groups = defaultdict(list)
    for food in foods:
        base, detail = food_identity(food)
        groups[base].append((food, detail))
    result = []
    for entries in groups.values():
        specific = {detail for _,detail in entries if detail}
        seen = set()
        for food,detail in entries:
            if not detail and len(specific) == 1:
                continue
            if detail not in seen:
                seen.add(detail); result.append(food)
    return result


def add_food(meal, food):
    before = meal['ingredients']
    after = deduplicate(before + [food])
    meal['ingredients'] = after
    return before != after


def written_food(food, meal):
    source = norm(meal['name'] + '. ' + (meal['description'] or ''))
    # Recognized protected compounds cannot be shortened to animal foods.
    base = ingredient_key(food)
    mentions = {key for key,_ in food_mentions(meal)}
    if base in DAIRY_KEYS | ANIMAL_KEYS | GLUTEN_KEYS and base not in mentions:
        return False
    if any(_positive(source,*match.span()) for match in re.finditer(
        r'(?<!\w)' + re.escape(norm(food)) + r'(?:s|x)?(?!\w)',source)):
        return True
    return base in mentions


def clean_ingredients(meal, meals):
    titles = {norm(name) for name in meal['included_dishes']}
    written = []
    source = norm(meal['name']+'. '+(meal['description'] or ''))
    mentions = food_mentions(meal)
    for food in meal['ingredients']:
        if norm(food) in titles or not written_food(food,meal):
            continue
        literal = re.search(r'(?<!\w)'+re.escape(norm(food))+r'(?:s|x)?(?!\w)',source)
        if not literal:
            food = next((actual for key,actual in mentions if key == ingredient_key(food)),food)
        written.append(food)
    meal['ingredients'] = deduplicate(written)
    # The name itself can explicitly supply a forgotten food (Poulet au beurre).
    # Never scan the whole description to invent a base from a list of options.
    for _,food in food_mentions({'name':meal['name'],'description':None}):
        add_food(meal,food)
    # A definition starting with a literal named food is also explicit evidence.
    # E.g. Kulfi: 'Creme glacee ...'; never infer milk from pudding/creamy.
    description = norm(meal['description'])
    for key,food in mentions:
        if key in DAIRY_KEYS and description.startswith(norm(food)):
            add_food(meal,food)



    # A name containing paneer followed by a literal definition "Fromage maison..."
    # describes the same food twice. Keep the most precise extracted source label.
    name_keys={key for key,_ in food_mentions({'name':meal['name'],'description':None})}
    if 'paneer' in name_keys and re.match(r'^(?:fromage maison|home made cheese|homemade cheese)\b',description):
        labels=[food for food in meal['ingredients'] if norm(food).startswith(('fromage maison','home made cheese','homemade cheese'))]
        if labels:
            chosen=max(labels,key=len)
            meal['ingredients']=[food for food in meal['ingredients'] if ingredient_key(food)!='paneer'
                and (food==chosen or not norm(food).startswith(('fromage maison','home made cheese','homemade cheese')))]


def verified_conflicts(meal, restriction):
    return [food for food in meal['ingredients'] if written_food(food,meal)
            and ingredient_key(food) in CONFLICT_KEYS[restriction]]


def guard_check(check, meal):
    result = deepcopy(check)
    trigger = result['trigger']
    grounded = trigger and any(ingredient_key(trigger) == ingredient_key(food)
        or norm(trigger) == norm(food) for food in meal['ingredients']) and written_food(trigger,meal)
    known_base = ingredient_key(trigger) if trigger else None
    supported = grounded and (known_base not in FOODS or known_base in CONFLICT_KEYS[result['restriction']])
    conflicts = verified_conflicts(meal,result['restriction'])
    if conflicts:
        # A FAIL with an omitted trigger can still be proved by a literal base food.
        if result['status'] != 'FAIL' or not supported:
            result.update(status='FAIL',trigger=conflicts[0],
                reason=('Aliment de base incompatible explicitement décrit : '+conflicts[0]+'.')[:200])
    elif result['status']=='FAIL' and not supported and norm(trigger) in {norm(n) for n in meal['included_dishes']}:
        result.update(status='UNKNOWN',trigger=None,reason=('Composition du composant inclus a verifier : '+trigger+'.')[:200])
    elif result['status'] == 'FAIL' and not supported:
        result.update(status='UNKNOWN',reason=(
            'Présence non confirmée de « '+(trigger or 'l’aliment en cause')+' » ; composition à vérifier.')[:200])
    return result


def option_only_group(meals):
    groups = defaultdict(list)
    for meal in meals:
        parts = [x.strip() for x in re.split(r'~|/|\s-\s',meal['name']) if x.strip()]
        if parts and all(exact_key(x) in FOODS for x in parts) and len({exact_key(x) for x in parts}) == 1:
            context = norm((meal['section'] or '')+' '+(meal['description'] or ''))
            if re.search(r'\b(choix|choose|choice|preparations?|specialites|specialties|cari|curr(?:y|ies))\b',context):
                groups[norm(meal['description'])].append(meal)
    return [row for rows in groups.values() if len(rows) >= 3 for row in rows]


def prepare_references(meals):
    groups = defaultdict(list)
    for meal in meals:groups[norm(meal['name'])].append(meal)
    return groups


def inclusion_description(meal):
    description=meal['description'] or ''
    missing=[name for name in meal['included_dishes'] if norm(name) not in norm(description)]
    return ' '.join(filter(None,[description,'Comprend : '+', '.join(missing)+'.' if missing else ''])) or None


def reconcile_components(meals, restrictions):
    groups = prepare_references(meals)
    edges = []
    for parent in meals:
        for reference in parent['included_dishes']:
            if ingredient_key(reference) in FOODS and parent['category'] != 'set_menu':
                continue  # An ingredient/staple is not another dish's recipe.
            children = [child for child in groups.get(norm(reference),[]) if child['category'] not in {'option','drink','other'}]
            # included_dishes is a structured explicit inclusion, not an ingredient.
            # A clear contradiction in prose (an alternative/extra/negation) still blocks the edge.
            if re.search(r'\b(ou|or)\b',norm(reference)):continue
            if not children:
                for check in parent['restriction_checks']:
                    if check['status']=='PASS':
                        check.update(status='UNKNOWN',trigger=None,
                            reason=('Composant inclus non décrit : '+reference+'.')[:200])
                continue
            if any(child is parent for child in children):continue
            clauses = [c for c in re.split(r'[.;,]',norm(parent['description'])) if norm(reference) in c]
            if any(re.search(r'\b(ou|or|option\w*|extra\w*|sans|without)\b',c) for c in clauses):continue
            edges.append((parent,children,reference))
    for _ in range(len(meals)):
        changed = False
        for parent,children,name in edges:
            if len(children) == 1:
                for food in children[0]['ingredients']:
                    if add_food(parent,food):changed=True
            for restriction in restrictions:
                check = next(c for c in parent['restriction_checks'] if c['restriction']==restriction)
                child_checks = [next(c for c in child['restriction_checks'] if c['restriction']==restriction) for child in children]
                if all(c['status']=='FAIL' for c in child_checks) and check['status']!='FAIL':
                    check.update(status='FAIL',trigger=child_checks[0]['trigger'],
                        reason=('Composant explicitement inclus incompatible : '+name+'.')[:200]);changed=True
                elif check['status']=='PASS' and any(c['status']!='PASS' for c in child_checks):
                    check.update(status='UNKNOWN',trigger=None,
                        reason=('Composition du composant inclus à confirmer : '+name+'. '+check['reason'])[:200]);changed=True
        if not changed:break
