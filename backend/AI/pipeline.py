"""Lecture neuve, calibration, evaluation et seconde verification ciblee."""
from collections import Counter
from copy import deepcopy
import hashlib
import json
import re
from pathlib import Path
from tempfile import NamedTemporaryFile
from typing import Literal
from openai import OpenAIError
from pydantic import Field, ValidationError
from core import AnalysisError, select_restrictions, _stats, file_units, finalize, keep_meal, normalized, resolve_restaurant_name
from guardrails import option_only_group, inclusion_description
from lite_models import StrictModel, Menu
from settings import MODEL, EFFORT, EFFORT_FAST, MAX_OUTPUT_TOKENS, MAX_CHECKS_PER_BATCH, RESTRICTIONS, VERSION
ROOT=Path(__file__).parent

class FoodText(StrictModel):
    category: Literal['main','starter','dessert','set_menu','side','drink','other','option']
    section: str | None
    included_dishes: list[str]
    name: str = Field(min_length=1, description='Titre du plat en francais.')
    original_name: str | None = Field(
        description='Titre exact sur le menu source (langue d’origine). null si le menu est deja en francais.'
    )
    description: str | None
    ingredients: list[str]

class Choice(StrictModel):
    name: str = Field(min_length=1)
    description: str | None
    ingredients: list[str]

class ChoiceGroup(StrictModel):
    label: str
    applies_to: list[int] = Field(description='Indices des fiches concernees, premiere fiche = 0.')
    selection: Literal['choose_one','unspecified']
    options: list[Choice]

class PageText(StrictModel):
    menu_language: str | None = Field(
        description='Code ISO 639-1 de la langue SOURCE du document (fr, en, es, …), avant traduction. null si indetectable.'
    )
    restaurant_name: str | None
    meals: list[FoodText]
    choice_groups: list[ChoiceGroup]
    warnings: list[str]


class ServerAlertOut(StrictModel):
    message: str = Field(min_length=1, max_length=800)

class Check(StrictModel):
    restriction: str
    explicit_conflict: str | None = Field(description='Aliment incompatible ECRIT dans la base/composant inclus, sinon null. Jamais un ingredient seulement possible.')
    uncertainty: str | None = Field(description='Doute concret pertinent pour cette restriction, en examinant AUSSI sauces, marinades, pates et composants non detailles ; aliment possible ou information manquante. null seulement sans doute concret. Ne pas ignorer une sauce au motif que la liste ingredients ne contient que ses aromates.')
    reason: str | None = Field(min_length=1,max_length=200,description='Courte justification pour PASS/FAIL. null pour UNKNOWN : uncertainty contient deja le doute precis.')

    @property
    def status(self):
        return 'FAIL' if self.explicit_conflict else 'UNKNOWN' if self.uncertainty else 'PASS'

    @property
    def trigger(self):
        return self.explicit_conflict

    @property
    def explanation(self):
        return self.uncertainty if self.status=='UNKNOWN' else self.reason

class Assessment(StrictModel):
    id: int
    configuration: list[str] = Field(description='Noms exacts des options retenues ensemble ; [] sans choix ou si indeterminable. Une meme configuration pour toutes les restrictions.')
    restriction_checks: list[Check]

class Review(StrictModel):
    meals: list[Assessment]

def _json(value):
    return json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(',',':'))

def _path(cache_dir,kind,payload):
    if cache_dir is None:return None
    key=hashlib.sha256(_json(payload).encode()).hexdigest()
    return Path(cache_dir)/kind/(key+'.json')

def _save(path,value):
    if path is None:return
    try:
        path.parent.mkdir(parents=True,exist_ok=True)
        with NamedTemporaryFile(mode='w',encoding='utf-8',dir=path.parent,suffix='.tmp',delete=False) as stream:
            json.dump(value,stream,ensure_ascii=False)
            temporary=Path(stream.name)
        temporary.replace(path)
    except OSError:
        # Keep the already paid response in memory if the disk is unavailable.
        pass

def _cached(path,model_type):
    try:return model_type.model_validate_json(path.read_text()) if path is not None else None
    except (OSError,ValueError,ValidationError):return None

