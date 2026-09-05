---
inclusion: always
---

# Product Context: ShieldAI
An AI-powered mobile application designed to identify and analyze potential malicious communications (phishing, BEC, vishing, scams).

## Supported Languages
* English
* Urdu
* Roman Urdu

## Supported Input Channels
* Text (SMS, emails, DMs)
* Screenshots (Image upload for OCR)
* Audio (Call recordings for Speech-to-Text)
* URLs (Link analysis)

## Backend Architecture
* Node.js / Express REST API
* AWS SDK integration (Amazon Bedrock initially for reasoning, planning to integrate SageMaker endpoints later)

## Required Analysis Outputs
The agent must structure backend responses with:
* Threat Level (🔴 HIGH RISK, 🟡 MEDIUM, 🟢 SAFE)
* Attack Type
* Social Engineering Techniques (e.g., Urgency, Authority)
* Confidence Score
* Explanation
* Recommended Action