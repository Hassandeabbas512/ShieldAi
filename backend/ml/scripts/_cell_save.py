print('Saving to Google Drive...')
trainer.save_model(SAVE_DIR)
tokenizer.save_pretrained(SAVE_DIR)
with open(SAVE_DIR+'/label_map.json','w') as f: json.dump({'id2label':{str(k):v for k,v in ID2LABEL.items()},'label2id':LABEL2ID,'num_labels':NUM_LABELS},f,indent=2)
with open(SAVE_DIR+'/eval_results.json','w') as f: json.dump(results,f,indent=2)
print('Files saved:')
import os as _os
for fn in _os.listdir(SAVE_DIR): print(' ', fn, '(', round(_os.path.getsize(SAVE_DIR+'/'+fn)/1e6,1), 'MB)')
print('ALL DONE. Download shieldai-xlmr from Google Drive.')
