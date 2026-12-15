from django.utils import timezone
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.authentication import JWTAuthentication

from .models import LoginSession


class SessionJWTAuthentication(JWTAuthentication):
    def get_user(self, validated_token):
        user = super().get_user(validated_token)
        session_id = validated_token.get('sid')
        if not isinstance(session_id, str) or not LoginSession.objects.filter(
            id=session_id, user=user, revoked=False, expires_at__gt=timezone.now()
        ).exists():
            raise AuthenticationFailed('This session has ended.')
        return user
