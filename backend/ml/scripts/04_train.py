"""
Script 4: Fine-tune XLM-RoBERTa-base on the ShieldAI 9-class fraud dataset.

Best run on Google Colab (free T4 GPU) or any CUDA machine.
CPU-only training works but takes ~8-12 hours — not recommended.

Usage:
  python scripts/04_train.py

Or on Google Colab, paste and run each section in a notebook cell.

Output:
  models/shieldai-xlmr/   ← HuggingFace model directory (safe_tensors + tokenizer)
  models/shieldai-xlmr/eval_results.json
"""

import os
import json
import numpy as np
import pandas as pd
from pathlib import Path

import torch
from datasets import Dataset, DatasetDict
from transformers import (
    AutoTokenizer,
    AutoModelForSequenceClassification,
    TrainingArguments,
    Trainer,
    EarlyStoppingCallback,
)
from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    f1_score,
    accuracy_score,
)

# ---------------------------------------------------------------------------
# Paths
# ---------------------------------------------------------------------------
BASE_DIR  = Path(__file__).parent.parent
PROC_DIR  = BASE_DIR / "data" / "processed"
MODEL_DIR = BASE_DIR / "models" / "shieldai-xlmr"
MODEL_DIR.mkdir(parents=True, exist_ok=True)

# ---------------------------------------------------------------------------
# Label taxonomy
# ---------------------------------------------------------------------------
LABEL_NAMES = [
    "legitimate",       # 0
    "phishing",         # 1
    "smishing",         # 2
    "vishing",          # 3
    "bec",              # 4
    "easypaisa_fraud",  # 5
    "investment_scam",  # 6
    "impersonation",    # 7
    "job_scam",         # 8
]
NUM_LABELS = len(LABEL_NAMES)
LABEL2ID   = {name: i for i, name in enumerate(LABEL_NAMES)}
ID2LABEL   = {i: name for i, name in enumerate(LABEL_NAMES)}

# ---------------------------------------------------------------------------
# Hyperparameters
# ---------------------------------------------------------------------------
BASE_MODEL   = "xlm-roberta-base"  # 270M params, multilingual, handles Roman Urdu
MAX_LENGTH   = 128                  # sufficient for SMS / short messages
BATCH_SIZE   = 32                   # reduce to 16 if OOM on GPU
LR           = 2e-5
EPOCHS       = 5
WARMUP_RATIO = 0.1
WEIGHT_DECAY = 0.01


def load_splits():
    print("Loading data splits...")
    train = pd.read_csv(PROC_DIR / "train.csv")
    val   = pd.read_csv(PROC_DIR / "val.csv")
    test  = pd.read_csv(PROC_DIR / "test.csv")

    for df in [train, val, test]:
        df.dropna(subset=["text", "label"], inplace=True)
        df["label"] = df["label"].astype(int)

    print(f"  train={len(train)}  val={len(val)}  test={len(test)}")
    return train, val, test


def tokenize_datasets(train_df, val_df, test_df, tokenizer):
    def make_hf_dataset(df):
        return Dataset.from_dict({
            "text":  df["text"].tolist(),
            "label": df["label"].tolist(),
        })

    raw = DatasetDict({
        "train": make_hf_dataset(train_df),
        "val":   make_hf_dataset(val_df),
        "test":  make_hf_dataset(test_df),
    })

    def tokenize(batch):
        return tokenizer(
            batch["text"],
            truncation=True,
            padding="max_length",
            max_length=MAX_LENGTH,
        )

    tokenized = raw.map(tokenize, batched=True, batch_size=256)
    tokenized.set_format("torch", columns=["input_ids", "attention_mask", "label"])
    return tokenized


def compute_metrics(eval_pred):
    logits, labels = eval_pred
    preds = np.argmax(logits, axis=-1)
    return {
        "accuracy": float(accuracy_score(labels, preds)),
        "f1_macro": float(f1_score(labels, preds, average="macro", zero_division=0)),
        "f1_weighted": float(f1_score(labels, preds, average="weighted", zero_division=0)),
    }


