from datasets import load_dataset
import pandas as pd, os
os.makedirs('/content/data', exist_ok=True)

print('Downloading UCI SMS Spam...')
ds1 = load_dataset('ucirvine/sms_spam', split='train', trust_remote_code=True)
df1 = ds1.to_pandas().rename(columns={'sms':'text','label':'raw_label'})
df1['label'] = df1['raw_label'].map({0:0, 1:2})
df1['source'] = 'uci'
print(f'  UCI: {len(df1)} rows')

print('Downloading ealvaradob/phishing-dataset...')
ds2 = load_dataset('ealvaradob/phishing-dataset', 'combined_full', split='train', trust_remote_code=True)
df2 = ds2.to_pandas()
print('  Columns:', df2.columns.tolist())
if 'text' not in df2.columns:
    for c in ['message','content','body','email_text']:
        if c in df2.columns: df2=df2.rename(columns={c:'text'}); break
if 'label' in df2.columns: df2=df2.rename(columns={'label':'raw_label'})
df2 = df2[['text','raw_label']].dropna()
df2['label'] = df2['raw_label'].map({0:0, 1:1})
df2['source'] = 'ealvarado'
print(f'  Phishing: {len(df2)} rows')

print('Downloading dodiML/phishing-dataset...')
ds3 = load_dataset('dodiML/phishing-dataset', split='train', trust_remote_code=True)
df3 = ds3.to_pandas()
if 'Message' in df3.columns: df3=df3.rename(columns={'Message':'text'})
if 'Category' in df3.columns:
    df3['label'] = df3['Category'].str.lower().map({'ham':0,'spam':2,'smishing':2})
else:
    df3['label'] = df3['label'].map({0:0,1:2})
df3 = df3[['text','label']].dropna()
df3['source'] = 'dodi'
print(f'  dodiML: {len(df3)} rows')
print('Public datasets done.')
