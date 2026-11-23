import numpy as np, json
from transformers import AutoModelForSequenceClassification, TrainingArguments, Trainer, EarlyStoppingCallback
from sklearn.metrics import f1_score, accuracy_score
DEVICE = 'cuda' if torch.cuda.is_available() else 'cpu'
print('Training on:', DEVICE)
model = AutoModelForSequenceClassification.from_pretrained(BASE_MODEL, num_labels=NUM_LABELS, id2label=ID2LABEL, label2id=LABEL2ID)
lc = train_df['label'].value_counts().sort_index()
weights = torch.tensor([len(train_df)/(NUM_LABELS*lc.get(i,1)) for i in range(NUM_LABELS)], dtype=torch.float).to(DEVICE)
print('Class weights:', [round(w.item(),2) for w in weights])
def metrics(ep):
    logits, labels = ep
    preds = np.argmax(logits, axis=-1)
    return {'accuracy':float(accuracy_score(labels,preds)),'f1_macro':float(f1_score(labels,preds,average='macro',zero_division=0)),'f1_weighted':float(f1_score(labels,preds,average='weighted',zero_division=0))}
class WTrainer(Trainer):
    def compute_loss(self, model, inputs, return_outputs=False, **kwargs):
        labels = inputs.pop('labels')
        outputs = model(**inputs)
        loss = torch.nn.CrossEntropyLoss(weight=weights)(outputs.logits, labels)
        return (loss, outputs) if return_outputs else loss
args = TrainingArguments(
    output_dir='/content/checkpoints',
    num_train_epochs=5,
    per_device_train_batch_size=32,
    per_device_eval_batch_size=64,
    learning_rate=2e-5,
    weight_decay=0.01,
    warmup_ratio=0.1,
    eval_strategy='epoch',
    save_strategy='epoch',
    load_best_model_at_end=True,
    metric_for_best_model='f1_macro',
    greater_is_better=True,
    logging_steps=50,
    fp16=True,
    report_to='none',
    dataloader_num_workers=0
)
trainer = WTrainer(model=model, args=args, train_dataset=tokenized['train'], eval_dataset=tokenized['val'], compute_metrics=metrics, callbacks=[EarlyStoppingCallback(early_stopping_patience=2)])
print('Training...')
trainer.train()
print('Training complete.')
