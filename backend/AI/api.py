"""API photo/PDF. Nouvelle analyse par defaut, cache partage seulement si demande."""
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from typing import Annotated
from uuid import uuid4
from fastapi import Depends, FastAPI, File, Form, HTTPException, Response, UploadFile
from openai import OpenAI
from core import AnalysisError, select_restrictions
from settings import MAX_BYTES, VERSION
from pipeline import analyze_file, analyze_file_fast

app=FastAPI(title='Restaurant AI',version=VERSION)
CACHE=Path(os.environ.get('MENU_CACHE_DIR',Path(__file__).parent/'analyses'))


def get_client():
    key=os.environ.get('OPENAI_API_KEY','').strip()
    if not key:raise HTTPException(503,'OPENAI_API_KEY manquante sur le serveur.')
    with OpenAI(api_key=key,timeout=600.0,max_retries=0) as client:yield client


@app.get('/restrictions')
def catalogue():
    from settings import RESTRICTIONS
    return RESTRICTIONS


def _run_analyze(menu,restrictions,response,reuse_cache,client,fast):
    try:
        selected=select_restrictions(json.loads(restrictions))
        name=Path((menu.filename or 'menu').replace('\\','/')).name
        if Path(name).suffix.lower() not in {'.pdf','.jpg','.jpeg','.png','.webp'}:
            raise AnalysisError('Photo JPG/PNG/WEBP ou PDF attendu.')
        data=menu.file.read(MAX_BYTES+1)
        if not 0<len(data)<=MAX_BYTES:raise AnalysisError('Fichier vide ou superieur a 20 Mio.')
    except (AnalysisError,ValueError) as error:raise HTTPException(422,str(error)) from error
    run=CACHE/('shared' if reuse_cache else uuid4().hex)
    fn=analyze_file_fast if fast else analyze_file
    with TemporaryDirectory() as directory:
        path=Path(directory)/name;path.write_bytes(data)
        try:result,usage=fn(path,selected,client=client,cache_dir=run/'cache')
        except AnalysisError as error:
            raise HTTPException(502,{'message':str(error),'diagnostics':error.diagnostics}) from error
    for key in ['api_calls','cache_hits','input_tokens','output_tokens','reasoning_tokens']:
        response.headers['X-'+key.replace('_','-').title()]=str(usage[key])
    for stage in ['calibration','inventory','extraction','review','audit']:
        response.headers['X-'+stage.title()+'-Calls']=str(usage.get(stage+'_calls',0))
    return result


@app.post('/analyze')
def analyze(menu:Annotated[UploadFile,File()],restrictions:Annotated[str,Form()],response:Response,
            reuse_cache:Annotated[bool,Form()]=False,client=Depends(get_client)):
    """Pipeline complet : calibration + inventaire + extraction + evaluation + audit (qualite maximale)."""
    return _run_analyze(menu,restrictions,response,reuse_cache,client,fast=False)


@app.post('/analyze/fast')
def analyze_fast(menu:Annotated[UploadFile,File()],restrictions:Annotated[str,Form()],response:Response,
                 reuse_cache:Annotated[bool,Form()]=False,client=Depends(get_client)):
    """Pipeline rapide : extraction + evaluation uniquement (3 appels pour 1 page, traduction incluse)."""
    return _run_analyze(menu,restrictions,response,reuse_cache,client,fast=True)
