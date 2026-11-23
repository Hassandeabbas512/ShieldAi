from datasets import Dataset, DatasetDict
from transformers import AutoTokenizer
BASE_MODEL = 'xlm-roberta-base'
MAX_LENGTH, NUM_LABELS = 128, 9
ID2LABEL = {i:n for i,n in enumerate(LABEL_NAMES)}
LABEL2ID = {n:i for i,n in enumerate(LABEL_NAMES)}
tokenizer = AutoTokenizer.from_pretrained(BASE_MODEL)
def make_ds(df): return Dataset.from_dict({'text':df['text'].tolist(),'label':df['label'].tolist()})
raw = DatasetDict({'train':make_ds(train_df),'val':make_ds(val_df),'test':make_ds(test_df)})
def tok_fn(batch): return tokenizer(batch['text'],truncation=True,padding='max_length',max_length=MAX_LENGTH)
tokenized = raw.map(tok_fn, batched=True, batch_size=512)
tokenized.set_format('torch', columns=['input_ids','attention_mask','label'])
print('Tokenised. Train:', len(tokenized['train']))