def _add(stats,part,stage):
    for key in _stats():
        value=part.get(key,0)
        stats[key]=None if stats.get(key) is None or value is None else stats[key]+value
    stats[stage+'_calls']=stats.get(stage+'_calls',0)+part.get('api_calls',0)

def _call(client,prompt,content,model_type,model,max_output_tokens,effort=EFFORT):
    if type(max_output_tokens) is not int or not 1 <= max_output_tokens <= 64000:
        raise AnalysisError('Plafond de sortie invalide.')
    try:
        response=client.responses.create(model=model,instructions=prompt,
            input=[{'role':'user','content':content}],
            text={'format':{'type':'json_schema','name':model_type.__name__,'strict':True,
                            'schema':model_type.model_json_schema()},'verbosity':'low'},
            reasoning={'effort':effort},max_output_tokens=max_output_tokens,store=False)
    except OpenAIError as exc:
        raise AnalysisError('Appel API impossible. Verifie cle, quota et connexion ; aucune relance automatique.') from exc
    usage=response.usage
    diagnostic={'status':response.status,'incomplete_reason':response.incomplete_details.reason if response.incomplete_details else None,
                'usage':usage.model_dump() if usage else None}
    if response.status!='completed':
        raise AnalysisError('Reponse incomplete ; aucun resultat global sauvegarde. Les appels effectues peuvent etre factures.',diagnostic)
    if any(p.type=='refusal' for x in response.output if x.type=='message' for p in x.content):
        raise AnalysisError('Reponse refusee par le modele.',diagnostic)
    try:parsed=model_type.model_validate_json(response.output_text)
    except ValidationError as exc:raise AnalysisError('Reponse JSON invalide.',diagnostic) from exc
    return parsed,{'api_calls':1,'input_tokens':usage.input_tokens if usage else None,
        'output_tokens':usage.output_tokens if usage else None,
        'reasoning_tokens':usage.output_tokens_details.reasoning_tokens if usage and usage.output_tokens_details else None}

def _validate_page(page):
    for group in page.choice_groups:
        if not group.options or not group.applies_to or len(set(group.applies_to))!=len(group.applies_to) or any(
            type(i) is not int or i<0 or i>=len(page.meals) for i in group.applies_to):
            raise AnalysisError('Liens de choix invalides dans la lecture du menu.')
    # General structural guard: a choice grid cannot replace the preparations.
    rows=[dict(m.model_dump(),restriction_checks=[]) for m in page.meals]
    if option_only_group(rows) and not any(keep_meal(m.name,m.category,m.section) and m.category!='option' for m in page.meals):
        raise AnalysisError('Grille de choix sans preparation. Lecture conservee ; verifier cette page avant une relecture volontaire.')

def resolve_menu_language(pages):
    """Majority ISO 639-1 code across pages; ignore invalid values."""
    codes=[]
    for page in pages:
        lang=(page.menu_language or '').strip().lower()
        if re.fullmatch(r'[a-z]{2}',lang):
            codes.append(lang)
    if not codes:
        return None
    return Counter(codes).most_common(1)[0][0]


def prepare_menu(pages):
    """Keep text, source relations and components; add choices to final descriptions only."""
    rows=[];groups=[];warnings=[]
    for number,page in enumerate(pages,1):
        offset=len(rows)
        rows.extend(m.model_dump() for m in page.meals)
        for group in page.choice_groups:
            data=group.model_dump();data['applies_to']=[offset+i for i in data['applies_to']];groups.append(data)
        warnings.extend(f'Page {number} : {w}' for w in page.warnings)
    for i,row in enumerate(rows):
        row['id']=i
        if 'dessert' in normalized(row['section'] or '') and keep_meal(row['name'],row['category'],row['section']):
            row['category']='dessert'
        options={normalized(o['name']) for g in groups if i in g['applies_to'] for o in g['options']}
        choices=[name for name in row['included_dishes'] if re.search(r'\b(ou|or)\b',normalized(name)) or normalized(name) in options]
        row['included_dishes']=[name for name in row['included_dishes'] if name not in choices]
        missing=[name for name in choices if normalized(name) not in normalized(row['description'] or '')]
        if missing:row['description']=' '.join(filter(None,[row['description'],'Choix mentionnes : '+', '.join(missing)+'.']))
    # Side/component rows stay in text context but are never returned as public dishes.
    return {'restaurant_name':resolve_restaurant_name([p.restaurant_name for p in pages])[0],
            'menu_language':resolve_menu_language(pages),
            'meals':rows,'choice_groups':groups,'warnings':warnings}


