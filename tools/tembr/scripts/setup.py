"""First run: store only local credentials, never print the key."""
from pathlib import Path
from getpass import getpass
ROOT=Path(__file__).resolve().parents[1]
env=ROOT/'.env.local'
if env.exists():
 print('Local settings already exist; keeping them unchanged.')
else:
 print('Choose speech provider: 1 = ElevenLabs via AI STAR (recommended), 2 = Google Gemini.')
 selected=input('Provider [1]: ').strip()
 if selected not in ('','1','2'):raise SystemExit('Unknown provider; try again.')
 provider='google' if selected=='2' else 'starimg'
 key=getpass('Paste API key (hidden input): ').strip()
 if not key or any(c in key for c in '\r\n"\''):
  raise SystemExit('Invalid or empty key; no settings saved.')
 values={'TEMBR_PROVIDER':provider,'STARIMG_BASE_URL':'https://ai.starimg.ru/v1','STARIMG_API_KEY':key if provider=='starimg' else '', 'GEMINI_API_KEY':key if provider=='google' else ''}
 with env.open('x',encoding='utf-8') as f:
  for name,value in values.items():f.write(name+'="'+value+'"\n')
 print('Saved .env.local. Do not commit this file.')
