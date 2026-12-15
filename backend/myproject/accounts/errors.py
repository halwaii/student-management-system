from django.db import DatabaseError, InterfaceError
from rest_framework.exceptions import APIException
from rest_framework.response import Response
from rest_framework.views import exception_handler


class ServiceUnavailable(APIException):
    status_code = 503
    default_detail = 'Service temporarily unavailable.'
    default_code = 'service_unavailable'


class AccountConflict(APIException):
    status_code = 409
    default_detail = 'An account already uses this email. Contact your institution to resolve it.'
    default_code = 'account_conflict'


def api_exception_handler(error, context):
    if isinstance(error, (DatabaseError, InterfaceError)):
        return Response({'detail': 'Database temporarily unavailable.'}, status=503)
    return exception_handler(error, context)