def generate_server_alert(menu_language,restrictions,*,client,model=MODEL,effort=EFFORT_FAST,
                          max_output_tokens=1200,cache_dir=None):
    """Return (message|None, usage_stats). Skip API for fr/en/unknown language."""
    stats=_stats()
    lang=(menu_language or '').strip().lower()
    # Waiter card only for menus that are neither French nor English.
    if lang in {'','fr','en'} or not re.fullmatch(r'[a-z]{2}',lang):
        return None,stats
    payload={
        'menu_language':lang,
        'restrictions':{r:RESTRICTIONS[r] for r in restrictions},
    }
    prompt=(ROOT/'server_alert_prompt.txt').read_text()
    key=_path(cache_dir,'server_alert',{'model':model,'effort':effort,'prompt':prompt,
                                        'schema':ServerAlertOut.model_json_schema(),'input':payload})
    cached=_cached(key,ServerAlertOut)
    if cached is not None:
        stats['cache_hits']=1
        return (cached.message.strip() or None),stats
    parsed,part=_call(client,prompt,[{'type':'input_text','text':_json(payload)}],ServerAlertOut,
                      model,max_output_tokens,effort)
    _save(key,parsed.model_dump())
    _add(stats,part,'server_alert')
    return (parsed.message.strip() or None),stats


def attach_server_fields(result,menu,*,restrictions,client,model=MODEL,effort=EFFORT_FAST,
                         max_output_tokens=MAX_OUTPUT_TOKENS,cache_dir=None,progress=None):
    """Add menu_language + conditional server_alert onto the public result dict."""
    language=menu.get('menu_language')
    result['menu_language']=language
    result['server_alert']=None
    try:
        if progress and language not in (None,'fr','en'):
            progress('Message pour le serveur…')
        message,alert_stats=generate_server_alert(
            language,restrictions,client=client,model=model,effort=effort,
            max_output_tokens=min(1200,max_output_tokens),cache_dir=cache_dir,
        )
        result['server_alert']=message
    except AnalysisError:
        # Pitch-safe: analysis results stay usable if the alert call fails.
        alert_stats=_stats()
        result['server_alert']=None
    return result,alert_stats

def review_payload(menu,restrictions):
    # No PDF, no base64, no former decisions and no duplicated prose in requested output.
    return {'restrictions':{r:RESTRICTIONS[r] for r in restrictions},
        'meals':menu['meals'],'choice_groups':menu.get('choice_groups',[]),'warnings':menu.get('warnings',[])}

