"""Independent source-title inventory, then bounded targeted page repair on omissions."""
import re
from pathlib import Path
from typing import Literal
from pydantic import Field
from lite_models import StrictModel
from core import AnalysisError,keep_meal,normalized,_stats
from settings import MODEL,EFFORT,MAX_OUTPUT_TOKENS,INVENTORY_PAGES_PER_BATCH
from pipeline import _call,_cached,_path,_save,_add
ROOT=Path(__file__).parent


class EntryTitle(StrictModel):
    name:str=Field(min_length=1)
    section:str|None
    category:Literal['main','starter','dessert','set_menu','side','drink','other','option']


class InventoryPage(StrictModel):
    page:int=Field(ge=1)
    entries:list[EntryTitle]


class SourceInventory(StrictModel):
    pages:list[InventoryPage]


def title_keys(name):
    # Only spelling/punctuation and explicit bilingual title variants, never a recipe alias.
    parts=[name]+re.split(r'~|/|\n',name)
    return {re.sub(r'[\W_]','',normalized(part),flags=re.UNICODE) for part in parts if len(part.strip())>1 and re.sub(r'[\W_]','',normalized(part),flags=re.UNICODE)}


def missing_titles(page,inventory_page):
    found=set()
    for row in page.meals:
        if keep_meal(row.name,row.category,row.section):found.update(title_keys(row.name))
    return [entry.name for entry in inventory_page.entries
            if keep_meal(entry.name,entry.category,entry.section) and not found.intersection(title_keys(entry.name))]


def read_inventory(units,*,client,cache_dir=None,model=MODEL,effort=EFFORT,
                   max_output_tokens=MAX_OUTPUT_TOKENS,progress=None):
    prompt=(ROOT/'inventory_prompt.txt').read_text();stats=_stats();pages=[];batches=[];batch=[];size=0
    # Keep repeated per-page PDF resources comfortably below the combined input-file limit.
    for number,unit in enumerate(units,1):
        unit_size=len(unit.get('file_data',unit.get('image_url','')))
        if batch and (len(batch)>=INVENTORY_PAGES_PER_BATCH or size+unit_size>24*1024*1024):
            batches.append(batch);batch=[];size=0
        batch.append((number,unit));size+=unit_size
    if batch:batches.append(batch)
    for index,batch in enumerate(batches,1):
        wanted=[number for number,_ in batch]
        if progress:progress(f'Inventaire des titres — lot {index}/{len(batches)} (pages {wanted})…')
        import json
        content=[{'type':'input_text','text':json.dumps({'pages':wanted})}]
        for number,unit in batch:
            content.extend([{'type':'input_text','text':json.dumps({'page':number})},unit])
        key=_path(cache_dir,'inventory',{'model':model,'effort':effort,'prompt':prompt,
            'schema':SourceInventory.model_json_schema(),'content':content})
        result=_cached(key,SourceInventory)
        try:
            if result is None:
                result,part=_call(client,prompt,content,SourceInventory,model,max_output_tokens,effort)
                _save(key,result.model_dump());_add(stats,part,'inventory')
            else:stats['cache_hits']+=1
            ids=[page.page for page in result.pages]
            if len(ids)!=len(set(ids)) or set(ids)!=set(wanted):
                raise AnalysisError('Inventaire incomplet : pages absentes, dupliquees ou inconnues.')
        except AnalysisError as error:
            error.diagnostics['completed_calls']=stats
            raise
        pages.extend(result.pages)
    return SourceInventory(pages=sorted(pages,key=lambda p:p.page)),stats