def train():
    # Check device
    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"Device: {device}")
    if device == "cpu":
        print("WARNING: Training on CPU will be very slow. Use a GPU if possible.")

    # Load tokenizer and model
    print(f"Loading {BASE_MODEL}...")
    tokenizer = AutoTokenizer.from_pretrained(BASE_MODEL)
    model = AutoModelForSequenceClassification.from_pretrained(
        BASE_MODEL,
        num_labels=NUM_LABELS,
        id2label=ID2LABEL,
        label2id=LABEL2ID,
    )

    # Load and tokenize data
    train_df, val_df, test_df = load_splits()
    tokenized = tokenize_datasets(train_df, val_df, test_df, tokenizer)

    # Compute class weights for imbalanced dataset
    label_counts = train_df["label"].value_counts().sort_index()
    total = len(train_df)
    class_weights = torch.tensor(
        [total / (NUM_LABELS * label_counts.get(i, 1)) for i in range(NUM_LABELS)],
        dtype=torch.float,
    ).to(device)
    print(f"Class weights: {class_weights.tolist()}")

    # Training arguments
    args = TrainingArguments(
        output_dir=str(MODEL_DIR / "checkpoints"),
        num_train_epochs=EPOCHS,
        per_device_train_batch_size=BATCH_SIZE,
        per_device_eval_batch_size=BATCH_SIZE,
        learning_rate=LR,
        weight_decay=WEIGHT_DECAY,
        warmup_ratio=WARMUP_RATIO,
        evaluation_strategy="epoch",
        save_strategy="epoch",
        load_best_model_at_end=True,
        metric_for_best_model="f1_macro",
        greater_is_better=True,
        logging_steps=50,
        fp16=(device == "cuda"),
        report_to="none",  # disable wandb/tensorboard
        dataloader_num_workers=0,  # safe default for Windows
    )

    # Custom trainer with weighted cross-entropy loss
    class WeightedTrainer(Trainer):
        def compute_loss(self, model, inputs, return_outputs=False, **kwargs):
            labels = inputs.pop("labels")
            outputs = model(**inputs)
            logits = outputs.logits
            loss_fn = torch.nn.CrossEntropyLoss(weight=class_weights)
            loss = loss_fn(logits, labels)
            return (loss, outputs) if return_outputs else loss

    trainer = WeightedTrainer(
        model=model,
        args=args,
        train_dataset=tokenized["train"],
        eval_dataset=tokenized["val"],
        compute_metrics=compute_metrics,
        callbacks=[EarlyStoppingCallback(early_stopping_patience=2)],
    )

    print("Starting training...")
    trainer.train()

    # Save final model + tokenizer
    print(f"Saving model → {MODEL_DIR}")
    trainer.save_model(str(MODEL_DIR))
    tokenizer.save_pretrained(str(MODEL_DIR))

    # Save label map
    label_map = {"id2label": ID2LABEL, "label2id": LABEL2ID, "num_labels": NUM_LABELS}
    with open(MODEL_DIR / "label_map.json", "w") as f:
        json.dump(label_map, f, indent=2)

    # Evaluate on test set
    print("Evaluating on test set...")
    test_preds_output = trainer.predict(tokenized["test"])
    test_preds = np.argmax(test_preds_output.predictions, axis=-1)
    test_labels = test_df["label"].tolist()

    report = classification_report(
        test_labels, test_preds,
        target_names=LABEL_NAMES,
        digits=4,
        zero_division=0,
    )
    print("\n" + report)

    # Save results
    results = {
        "accuracy":    float(accuracy_score(test_labels, test_preds)),
        "f1_macro":    float(f1_score(test_labels, test_preds, average="macro", zero_division=0)),
        "f1_weighted": float(f1_score(test_labels, test_preds, average="weighted", zero_division=0)),
        "report":      report,
    }
    with open(MODEL_DIR / "eval_results.json", "w") as f:
        json.dump(results, f, indent=2)

    print(f"\nDone. F1 macro: {results['f1_macro']:.4f}  Accuracy: {results['accuracy']:.4f}")
    print(f"Model saved to: {MODEL_DIR}")


if __name__ == "__main__":
    train()