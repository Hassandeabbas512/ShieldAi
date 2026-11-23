from sklearn.model_selection import train_test_split
LABEL_NAMES = ['legitimate','phishing','smishing','vishing','bec','easypaisa_fraud','investment_scam','impersonation','job_scam']
all_dfs = []
for df, name in [(df1,'uci'),(df2,'ealvarado'),(df3,'dodi'),(df_pk,'synthetic_pk')]:
    d = df[['text','label','source']].copy().dropna(subset=['text','label'])
    d['text'] = d['text'].astype(str).str.strip()
    d = d[d['text'].str.len() > 5]
    d['label'] = d['label'].astype(int)
    d = d[d['label'].between(0,8)]
    all_dfs.append(d)
    print(name, ':', len(d), 'rows')
combined = pd.concat(all_dfs, ignore_index=True)
balanced = [combined[combined['label']==l].sample(min(len(combined[combined['label']==l]),3000),random_state=42) for l in range(9)]
combined = pd.concat(balanced, ignore_index=True).sample(frac=1,random_state=42).reset_index(drop=True)
print('Final:', len(combined))
for i,n in enumerate(LABEL_NAMES): print(f'  {i} {n}: {(combined[chr(108)+chr(97)+chr(98)+chr(101)+chr(108)]==i).sum()}')
train_df, temp_df = train_test_split(combined, test_size=0.2, random_state=42, stratify=combined['label'])
val_df, test_df   = train_test_split(temp_df,  test_size=0.5, random_state=42, stratify=temp_df['label'])
print(f'Splits: train={len(train_df)} val={len(val_df)} test={len(test_df)}')
for nm, df in [('train',train_df),('val',val_df),('test',test_df)]: df.to_csv(f'/content/data/{nm}.csv',index=False)
print('Saved.')
