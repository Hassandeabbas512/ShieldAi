from google.colab import drive
drive.mount('/content/drive')
import os
SAVE_DIR = '/content/drive/MyDrive/ShieldAI/shieldai-xlmr'
os.makedirs(SAVE_DIR, exist_ok=True)
print('Save dir:', SAVE_DIR)