def validate_review(review,menu,restrictions,target_ids=None,fixed_configurations=None):
    expected={m['id'] for m in menu['meals'] if m['category'] not in {'option','drink','other'}}
    if target_ids is not None:expected=set(target_ids)
    ids=[m.id for m in review.meals]
    if len(ids)!=len(set(ids)) or set(ids)!=expected:
        raise AnalysisError('Evaluation incomplete : indices de plats absents, dupliques ou inconnus.')
    for meal in review.meals:
        groups=[g for g in menu.get('choice_groups',[]) if meal.id in g['applies_to']]
        available={o['name'] for g in groups for o in g['options']}
        if len(set(meal.configuration))!=len(meal.configuration) or any(c not in available for c in meal.configuration):
            raise AnalysisError('Configuration avec un choix inconnu ou duplique.')
        if any(c.status=='PASS' for c in meal.restriction_checks):
            for group in groups:
                chosen=set(meal.configuration).intersection(o['name'] for o in group['options'])
                if not chosen or (group['selection']=='choose_one' and len(chosen)!=1):
                    raise AnalysisError('PASS sans configuration commune precise pour les choix du plat.')
        if fixed_configurations is not None and set(meal.configuration)!=set(fixed_configurations[meal.id]):
            raise AnalysisError('La seconde verification doit conserver la meme configuration de choix.')
        checks=[c.restriction for c in meal.restriction_checks]
        if len(set(checks))!=len(checks) or set(checks)!=set(restrictions):
            raise AnalysisError('Evaluation incomplete : restrictions absentes, dupliquees ou inconnues.')
        for check in meal.restriction_checks:
            if check.status!='UNKNOWN' and not check.reason:
                raise AnalysisError('Justification de compatibilite/conflit absente. Aucune relance automatique.')
            if any(value is not None and (not value.strip() or len(value)>200)
                   for value in [check.explicit_conflict,check.uncertainty]):
                raise AnalysisError('Conflit ou doute vide/trop long. Reponse brute conservee ; aucune relance automatique.')

def public_result(menu,review,restrictions):
    by_id={row.id:row for row in review.meals};rows=deepcopy(menu['meals'])
    for row in rows:
        check=by_id.get(row.pop('id'))
        row['restriction_checks']=[dict(restriction=c.restriction,status=c.status,trigger=c.trigger,reason=c.explanation) for c in check.restriction_checks] if check else []
        if check and check.configuration:
            for item in row['restriction_checks']:
                if item['status']=='PASS':
                    prefix='Avec '+', '.join(check.configuration)+' : '
                    if not all(normalized(name) in normalized(item['reason']) for name in check.configuration):
                        item['reason']=(prefix+item['reason'])[:200]
    # Reuse literal-food proof and component propagation, not old model decisions.
    result=finalize(Menu(restaurant_name=menu['restaurant_name'],meals=rows),restrictions)
    # Display alternatives without polluting the base ingredients.
    for meal in result['meals']:
        source=[r for r in menu['meals'] if normalized(r['name'])==normalized(meal['name']) and inclusion_description(r)==meal['description']]
        ids={r['id'] for r in source}
        notes=[]
        for group in menu.get('choice_groups',[]):
            if ids.intersection(group['applies_to']):
                label='Choix unique' if group['selection']=='choose_one' else 'Choix du menu (regle non precisee)'
                text=label+' : '+', '.join(o['name'] for o in group['options'])+'.'
                if text not in notes and not all(normalized(o['name']) in normalized(meal['description'] or '') for o in group['options']):notes.append(text)
        if notes:meal['description']=' '.join(filter(None,[meal['description'],*notes]))
    return result

def status_summary(result):
    counts=Counter()
    for meal in result['meals']:
        statuses={c['status'] for c in meal['restriction_checks']}
        counts['a_eviter' if 'FAIL' in statuses else 'incertains' if 'UNKNOWN' in statuses else 'compatibles_estimes']+=1
    return dict(counts)


