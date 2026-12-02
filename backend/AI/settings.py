"""Version complete 0.9.0 : priorite a la qualite, modele et raisonnement explicites."""
VERSION='0.9.0'
MODEL='gpt-5.4-2026-03-05'
EFFORT='low'
EFFORT_FAST='none'
MAX_OUTPUT_TOKENS=32000
MAX_CHECKS_PER_BATCH=200
MAX_BYTES=20*1024*1024
# Catalogue MVP MenuSafe (IDs partagés frontend + backend)
RESTRICTIONS={
    'dairy_free': 'Sans lait ni produits laitiers ; sans lactose ne signifie pas sans lait.',
    'gluten_free': 'Sans gluten : notamment ble, orge, seigle ; cereales, sauces et panures non detaillees a verifier.',
    'peanuts': 'Sans arachides/cacahuetes.',
    'tree_nuts': 'Sans fruits a coque (amandes, cajou, noix, noisettes, pignons, etc.) ; distinct des arachides et de la noix de coco.',
    'shellfish': 'Sans fruits de mer : crustaces et mollusques (crevettes, crabes, homard, moules, huitres, calamars, etc.).',
    'vegetarian': 'Sans viande, poisson, fruits de mer ou gelatine animale ; lait et oeufs permis.',
    'vegan': 'Sans produits animaux, y compris lait, oeufs, miel, poisson et bouillons animaux.',
    'pork_free': 'Sans porc ni produits derives du porc (jambon, bacon, lard, saucisse de porc, gelatine de porc, etc.).',
}

INVENTORY_PAGES_PER_BATCH=8
