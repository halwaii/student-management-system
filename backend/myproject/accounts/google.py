import hashlib
from functools import partial
from secrets import compare_digest

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import IntegrityError, transaction
from google.auth import exceptions
from google.auth.transport.requests import Request
from google.oauth2 import id_token
from rest_framework.exceptions import AuthenticationFailed

from .errors import AccountConflict, ServiceUnavailable
from .models import GoogleIdentity


def verify_credential(credential, nonce):
    if not settings.GOOGLE_CLIENT_ID:
        raise ServiceUnavailable('Google sign-in is not configured.')
    if not nonce:
        raise AuthenticationFailed('Sign-in has expired. Reload the page and try again.')
    try:
        claims = id_token.verify_oauth2_token(
            credential, partial(Request(), timeout=5), audience=settings.GOOGLE_CLIENT_ID,
        )
    except exceptions.TransportError as exc:
        if settings.DEBUG:
            print(f"Google verifier transport error: {type(exc).__name__}")
        raise ServiceUnavailable('Google verification is temporarily unavailable.') from None
    except (ValueError, exceptions.GoogleAuthError):
        raise AuthenticationFailed('Google credential is invalid or expired.') from None

    returned_nonce = claims.get('nonce')
    if not isinstance(returned_nonce, str) or not compare_digest(
        returned_nonce.encode('utf-8'), nonce.encode('utf-8')
    ):
        raise AuthenticationFailed('Sign-in has expired. Reload the page and try again.')

    subject = claims.get('sub')
    email = claims.get('email')
    if (
        not isinstance(subject, str) or not subject.isascii() or not 1 <= len(subject) <= 255
        or not isinstance(email, str) or len(email) > 254 or claims.get('email_verified') is not True
    ):
        raise AuthenticationFailed('Google did not return a verified account.')
    email = email.casefold()
    try:
        validate_email(email)
    except ValidationError:
        raise AuthenticationFailed('Google did not return a verified account.') from None
    if len(email) > 254:
        raise AuthenticationFailed('Google did not return a verified account.')
    return claims, email


def google_account(claims, email):
    subject = claims['sub']
    identity = GoogleIdentity.objects.select_related('user').filter(subject=subject).first()
    if identity:
        if identity.subject != subject:
            raise AccountConflict()
        return identity.user

    users = get_user_model().objects
    if users.filter(email__iexact=email).exists():
        raise AccountConflict()
    username = 'google_' + hashlib.sha256(subject.encode()).hexdigest()
    names = {
        field: claims[claim].strip()[:150]
        for field, claim in [('first_name', 'given_name'), ('last_name', 'family_name')]
        if isinstance(claims.get(claim), str)
    }
    try:
        with transaction.atomic():
            user = users.create_user(username=username, email=email, **names)
            GoogleIdentity.objects.create(user=user, subject=subject, email=email)
    except IntegrityError:
        identity = GoogleIdentity.objects.select_related('user').filter(subject=subject).first()
        if identity and identity.subject == subject:
            return identity.user
        if identity or GoogleIdentity.objects.filter(email=email).exists() or users.filter(
            email__iexact=email
        ).exists():
            raise AccountConflict() from None
        raise
    return user
