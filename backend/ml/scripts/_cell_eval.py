from sklearn.metrics import classification_report
print('Evaluating on test set...')
out = trainer.predict(tokenized['test'])
preds = np.argmax(out.predictions, axis=-1)
lbls  = test_df['label'].tolist()
print(classification_report(lbls, preds, target_names=LABEL_NAMES, digits=4, zero_division=0))
results = {'accuracy':float(accuracy_score(lbls,preds)),'f1_macro':float(f1_score(lbls,preds,average='macro',zero_division=0)),'f1_weighted':float(f1_score(lbls,preds,average='weighted',zero_division=0))}
print('Summary:', results)
