"""
Script 2: Generate synthetic Pakistani-context fraud messages using Claude (Bedrock).

This is a ONE-TIME bootstrapping step. It creates ~1,500 labeled examples
covering attack types that have no public dataset:
  - easypaisa_fraud  (Easypaisa / JazzCash OTP and account fraud)
  - investment_scam  (crypto / pyramid schemes targeting Pakistan)
  - impersonation    (FBR, NADRA, bank, police impersonation)
  - job_scam         (fake job offers in Gulf / locally)
  - vishing          (transcripts of fraudulent phone calls)
  - legitimate       (normal Pakistani SMS/WhatsApp conversations)

Each category gets ~250 examples in a mix of:
  - English
  - Roman Urdu (Urdu written in Latin script, e.g. "Ap ka account band ho gaya")
  - Code-mixed (English + Roman Urdu in same message)

Requires BEDROCK_MOCK=false and valid AWS credentials in .env

Run: python scripts/02_generate_synthetic_pk.py
Output: data/raw/synthetic_pk_fraud.csv
"""

import os
import json
import time
import random
import boto3
import pandas as pd
from dotenv import load_dotenv

# Load env from backend/.env
load_dotenv(os.path.join(os.path.dirname(__file__), "..", "..", ".env"))

RAW_DIR = os.path.join(os.path.dirname(__file__), "..", "data", "raw")
os.makedirs(RAW_DIR, exist_ok=True)

BEDROCK_REGION = os.getenv("AWS_REGION", "us-east-1")
MODEL_ID = os.getenv("BEDROCK_MODEL_ID", "anthropic.claude-3-5-sonnet-20241022-v2:0")

# ---------------------------------------------------------------------------
# Prompts per category
# ---------------------------------------------------------------------------

CATEGORY_PROMPTS = {
    "easypaisa_fraud": {
        "label": 5,
        "prompt": """Generate {n} realistic fraudulent SMS or WhatsApp messages impersonating Easypaisa or JazzCash customer support.
The messages should:
- Ask victims to share their OTP/PIN to "verify" or "unblock" their account
- Claim the account is blocked, hacked, or needs KYC verification
- Include urgency: "agar aap ne abhi reply nahi kia to account permanently block ho jayega"
- Mix English and Roman Urdu naturally (code-switching)
- Vary the format: some as SMS from a +92 number, some as WhatsApp messages
- Reference Pakistani context: CNIC, Easypaisa agent, JazzCash helpline

Return a JSON array of {n} strings. Only the array, no other text.
Example entry: "Easypaisa helpline: Ap ka account suspicious activity ki wajah se temporarily suspend ho gaya hai. Apna OTP share karein: 0300-1234567"
""",
    },
    "investment_scam": {
        "label": 6,
        "prompt": """Generate {n} realistic scam messages promoting fake investment schemes targeting people in Pakistan.
Include:
- Crypto "double your money" schemes in Roman Urdu and English
- Fake Forex trading groups on WhatsApp
- Pyramid / MLM schemes with references to Pakistani cities (Lahore, Karachi, Islamabad)
- Promises like "rozana 5000 rupay ghar baithe kamao"
- Urgency and social proof: "1000+ log pehle se join kar chuke hain"

Return a JSON array of {n} strings. Only the array, no other text.
""",
    },
    "impersonation": {
        "label": 7,
        "prompt": """Generate {n} realistic fraudulent messages impersonating Pakistani government or banking institutions.
Impersonate:
- FBR (Federal Board of Revenue): fake tax refund or penalty notices
- NADRA: fake CNIC expiry or biometric update threats
- Major banks (HBL, Meezan, UBL): fake fraud alerts asking for card details
- Police / FIA: fake cybercrime investigation notices

Use Roman Urdu and English. Include official-sounding language mixed with urgency.
Return a JSON array of {n} strings. Only the array, no other text.
""",
    },
    "job_scam": {
        "label": 8,
        "prompt": """Generate {n} realistic fake job offer messages targeting people in Pakistan.
Include:
- Gulf jobs (Dubai, Saudi Arabia) requiring advance processing fees
- Work from home schemes paying in dollars
- Messages in Roman Urdu like "Ghar baithe part time job, monthly 50,000 rupay"
- Requests for CNIC copy, passport, or advance "registration fee"
- Fake company names and HR contact numbers

Return a JSON array of {n} strings. Only the array, no other text.
""",
    },
    "vishing": {
        "label": 3,
        "prompt": """Generate {n} short transcripts of fraudulent phone calls (vishing) in Pakistan.
Each transcript should be 3-6 exchanges between a scammer and victim.
Scenarios:
- Bank fraud call: "Sir main HBL fraud prevention department se bol raha hoon..."
- Easypaisa agent: claiming the victim won a prize
- FBR officer: threatening arrest for unpaid taxes
- Tech support: claiming the victim's phone is hacked

Write in a mix of Roman Urdu and English. Format each as a short paragraph describing the call.
Return a JSON array of {n} strings. Only the array, no other text.
""",
    },
    "legitimate": {
        "label": 0,
        "prompt": """Generate {n} realistic normal/legitimate SMS or WhatsApp messages in Pakistani context.
Include:
- Genuine OTP messages from real banks: "Your HBL OTP is 847291. Valid for 5 minutes. Do not share."
- Real Easypaisa transaction confirmations
- Normal WhatsApp conversations between friends/family in Roman Urdu
- Legitimate delivery tracking SMS
- Normal BISP government payment notifications
- Casual chat messages like "kal milte hain", "kahan ho aajkal"

These must look completely legitimate and non-threatening.
Return a JSON array of {n} strings. Only the array, no other text.
""",
    },
}

