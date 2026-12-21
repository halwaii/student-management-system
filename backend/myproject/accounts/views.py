from secrets import token_urlsafe

from django.conf import settings
from django.db import IntegrityError, connection, transaction
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.csrf import csrf_failure as django_csrf_failure
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.utils import datetime_from_epoch

from .authentication import SessionJWTAuthentication
from .google import google_account, verify_credential
from .models import Attendance, Enrollment, LoginSession, StudentAccess
from .serializers import AccessTokenSerializer, GoogleCredentialSerializer, ProfileSerializer

AUTH_PATH = '/api/auth/'
NONCE_AGE = 600


def csrf_failure(request, reason=''):
    if request.path.startswith('/api/'):
        return JsonResponse({'detail': 'CSRF validation failed. Reload the page and try again.'}, status=403)
    return django_csrf_failure(request, reason=reason)


@method_decorator(never_cache, name='dispatch')
class PrivateView(APIView):
    pass


@method_decorator(csrf_protect, name='dispatch')
class CookieAuthView(PrivateView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def get_authenticate_header(self, request):
        return 'Bearer realm="api"'


def set_cookie(response, name, value, max_age):
    response.set_cookie(
        name, value, max_age=max_age, httponly=True, secure=settings.SESSION_COOKIE_SECURE,
        samesite='Lax', path=AUTH_PATH,
    )


def session_response(user, refresh):
    response = Response({'access': str(refresh.access_token), 'user': ProfileSerializer(user).data})
    seconds = max(1, int((datetime_from_epoch(refresh['exp']) - timezone.now()).total_seconds()))
    set_cookie(response, settings.AUTH_REFRESH_COOKIE, str(refresh), seconds)
    return response


class BrowserSetupView(CookieAuthView):
    throttle_scope = 'csrf'

    def get(self, request):
        data = {'csrfToken': get_token(request)}
        if request.query_params.get('login') != '1':
            return Response(data)
        nonce = token_urlsafe(32)
        response = Response({**data, 'nonce': nonce})
        response.set_signed_cookie(
            settings.AUTH_NONCE_COOKIE, nonce, salt='google-login', max_age=NONCE_AGE,
            httponly=True, secure=settings.SESSION_COOKIE_SECURE, samesite='Lax', path=AUTH_PATH,
        )
        return response


class GoogleLoginView(CookieAuthView):
    throttle_scope = 'google'

    def post(self, request):
        payload = GoogleCredentialSerializer(data=request.data)
        payload.is_valid(raise_exception=True)
        nonce = request.get_signed_cookie(
            settings.AUTH_NONCE_COOKIE, default='', salt='google-login', max_age=NONCE_AGE,
        )
        claims, email = verify_credential(payload.validated_data['credential'], nonce)
        try:
            with transaction.atomic():
                user = google_account(claims, email)
                if not user.is_active:
                    raise AuthenticationFailed('This account is unavailable.')
                refresh = RefreshToken.for_user(user)
                login = LoginSession.objects.create(
                    user=user, login_nonce=nonce, refresh_jti=refresh['jti'],
                    expires_at=datetime_from_epoch(refresh['exp']),
                )
        except IntegrityError:
            if LoginSession.objects.filter(login_nonce=nonce).exists():
                raise AuthenticationFailed('This sign-in request was already used.') from None
            raise
        refresh['sid'] = str(login.pk)
        response = session_response(user, refresh)
        response.delete_cookie(settings.AUTH_NONCE_COOKIE, path=AUTH_PATH, samesite='Lax')
        return response


def read_refresh(request):
    try:
        token = RefreshToken(request.COOKIES.get(settings.AUTH_REFRESH_COOKIE, ''))
    except TokenError:
        raise InvalidToken('Refresh session is missing, invalid, or expired.') from None
    return token


class RefreshView(CookieAuthView):
    throttle_scope = 'session'

    @transaction.atomic
    def post(self, request):
        refresh = read_refresh(request)
        login = LoginSession.objects.select_for_update().filter(
            pk=refresh['sid'], user_id=refresh['user_id'], revoked=False, expires_at__gt=timezone.now(),
        ).first()
        if not login or login.refresh_jti != refresh['jti'] or not login.user.is_active:
            raise InvalidToken('Refresh session has ended.')
        refresh.set_jti()
        refresh.set_iat()
        login.refresh_jti = refresh['jti']
        login.save(update_fields=['refresh_jti'])
        return session_response(login.user, refresh)


class LogoutView(CookieAuthView):
    throttle_scope = 'session'

    def post(self, request):
        try:
            refresh = read_refresh(request)
        except InvalidToken:
            refresh = None
        if refresh:
            LoginSession.objects.filter(pk=refresh['sid'], user_id=refresh['user_id']).update(revoked=True)
        response = Response(status=204)
        response.delete_cookie(settings.AUTH_REFRESH_COOKIE, path=AUTH_PATH, samesite='Lax')
        return response


class ProfileView(PrivateView):
    def get(self, request):
        return Response(ProfileSerializer(request.user).data)


class VerifyView(PrivateView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_scope = 'session'

    def get_authenticate_header(self, request):
        return 'Bearer realm="api"'

    def post(self, request):
        payload = AccessTokenSerializer(data=request.data)
        payload.is_valid(raise_exception=True)
        auth = SessionJWTAuthentication()
        auth.get_user(auth.get_validated_token(payload.validated_data['token']))
        return Response({'valid': True})


class HealthView(PrivateView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request):
        return Response({'status': 'ok'})


class DatabaseHealthView(PrivateView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        with connection.cursor() as cursor:
            cursor.execute('SELECT 1')
            cursor.fetchone()
        return Response({'status': 'ok', 'database': 'available'})


class MyRecordsView(PrivateView):
    def get(self, request):
        link = StudentAccess.objects.select_related('student__department').filter(user=request.user).first()
        if not link:
            return Response({'student': None, 'enrollment': [], 'attendance': []})
        student = link.student
        enrollment = Enrollment.objects.filter(student=student).order_by('pk').values(
            'enrollment_id', 'course__name', 'applying_date', 'semester',
        )
        attendance = Attendance.objects.filter(student=student).order_by('-attendance_date', '-pk').values(
            'attendance_id', 'subject__subject_name', 'attendance_date', 'status',
        )
        return Response({
            'student': {'id': student.pk, 'name': student.name, 'department': student.department.dept_name},
            'enrollment': [
                {'id': row['enrollment_id'], 'course': row['course__name'],
                 'date': row['applying_date'], 'semester': row['semester']} for row in enrollment
            ],
            'attendance': [
                {'id': row['attendance_id'], 'subject': row['subject__subject_name'],
                 'date': row['attendance_date'], 'status': row['status']} for row in attendance
            ],
        })


class DashboardView(PrivateView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        from .campus import MODULES, quote

        with connection.cursor() as cursor:
            counts = {}
            for module, (table, _, _) in MODULES.items():
                cursor.execute('SELECT COUNT(*) FROM ' + quote(table))
                counts[module] = cursor.fetchone()[0]
            cursor.execute('SELECT COALESCE(SUM(IF(fees_paid=0,amount,0)),0), '
                           'COALESCE(SUM(IF(fees_paid=1,amount,0)),0) FROM fees')
            pending, paid = map(int, cursor.fetchone())
            cursor.execute('SELECT s.student_id, s.name, d.dept_name FROM student s '
                           'JOIN DEPARTMENT d ON d.dept_id=s.dept_id ORDER BY s.student_id DESC LIMIT 4')
            students = [dict(id=str(pk), name=name, department=dept) for pk, name, dept in cursor.fetchall()]
            cursor.execute("SELECT COUNT(*) FROM Attendance WHERE status = 'Present'")
            present = cursor.fetchone()[0]
            cursor.execute('SELECT exam_id, exam_name, exam_date FROM Examination WHERE exam_date >= CURRENT_DATE '
                           'ORDER BY exam_date, exam_id LIMIT 4')
            exams = [dict(id=str(pk), name=name, exam_date=day) for pk, name, day in cursor.fetchall()]
            cursor.execute("SELECT EXTRACT(YEAR_MONTH FROM applying_date), COUNT(*) FROM enrollment "
                           "WHERE applying_date BETWEEN DATE_FORMAT(CURRENT_DATE - INTERVAL 5 MONTH, '%%Y-%%m-01') "
                           "AND CURRENT_DATE GROUP BY 1 ORDER BY 1", [])
            months = [dict(name=f'{month // 100}-{month % 100:02}', Students=count) for month, count in cursor.fetchall()]
            cursor.execute("SELECT FLOOR(DATEDIFF(CURRENT_DATE, attendance_date)/7), SUM(status='Present'), "
                           "SUM(status='Absent') FROM Attendance WHERE attendance_date BETWEEN "
                           "CURRENT_DATE - INTERVAL 27 DAY AND CURRENT_DATE GROUP BY 1 ORDER BY 1 DESC")
            weeks = [dict(name=f'Week {4-int(week)}', Present=int(p or 0), Absent=int(a or 0))
                     for week, p, a in cursor.fetchall()]
        return Response(dict(counts=counts, present=present, pendingFees=pending, paidFees=paid, latestStudents=students,
                             examinations=exams, months=months, weeks=weeks))
