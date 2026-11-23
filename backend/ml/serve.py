import os, json, time
from pathlib import Path
from typing import Optional
import torch, numpy as np
from fastapi import FastAPI
from pydantic import BaseModel, Field
from transformers import AutoTokenizer, AutoModelForSequenceClassification

MODEL_DIR = Path(os.getenv('ML_MODEL_DIR', str(Path(__file__).parent / 'models' / 'shieldai-xlmr')))
THRESHOLD = float(os.getenv('ML_THRESHOLD', 0.80))
MAX_LEN = 128
DEVICE = 'cuda' if torch.cuda.is_available() else 'cpu'
_tok = _mdl = _lmap = None

FALLBACK = {'0':'legitimate','1':'phishing','2':'smishing','3':'vishing','4':'bec','5':'easypaisa_fraud','6':'investment_scam','7':'impersonation','8':'job_scam'}

def get_model():
    global _tok, _mdl, _lmap
    if _mdl is None:
        if not MODEL_DIR.exists(): raise RuntimeError('Model not found. Run scripts/04_train.py.')
        _tok = AutoTokenizer.from_pretrained(str(MODEL_DIR))
        _mdl = AutoModelForSequenceClassification.from_pretrained(str(MODEL_DIR))
        _mdl.to(DEVICE); _mdl.eval()
        lp = MODEL_DIR / 'label_map.json'
        _lmap = json.load(open(lp)) if lp.exists() else {'id2label': FALLBACK}
        print('Model loaded on ' + DEVICE)
    return _tok, _mdl, _lmap

app = FastAPI(title='ShieldAI ML Classifier', version='1.0.0')

class ClassifyRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=10000)
    input_type: Optional[str] = Field('text')

class ClassifyResponse(BaseModel):
    label: str
    label_id: int
    confidence: float
    is_threat: bool
    fast_path: bool
    all_scores: dict
    latency_ms: float
    model_version: str = 'xlm-roberta-base-shieldai-v1'

@app.on_event('startup')
async def startup():
    try: get_model()
    except RuntimeError as e: print('WARNING: ' + str(e))

@app.get('/health')
def health():
    return {'status':'ok','model_loaded':_mdl is not None,'device':DEVICE,'threshold':THRESHOLD}

@app.post('/classify', response_model=ClassifyResponse)
def classify(req: ClassifyRequest):
    t0 = time.time()
    tok, mdl, lmap = get_model()
    id2label = lmap['id2label']
    inp = tok(req.text, return_tensors='pt', truncation=True, padding='max_length', max_length=MAX_LEN)
    inp = {k: v.to(DEVICE) for k, v in inp.items()}
    with torch.no_grad():
        probs = torch.nn.functional.softmax(mdl(**inp).logits, dim=-1)[0].cpu().numpy()
    tid = int(np.argmax(probs))
    tlbl = id2label[str(tid)]
    tconf = float(probs[tid])
    return ClassifyResponse(label=tlbl, label_id=tid, confidence=round(tconf,6),
        is_threat=(tlbl!='legitimate'), fast_path=(tconf>=THRESHOLD),
        all_scores={id2label[str(i)]:round(float(p),6) for i,p in enumerate(probs)},
        latency_ms=round((time.time()-t0)*1000,2))

if __name__ == '__main__':
    import uvicorn
    listen_port = int(os.getenv('ML_PORT', 8000))
    uvicorn.run('serve:app', host='0.0.0.0', port=listen_port, workers=1)
