import json, os
BASE = os.path.dirname(os.path.abspath(__file__))
OUT  = os.path.join(BASE, '..', 'colab', 'ShieldAI_Train.ipynb')

def md(s): return {'cell_type':'markdown','metadata':{},'source':[s]}
def code(name):
    src = open(os.path.join(BASE, name), encoding='utf-8').read()
    return {'cell_type':'code','metadata':{},'execution_count':None,'outputs':[],'source':[src]}

HEADER = '''# ShieldAI XLM-RoBERTa Fine-Tuning v2

**~30 min on free T4 GPU**

### What changed from v1:
- **ImportError fixed**: dataloader_num_workers=0 (Colab datasets/torch conflict)
- **3,200+ diverse synthetic examples** using template augmentation with randomized
  amounts, phone numbers, institutions, cities (no naive duplication)

### Label taxonomy:
| ID | Class | Description |
|---|---|---|
| 0 | legitimate | Normal SMS, OTP, delivery, chat |
| 1 | phishing | Email credential harvesting |
| 2 | smishing | SMS phishing with malicious link |
| 3 | vishing | Fraudulent phone call transcripts |
| 4 | bec | Business Email Compromise |
| 5 | easypaisa_fraud | Easypaisa/JazzCash OTP scams |
| 6 | investment_scam | Crypto/Forex/MLM fraud |
| 7 | impersonation | Fake bank/govt/FBR/NADRA |
| 8 | job_scam | Fake job offers (Gulf, WFH) |

**Before running: Runtime > Change runtime type > T4 GPU**'''

cells = [
    md(HEADER),
    code('_cell_gpu.py'),
    code('_cell_install.py'),
    code('_cell_drive.py'),
    code('_cell_public.py'),
    code('_cell_synth.py'),
    code('_cell_merge.py'),
    code('_cell_tok.py'),
    code('_cell_train.py'),
    code('_cell_eval.py'),
    code('_cell_save.py'),
    md('## Next steps\n1. Drive > ShieldAI > shieldai-xlmr > Download\n2. Extract to ackend/ml/models/shieldai-xlmr/\n3. Run: .\\\\venv\\\\Scripts\\\\python.exe serve.py\n4. Add ML_SERVICE_URL=http://localhost:8000 to ackend/.env'),
]

nb = {
    'nbformat': 4, 'nbformat_minor': 0,
    'metadata': {
        'colab': {'provenance': [], 'gpuType': 'T4'},
        'kernelspec': {'name': 'python3', 'display_name': 'Python 3'},
        'accelerator': 'GPU'
    },
    'cells': cells
}

with open(OUT, 'w', encoding='utf-8') as f:
    json.dump(nb, f, indent=1, ensure_ascii=False)

# Validate
with open(OUT, encoding='utf-8') as f:
    nb2 = json.load(f)
print('Valid notebook:', len(nb2['cells']), 'cells,', round(os.path.getsize(OUT)/1024,1), 'KB')
for i, c in enumerate(nb2['cells']):
    preview = ''.join(c['source'])[:80].replace(chr(10),' ')
    print(f'  {i+1}. [{c[chr(99)+chr(101)+chr(108)+chr(108)+chr(95)+chr(116)+chr(121)+chr(112)+chr(101)]}] {preview}')
