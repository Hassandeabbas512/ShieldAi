"""
Script 1: Download and cache raw datasets from HuggingFace Hub.

Datasets fetched:
  - ucirvine/sms_spam          → ham / spam baseline (5,574 messages)
  - ealvaradob/phishing-dataset → phishing emails + smishing SMS (~14k)

Run: python scripts/01_download_datasets.py
Output: data/raw/uci_sms_spam.csv
        data/raw/ealvarado_phishing.csv
"""

import os
import pandas as pd
from datasets import load_dataset

RAW_DIR = os.path.join(os.path.dirname(__file__), "..", "data", "raw")
os.makedirs(RAW_DIR, exist_ok=True)


def download_uci_sms_spam():
    print("Downloading UCI SMS Spam Collection...")
    ds = load_dataset("ucirvine/sms_spam", split="train", trust_remote_code=True)
    df = ds.to_pandas()
    # Columns: 'sms' (text), 'label' (0=ham, 1=spam)
    df = df.rename(columns={"sms": "text", "label": "raw_label"})
    out = os.path.join(RAW_DIR, "uci_sms_spam.csv")
    df.to_csv(out, index=False)
    print(f"  Saved {len(df)} rows → {out}")


def download_ealvarado_phishing():
    print("Downloading ealvaradob/phishing-dataset...")
    ds = load_dataset("ealvaradob/phishing-dataset", "sms_and_phishing_emails", split="train", trust_remote_code=True)
    df = ds.to_pandas()
    # Columns vary; normalise to 'text' + 'raw_label'
    # This dataset has 'text' and 'label' (0=legitimate, 1=phishing/smishing/spam)
    if "text" not in df.columns:
        # Some configs use 'message' or 'content'
        for alt in ["message", "content", "body"]:
            if alt in df.columns:
                df = df.rename(columns={alt: "text"})
                break
    if "label" in df.columns:
        df = df.rename(columns={"label": "raw_label"})
    out = os.path.join(RAW_DIR, "ealvarado_phishing.csv")
    df[["text", "raw_label"]].to_csv(out, index=False)
    print(f"  Saved {len(df)} rows → {out}")


if __name__ == "__main__":
    download_uci_sms_spam()
    download_ealvarado_phishing()
    print("\nAll raw datasets downloaded.")