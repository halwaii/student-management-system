"""Fill missing local settings while preserving existing nonempty values."""
import argparse
import os
from pathlib import Path
import secrets
from dotenv import dotenv_values, set_key

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--existing-database', action='store_true')
args = parser.parse_args()
target = root / '.env'
if not target.exists():
    target.touch(mode=0o600)
values = dotenv_values(target)
defaults = dotenv_values(root / '.env.example')
defaults['DJANGO_SECRET_KEY'] = secrets.token_urlsafe(48)
if not args.existing_database:
    if (os.getenv('DB_HOST') or values.get('DB_HOST') or 'localhost') not in ('localhost', '127.0.0.1'):
        raise SystemExit('For a separate development database, use -ExistingDatabase.')
    defaults.update(DB_USER='campusdesk', DB_PASSWORD=secrets.token_urlsafe(32),
                    DEV_MYSQL_ROOT_PASSWORD=secrets.token_urlsafe(32))
for key, default in defaults.items():
    if default and not values.get(key) and not os.getenv(key):
        set_key(str(target), key, default, quote_mode='auto')
print('Local environment is ready. Google sign-in requires a configured Google web client ID.')
