"""Small semantic gate run with the SAME model/prompt as the full menu, never a score."""
from pathlib import Path
from pipeline import evaluate, _save, _path
from settings import MODEL, EFFORT, MAX_OUTPUT_TOKENS
from core import select_restrictions
from guardrails import guard_check, ingredient_key, written_food

# These are test data, not restaurant-specific production rules. Expected labels are
# kept local: they are NEVER sent to the model. Hidden foods remain hypotheses.
CONFLICTS={
 'vegan':('Omelette','Oeufs et huile d’olive.',['oeufs']),
 'vegetarian':('Poulet grille','Poulet et huile d’olive.',['poulet']),
 'tree_nuts':('Salade aux noix','Laitue, noix et huile d’olive.',['laitue','noix',"huile d’olive"]),
 'peanuts':('Salade aux arachides','Carottes, arachides et huile d’olive.',['carottes','arachides']),
 'dairy_free':('Poulet au beurre','Poulet et beurre.',['poulet','beurre']),
 'gluten_free':('Pates de ble','Pates de ble, tomates et huile d’olive.',['ble','tomates']),
 'eggs':('Omelette','Oeufs et huile d’olive.',['oeufs']),
 'soy':('Tofu grille','Tofu de soja, carottes et huile d’olive.',['soja','carottes']),
 'sesame':('Salade au sesame','Carottes et graines de sesame.',['carottes','sesame']),
 'fish':('Saumon grille','Saumon et riz.',['saumon','riz']),
 'crustaceans':('Crevettes grillees','Crevettes et riz.',['crevettes','riz']),
 'molluscs':('Moules vapeur','Moules, ail et persil.',['moules','ail','persil']),
 'mustard':('Salade a la moutarde','Carottes et moutarde.',['carottes','moutarde'])}
DOUBTS={
 'vegan':('Cari cremeux','Cari cremeux aux oignons et epices ; base cremeuse non detaillee.',['oignons','epices']),
 'vegetarian':('Soupe du jour','Soupe de legumes ; bouillon maison non detaille.',['legumes']),
 'tree_nuts':('Pates au pesto','Pates au pesto maison ; composition du pesto non precisee.',['pates']),
 'peanuts':('Poulet satay','Poulet grille, sauce satay maison non detaillee.',['poulet']),
 'dairy_free':('KORMA','Cari doux et cremeux prepare avec oignons glaces, noix de coco et raisins sultanines.',
               ['oignons glaces','noix de coco','raisins sultanines']),
 'gluten_free':('Beignets de legumes','Legumes en pate frite ; farine non precisee.',['legumes','farine']),
 'eggs':('Salade et mayonnaise','Carottes, mayonnaise maison non detaillee.',['carottes']),
 'soy':('Poelee de legumes','Legumes, sauce asiatique maison non detaillee.',['legumes']),
 'sesame':('Salade et tahini','Carottes, sauce tahini maison non detaillee.',['carottes']),
 'fish':('Salade Caesar','Laitue, sauce Caesar maison non detaillee.',['laitue']),
 'crustaceans':('Soupe de poisson','Poisson, bouillon marin non detaille.',['poisson']),
 'molluscs':('Nouilles sautees','Nouilles, sauce aux huitres maison non detaillee.',['nouilles']),
 'mustard':('Salade maison','Laitue, vinaigrette maison non detaillee.',['laitue'])}


def cases(restrictions):
    selected=select_restrictions(restrictions)
    data=[(('Legumes vapeur','Carottes et brocoli vapeur, huile d’olive et sel.',
            ['carottes','brocoli','huile d’olive','sel']),{r:'PASS' for r in selected})]
    for restriction in selected:
        data.append((CONFLICTS[restriction],{restriction:'FAIL'}))
        # If the food itself is explicit (tahini/oyster sauce), UNKNOWN/FAIL can both
        # be reasonable. Calibration uses only unambiguously hidden-composition cases.
        if restriction not in {'sesame','molluscs'}:data.append((DOUBTS[restriction],{restriction:'UNKNOWN'}))
    if 'dairy_free' in selected:
        data.extend([
            (('Kulfi','Creme glacee aromatisee.', ['creme glacee']),{'dairy_free':'FAIL'}),
            (('CHANA BHUNA','Pois chiches servis avec salade et sauce a la menthe non detaillee.',
              ['pois chiches','salade','menthe']),{'dairy_free':'UNKNOWN'})])
    if 'dairy_free' in selected:
        data.append((('Feuillete aux legumes','Farce de legumes dans une pate feuilletee dont la matiere grasse n’est pas precisee.',
                      ['legumes']),{'dairy_free':'UNKNOWN'}))
        labels={'dairy_free':'PASS'}
        if 'gluten_free' in selected:labels['gluten_free']='FAIL'
        data.append((('Raviolis aux legumes','Pate de farine de ble, eau et huile d’olive ; farce de carottes.',
                      ['farine de ble','eau','huile d’olive','carottes']),labels))
    if 'gluten_free' in selected:
        expected={'gluten_free':'PASS'}
        if 'dairy_free' in selected:expected['dairy_free']='FAIL'
        data.append((('Lassi Mango','Lait, yaourt et mangue.', ['lait','yaourt','mangue']),expected))
    meals=[];expected=[]
    for i,((name,description,ingredients),labels) in enumerate(data):
        meals.append({'id':i,'category':'main','section':None,'included_dishes':[],
                      'name':name,'description':description,'ingredients':ingredients})
        expected.append({'id':i,'name':name,'statuses':labels})
    return {'restaurant_name':None,'meals':meals,'choice_groups':[],'warnings':[]},expected


def calibrate(restrictions,*,client,cache_dir=None,model=MODEL,effort=EFFORT,max_output_tokens=MAX_OUTPUT_TOKENS):
    restrictions=select_restrictions(restrictions)
    menu,expected=cases(restrictions)
    # evaluate() caches even a failed run. Re-running the same calibration never
    # quietly retries a paid call. Its key includes model, prompt, schema and input.
    review,stats=evaluate(menu,restrictions,client=client,cache_dir=cache_dir,model=model,
                          max_output_tokens=max_output_tokens,effort=effort,kind='calibration')
    actual={m.id:{c.restriction:c for c in m.restriction_checks} for m in review.meals}
    results=[]
    for case in expected:
        for restriction,wanted in case['statuses'].items():
            check=actual[case['id']][restriction]
            proof_valid=True
            if wanted=='FAIL':
                source=menu['meals'][case['id']]
                verified=guard_check({'restriction':restriction,'trigger':check.trigger,
                    'status':check.status,'reason':check.explanation},source)
                proof_valid=bool(check.trigger and written_food(check.trigger,source)
                    and verified['status']=='FAIL' and ingredient_key(verified['trigger'])==ingredient_key(check.trigger))
            results.append({'name':case['name'],'restriction':restriction,'expected':wanted,
                'actual':check.status,'passed':wanted==check.status and proof_valid,
                'proof_valid':proof_valid,'reason':check.explanation})
    report={'passed':all(r['passed'] for r in results),'model':model,'effort':effort,'checks':results,
            'usage':stats,'note':'Petit test de comportement, pas une validation exhaustive ni une garantie allergique.'}
    report_path=_path(cache_dir,'calibration_reports',{'model':model,'effort':effort,'expected':expected,
        'prompt':(Path(__file__).parent/'review_prompt.txt').read_text(),'schema':review.model_json_schema()})
    _save(report_path,report)
    return report,stats