def extract_file(path,*,client,cache_dir=None,model=MODEL,effort=EFFORT,
                 max_output_tokens=MAX_OUTPUT_TOKENS,progress=None,inventory=None):
    """Only this version's page cache, within the explicitly selected analysis run."""
    units=file_units(path);prompt=(ROOT/'extract_prompt.txt').read_text()
    stats=_stats();pages=[];repairs=[]
    inventory_pages={} if inventory is None else {p.page:p for p in inventory.pages}
    if inventory is not None and set(inventory_pages)!=set(range(1,len(units)+1)):
        raise AnalysisError('Inventaire de lecture incomplet.')
    for number,unit in enumerate(units,1):
        if progress:progress(f'Lecture du menu {number}/{len(units)}…')
        key=_path(cache_dir,'extraction',{'model':model,'effort':effort,'prompt':prompt,
            'schema':PageText.model_json_schema(),'unit':unit})
        page=_cached(key,PageText)
        if page is None:
            try:page,part=_call(client,prompt,[unit],PageText,model,max_output_tokens,effort)
            except AnalysisError as error:
                error.diagnostics['completed_calls']=stats
                raise
            _save(key,page.model_dump())
            _add(stats,part,'extraction')
        else:stats['cache_hits']+=1
        try:_validate_page(page)
        except AnalysisError as error:
            error.diagnostics['completed_calls']=stats
            raise
        if inventory is not None:
            from source_inventory import missing_titles
            missing=missing_titles(page,inventory_pages[number])
            if missing:
                repair_prompt=prompt+'\nUn inventaire independant signale ces titres absents : '+_json(missing)+'. Relis cette page et retourne toute son extraction. Verifie les titres dans le document ; ne les invente pas si l’inventaire est errone. Respecte la rubrique dessert. Corrige aussi les warnings devenus obsoletes.'
                repair_key=_path(cache_dir,'reading_repairs',{'model':model,'effort':effort,'prompt':repair_prompt,
                    'schema':PageText.model_json_schema(),'unit':unit})
                repaired=_cached(repair_key,PageText)
                try:
                    if repaired is None:
                        if progress:progress(f'Page {number} — relecture ciblee des titres manquants : '+', '.join(missing))
                        repaired,part=_call(client,repair_prompt,[unit],PageText,model,max_output_tokens,effort)
                        _save(repair_key,repaired.model_dump());_add(stats,part,'extraction')
                    else:stats['cache_hits']+=1
                    _validate_page(repaired)
                    remaining=missing_titles(repaired,inventory_pages[number])
                    if remaining:raise AnalysisError('Lecture encore incomplete apres une relecture ciblee. Aucune relance automatique supplementaire.',
                        {'page':number,'missing_titles':remaining})
                except AnalysisError as error:
                    error.diagnostics['completed_calls']=stats
                    raise
                repairs.append({'page':number,'missing_titles':missing});page=repaired
        pages.append(page)
    stats['repaired_pages']=repairs
    return pages,stats


def _evaluate_batch(menu,restrictions,*,client,cache_dir=None,model=MODEL,effort=EFFORT,
             max_output_tokens=MAX_OUTPUT_TOKENS,kind='review',target_ids=None,fixed_configurations=None):
    restrictions=select_restrictions(restrictions)
    eligible={m['id'] for m in menu['meals'] if m['category'] not in {'option','drink','other'}}
    target_ids=sorted(eligible) if target_ids is None else target_ids
    if (not isinstance(target_ids,list) or any(type(i) is not int or i not in eligible for i in target_ids)
        or len(set(target_ids))!=len(target_ids)):
        raise AnalysisError('Indices a verifier invalides.')
    if not target_ids:return Review(meals=[]),_stats()
    payload=review_payload(menu,restrictions);payload['target_ids']=target_ids
    prompt=(ROOT/'review_prompt.txt').read_text()
    prompt+='\nRetourne un controle pour chaque id dans target_ids, et seulement ces ids. Les autres fiches sont du contexte.'
    if fixed_configurations is not None:
        if set(fixed_configurations)!=set(target_ids):raise AnalysisError('Configurations de verification incompletes.')
        payload['configurations_to_verify']=[{'id':i,'configuration':fixed_configurations[i]} for i in target_ids]
        prompt+='\n'+(ROOT/'audit_prompt.txt').read_text()
    key=_path(cache_dir,kind,{'model':model,'effort':effort,'prompt':prompt,
                            'schema':Review.model_json_schema(),'input':payload})
    review=_cached(key,Review);stats=_stats()
    if review is None:
        review,part=_call(client,prompt,[{'type':'input_text','text':_json(payload)}],Review,
                          model,max_output_tokens,effort)
        _save(key,review.model_dump());_add(stats,part,kind)
    else:stats['cache_hits']+=1
    try:validate_review(review,menu,restrictions,target_ids,fixed_configurations)
    except AnalysisError as error:
        error.diagnostics={'raw_response':review.model_dump(),'completed_calls':stats}
        raise
    return review,stats