N_PER_CATEGORY = 250  # generates ~1,500 total examples


def call_claude(prompt: str) -> list[str]:
    """Call Claude via Bedrock and parse the JSON array response."""
    client = boto3.client("bedrock-runtime", region_name=BEDROCK_REGION)

    body = {
        "anthropic_version": "bedrock-2023-05-31",
        "max_tokens": 4096,
        "messages": [{"role": "user", "content": prompt}],
    }

    response = client.invoke_model(
        modelId=MODEL_ID,
        contentType="application/json",
        accept="application/json",
        body=json.dumps(body),
    )

    raw = json.loads(response["body"].read())
    text = raw["content"][0]["text"].strip()

    # Strip markdown code fences if present
    if text.startswith("```"):
        text = text.split("```")[1]
        if text.startswith("json"):
            text = text[4:]
    if text.endswith("```"):
        text = text[: text.rfind("```")]

    return json.loads(text.strip())


def generate_category(name: str, config: dict) -> pd.DataFrame:
    print(f"  Generating {N_PER_CATEGORY} examples for: {name}")
    # Generate in 5 batches of 50 to stay within token limits
    batch_size = 50
    n_batches = N_PER_CATEGORY // batch_size
    all_texts = []

    for i in range(n_batches):
        prompt = config["prompt"].format(n=batch_size)
        try:
            batch = call_claude(prompt)
            all_texts.extend(batch)
            print(f"    Batch {i+1}/{n_batches}: {len(batch)} examples")
        except Exception as e:
            print(f"    Batch {i+1}/{n_batches} FAILED: {e}")
        time.sleep(1)  # avoid throttling

    df = pd.DataFrame({"text": all_texts, "label": config["label"], "attack_type": name, "language": "mixed", "source": "synthetic_pk"})
    return df


def main():
    if os.getenv("BEDROCK_MOCK") == "true":
        print("ERROR: BEDROCK_MOCK=true — this script requires real AWS credentials.")
        print("Set BEDROCK_MOCK=false and provide AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY.")
        return

    print("Generating synthetic Pakistani fraud dataset using Claude...")
    all_dfs = []

    for name, config in CATEGORY_PROMPTS.items():
        df = generate_category(name, config)
        all_dfs.append(df)

    combined = pd.concat(all_dfs, ignore_index=True)
    combined = combined.sample(frac=1, random_state=42).reset_index(drop=True)

    out = os.path.join(RAW_DIR, "synthetic_pk_fraud.csv")
    combined.to_csv(out, index=False)
    print(f"\nSaved {len(combined)} synthetic examples → {out}")
    print(combined["attack_type"].value_counts())


if __name__ == "__main__":
    main()