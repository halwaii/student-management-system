import os

from django.core.management.utils import get_random_secret_key

os.environ.setdefault('DJANGO_SECRET_KEY', get_random_secret_key())
if os.environ.get('CAMPUSDESK_TEST_MYSQL') != '1':
    os.environ['DB_ENGINE'] = 'django.db.backends.sqlite3'
os.environ['DJANGO_DEBUG'] = 'True'

from .settings import *  # noqa: E402,F403

ALLOWED_HOSTS = ['testserver', 'localhost']
GOOGLE_CLIENT_ID = 'test-audience'
PASSWORD_HASHERS = ['django.contrib.auth.hashers.MD5PasswordHasher']
TEST_RUNNER = 'accounts.tests.SchemaTestRunner'