def evaluate(menu,restrictions,*,client,cache_dir=None,model=MODEL,effort=EFFORT,
             max_output_tokens=MAX_OUTPUT_TOKENS,kind='review',target_ids=None,
             fixed_configurations=None,progress=None):
    restrictions=select_restrictions(restrictions)
    eligible={m['id'] for m in menu['meals'] if m['category'] not in {'option','drink','other'}}
    target_ids=sorted(eligible) if target_ids is None else target_ids
    if (not isinstance(target_ids,list) or any(type(i) is not int or i not in eligible for i in target_ids)
        or len(set(target_ids))!=len(target_ids)):
        raise AnalysisError('Indices a verifier invalides.')
    if fixed_configurations is not None and set(fixed_configurations)!=set(target_ids):
        raise AnalysisError('Configurations de verification incompletes.')
    size=max(1,MAX_CHECKS_PER_BATCH//len(restrictions))
    batches=[target_ids[i:i+size] for i in range(0,len(target_ids),size)]
    stats=_stats();rows=[]
    for number,ids in enumerate(batches,1):
        if progress:progress(f'Controle {kind} — lot {number}/{len(batches)} ({len(ids)} fiches)…')
        fixed=None if fixed_configurations is None else {i:fixed_configurations[i] for i in ids}
        try:
            response,part=_evaluate_batch(menu,restrictions,client=client,cache_dir=cache_dir,model=model,
                effort=effort,max_output_tokens=max_output_tokens,kind=kind,target_ids=ids,fixed_configurations=fixed)
        except AnalysisError as error:
            if error.diagnostics.get('completed_calls') is not None:
                _add(stats,error.diagnostics['completed_calls'],kind)
            error.diagnostics['completed_calls']=stats
            raise
        rows.extend(response.meals);_add(stats,part,kind)
    result=Review(meals=rows)
    validate_review(result,menu,restrictions,target_ids,fixed_configurations)
    return result,stats


def audit_review(menu,primary,restrictions,*,client,cache_dir=None,model=MODEL,effort=EFFORT,
                max_output_tokens=MAX_OUTPUT_TOKENS,progress=None):
    """Independent pass over potential PASS/UNKNOWN; preserve a common configuration.

    The second request sees source text and choices, not the first statuses/reasons.
    Its purpose is to catch optimistic passes and concrete recipe uncertainties.
    One verification pass in bounded batches, never a retry loop.
    """
    sources={row['id']:row for row in menu['meals']}
    targets=[m.id for m in primary.meals if sources[m.id]['included_dishes'] or any(c.status!='FAIL' for c in m.restriction_checks)]
    configurations={m.id:m.configuration for m in primary.meals if m.id in targets}
    secondary,stats=evaluate(menu,restrictions,client=client,cache_dir=cache_dir,model=model,effort=effort,
        max_output_tokens=max_output_tokens,kind='audit',target_ids=targets,fixed_configurations=configurations,progress=progress)
    other={m.id:m for m in secondary.meals};merged=primary.model_copy(deep=True)
    changes=[];rank={'PASS':0,'UNKNOWN':1,'FAIL':2}
    for meal in merged.meals:
        if meal.id not in other:continue
        by_restriction={c.restriction:c for c in other[meal.id].restriction_checks}
        for index,check in enumerate(meal.restriction_checks):
            second=by_restriction[check.restriction]
            if rank[second.status]>rank[check.status]:
                meal.restriction_checks[index]=second.model_copy(deep=True)
                changes.append({'id':meal.id,'restriction':check.restriction,
                    'initial_status':check.status,'audit_status':second.status,'reason':second.explanation})
    # An unsupported model FAIL is still downgraded by literal proof in public_result.
    return merged,stats,{'target_ids':targets,'secondary_response':secondary.model_dump(),'changes':changes}


def analyze_file_fast(path,restrictions,*,client,cache_dir=None,model=MODEL,effort=EFFORT_FAST,
                      max_output_tokens=MAX_OUTPUT_TOKENS,progress=None):
    """Pipeline rapide : extraction parallele des pages + evaluation (effort=none par defaut).
    Pas de calibration, pas d'inventaire, pas d'audit. Traduction FR incluse."""
    from concurrent.futures import ThreadPoolExecutor,as_completed
    restrictions=select_restrictions(restrictions)
    units=file_units(path)
    if effort not in {'none','low','medium','high','xhigh'}:raise AnalysisError('Niveau de raisonnement invalide.')
    if type(max_output_tokens) is not int or not 1<=max_output_tokens<=64000:raise AnalysisError('Plafond de sortie invalide.')
    stats=_stats();stage_usage={};stage='extraction';diagnostic={'version':VERSION,'model':model,'effort':effort,'fast_mode':True}
    prompt=(ROOT/'extract_prompt.txt').read_text()

    def _extract_page(number,unit):
        key=_path(cache_dir,'extraction',{'model':model,'effort':effort,'prompt':prompt,
            'schema':PageText.model_json_schema(),'unit':unit})
        cached=_cached(key,PageText)
        if cached is not None:
            return number,cached,{'cache_hits':1,'api_calls':0,'input_tokens':0,'output_tokens':0,'reasoning_tokens':0}
        page,part=_call(client,prompt,[unit],PageText,model,max_output_tokens,effort)
        _save(key,page.model_dump())
        _validate_page(page)
        return number,page,part

    try:
        if progress:progress(f'1/2 — Extraction parallele de {len(units)} page(s)…')
        pages_dict={};extraction_stats=_stats()
        with ThreadPoolExecutor(max_workers=min(len(units),8)) as executor:
            futures={executor.submit(_extract_page,n,u):n for n,u in enumerate(units,1)}
            for future in as_completed(futures):
                number,page,part=future.result()
                pages_dict[number]=page;_add(extraction_stats,part,'extraction')
        extraction_stats['repaired_pages']=[]
        pages=[pages_dict[n] for n in sorted(pages_dict)]
        _add(stats,extraction_stats,'extraction');stage_usage['extraction']=extraction_stats
        menu=prepare_menu(pages);diagnostic['extracted_menu']=menu
        _save(None if cache_dir is None else Path(cache_dir).parent/'extraction.json',menu)
        stage='evaluation'
        if progress:progress('2/2 — Evaluation des restrictions…')
        primary,part=evaluate(menu,restrictions,client=client,cache_dir=cache_dir,model=model,effort=effort,
                              max_output_tokens=max_output_tokens,progress=progress)
        _add(stats,part,'review');stage_usage['evaluation']=part;diagnostic['primary_response']=primary.model_dump()
        result=public_result(menu,primary,restrictions)
        stage='server_alert'
        result,alert_part=attach_server_fields(
            result,menu,restrictions=restrictions,client=client,model=model,effort=effort,
            max_output_tokens=max_output_tokens,cache_dir=cache_dir,progress=progress,
        )
        _add(stats,alert_part,'server_alert');stage_usage['server_alert']=alert_part
        diagnostic.update(usage=stats,stage_usage=stage_usage,summary=status_summary(result),
                          menu_language=result.get('menu_language'),
                          server_alert=result.get('server_alert'),completed=True)
        _save(None if cache_dir is None else Path(cache_dir).parent/'diagnostic.json',diagnostic)
        stats['stage_usage']=stage_usage
        return result,stats
    except AnalysisError as error:
        partial=error.diagnostics.get('completed_calls')
        if partial is not None and stage not in stage_usage:
            _add(stats,partial,{'evaluation':'review'}.get(stage,stage))
            stage_usage[stage]=partial
        diagnostic.update(completed=False,failed_stage=stage,error=str(error),usage=stats,
                          stage_usage=stage_usage,failure=error.diagnostics)
        _save(None if cache_dir is None else Path(cache_dir).parent/'diagnostic.json',diagnostic)
        error.diagnostics=diagnostic
        raise


def analyze_file(path,restrictions,*,client,cache_dir=None,model=MODEL,effort=EFFORT,
                 max_output_tokens=MAX_OUTPUT_TOKENS,progress=None):
    from calibration import calibrate
    from source_inventory import read_inventory
    restrictions=select_restrictions(restrictions)
    units=file_units(path) # Validate the actual document before paying for calibration.
    if effort not in {'none','low','medium','high','xhigh'}:raise AnalysisError('Niveau de raisonnement invalide.')
    if type(max_output_tokens) is not int or not 1<=max_output_tokens<=64000:raise AnalysisError('Plafond de sortie invalide.')
    stats=_stats();stage_usage={};stage='calibration';diagnostic={'version':VERSION,'model':model,'effort':effort}
    try:
        if progress:progress('1/5 — Test de fonctionnement du controle des restrictions…')
        report,part=calibrate(restrictions,client=client,cache_dir=cache_dir,model=model,effort=effort,
                              max_output_tokens=max_output_tokens)
        _add(stats,part,'calibration');stage_usage['calibration']=part;diagnostic['calibration']=report
        if not report['passed']:
            raise AnalysisError('Le test de fonctionnement a echoue ; analyse du menu bloquee.',{'calibration':report})
        stage='inventory'
        if progress:progress('2/5 — Inventaire independant des titres et rubriques du document…')
        inventory,part=read_inventory(units,client=client,cache_dir=cache_dir,model=model,effort=effort,
            max_output_tokens=max_output_tokens,progress=progress)
        _add(stats,part,'inventory');stage_usage['inventory']=part;diagnostic['source_inventory']=inventory.model_dump()
        stage='extraction'
        if progress:progress(f'3/5 — Lecture de {len(units)} page(s)…')
        pages,part=extract_file(path,client=client,cache_dir=cache_dir,model=model,effort=effort,
                               max_output_tokens=max_output_tokens,progress=progress,inventory=inventory)
        _add(stats,part,'extraction');stage_usage['extraction']=part
        diagnostic['reading_repairs']=part.get('repaired_pages',[])
        menu=prepare_menu(pages);diagnostic['extracted_menu']=menu
        _save(None if cache_dir is None else Path(cache_dir).parent/'extraction.json',menu)
        stage='evaluation'
        if progress:progress('4/5 — Evaluation des restrictions sur le texte…')
        primary,part=evaluate(menu,restrictions,client=client,cache_dir=cache_dir,model=model,effort=effort,
                              max_output_tokens=max_output_tokens,progress=progress)
        _add(stats,part,'review');stage_usage['evaluation']=part;diagnostic['primary_response']=primary.model_dump()
        stage='verification'
        if progress:progress('5/5 — Seconde verification des compatibilites et des doutes…')
        checked,part,audit=audit_review(menu,primary,restrictions,client=client,cache_dir=cache_dir,
            model=model,effort=effort,max_output_tokens=max_output_tokens,progress=progress)
        _add(stats,part,'audit');stage_usage['verification']=part;diagnostic['audit']=audit
        result=public_result(menu,checked,restrictions)
        stage='server_alert'
        result,alert_part=attach_server_fields(
            result,menu,restrictions=restrictions,client=client,model=model,effort=effort,
            max_output_tokens=max_output_tokens,cache_dir=cache_dir,progress=progress,
        )
        _add(stats,alert_part,'server_alert');stage_usage['server_alert']=alert_part
        diagnostic.update(usage=stats,stage_usage=stage_usage,summary=status_summary(result),
                          menu_language=result.get('menu_language'),
                          server_alert=result.get('server_alert'),completed=True)
        _save(None if cache_dir is None else Path(cache_dir).parent/'diagnostic.json',diagnostic)
        stats['stage_usage']=stage_usage
        return result,stats
    except AnalysisError as error:
        partial=error.diagnostics.get('completed_calls')
        if partial is not None and stage not in stage_usage:
            _add(stats,partial,{'evaluation':'review','verification':'audit'}.get(stage,stage))
            stage_usage[stage]=partial
        diagnostic.update(completed=False,failed_stage=stage,error=str(error),usage=stats,
                          stage_usage=stage_usage,failure=error.diagnostics)
        _save(None if cache_dir is None else Path(cache_dir).parent/'diagnostic.json',diagnostic)
        error.diagnostics=diagnostic
        raise
