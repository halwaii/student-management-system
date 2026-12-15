from datetime import date, timedelta
from unittest.mock import patch

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.db import IntegrityError, OperationalError, connection, transaction
from django.test.runner import DiscoverRunner
from django.utils import timezone
from rest_framework.test import APIClient, APITestCase
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken

from .models import Attendance, Course, Department, Enrollment, GoogleIdentity, Student, StudentAccess, Subject


class SchemaTestRunner(DiscoverRunner):
    def setup_databases(self, **kwargs):
        config = super().setup_databases(**kwargs)
        if connection.vendor == 'sqlite':
            # These stand in for the relevant tables imported from schema.sql on MySQL.
            with connection.schema_editor() as editor:
                for model in (Department, Student, Course, Subject, Enrollment, Attendance):
                    editor.create_model(model)
        return config


class AuthTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient(enforce_csrf_checks=True)

    def bootstrap(self, client=None):
        client = client or self.client
        setup = client.get('/api/auth/csrf/?login=1').json()
        return setup['nonce'], {'HTTP_X_CSRFTOKEN': setup['csrfToken']}

    def login(self, subject='12345', email='student@example.test', client=None):
        client = client or self.client
        nonce, csrf = self.bootstrap(client)
        claims = {'sub': subject, 'email': email, 'email_verified': True,
                  'given_name': 'Sam', 'family_name': 'Student', 'nonce': nonce}
        with patch('accounts.google.id_token.verify_oauth2_token', return_value=claims) as verifier:
            response = client.post('/api/auth/google/', {'credential': 'mock'}, format='json', **csrf)
        verifier.assert_called_once()
        self.assertEqual(verifier.call_args.kwargs['audience'], settings.GOOGLE_CLIENT_ID)
        return response, csrf

    def test_google_registration_profile_and_returning_subject(self):
        response, _ = self.login()
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.json()['user']['name'], 'Sam Student')
        self.assertNotIn('refresh', response.json())
        cookie = response.cookies[settings.AUTH_REFRESH_COOKIE]
        self.assertTrue(cookie['httponly'])
        self.assertEqual(cookie['samesite'], 'Lax')
        self.assertEqual(cookie['path'], '/api/auth/')
        self.assertFalse(get_user_model().objects.get().has_usable_password())
        self.assertEqual(GoogleIdentity.objects.get().subject, '12345')
        auth = {'HTTP_AUTHORIZATION': 'Bearer ' + response.json()['access']}
        self.assertEqual(self.client.get('/api/auth/me/', **auth).json()['email'], 'student@example.test')
        same_user, _ = self.login(email='new-address@example.test')
        self.assertEqual(same_user.json()['user']['id'], response.json()['user']['id'])
        self.assertEqual(get_user_model().objects.count(), 1)

    def test_duplicate_email_never_auto_links(self):
        owner = get_user_model().objects.create_user(username='original', email='Student@example.test')
        response, _ = self.login()
        self.assertEqual(response.status_code, 409)
        self.assertFalse(GoogleIdentity.objects.filter(user=owner).exists())
        owner.delete()
        self.assertEqual(self.login()[0].status_code, 200)
        self.assertEqual(self.login(subject='56789')[0].status_code, 409)
        self.assertEqual(GoogleIdentity.objects.count(), 1)

    def test_invalid_expired_and_wrong_audience_google_credentials(self):
        for message in ('Malformed token', 'Token expired', 'Wrong audience'):
            with self.subTest(error=message):
                _, csrf = self.bootstrap()
                with patch('accounts.google.id_token.verify_oauth2_token', side_effect=ValueError(message)):
                    response = self.client.post('/api/auth/google/', {'credential': 'mock'}, format='json', **csrf)
                self.assertEqual(response.status_code, 401, response.data)
                self.assertNotIn(message, response.json()['detail'])
        self.assertEqual(get_user_model().objects.count(), 0)

    def test_unverified_email_or_wrong_nonce_rejected(self):
        nonce, csrf = self.bootstrap()
        for verified, returned_nonce in ((False, nonce), ('true', nonce), (True, 'wrong')):
            with self.subTest(verified=verified, nonce=returned_nonce):
                claims = {'sub': '12345', 'email': 'test@example.test',
                          'email_verified': verified, 'nonce': returned_nonce}
                with patch('accounts.google.id_token.verify_oauth2_token', return_value=claims):
                    response = self.client.post('/api/auth/google/', {'credential': 'mock'}, format='json', **csrf)
                self.assertEqual(response.status_code, 401)
        self.assertFalse(GoogleIdentity.objects.exists())

    def test_nonce_cannot_create_two_sessions(self):
        nonce, csrf = self.bootstrap()
        cookie = self.client.cookies[settings.AUTH_NONCE_COOKIE].value
        for subject, expected in (('1', 200), ('2', 401)):
            self.client.cookies[settings.AUTH_NONCE_COOKIE] = cookie
            with patch('accounts.google.id_token.verify_oauth2_token', return_value={
                'sub': subject, 'email': f'{subject}@example.test', 'email_verified': True, 'nonce': nonce,
            }):
                response = self.client.post('/api/auth/google/', {'credential': 'mock'}, format='json', **csrf)
            self.assertEqual(response.status_code, expected, response.data)
        self.assertEqual(GoogleIdentity.objects.count(), 1)

    def test_rotation_expiration_and_logout(self):
        response, csrf = self.login()
        access = AccessToken(response.json()['access'])
        cookie_name = settings.AUTH_REFRESH_COOKIE
        initial = self.client.cookies[cookie_name].value
        refresh = self.client.post('/api/auth/token/refresh/', **csrf)
        self.assertEqual(refresh.status_code, 200, refresh.data)
        rotated = self.client.cookies[cookie_name].value
        self.assertNotEqual(initial, rotated)
        self.assertEqual(RefreshToken(initial)['exp'], RefreshToken(rotated)['exp'])
        self.client.cookies[cookie_name] = initial
        self.assertEqual(self.client.post('/api/auth/token/refresh/', **csrf).status_code, 401)
        self.client.cookies[cookie_name] = 'invalid'
        self.assertEqual(self.client.post('/api/auth/token/refresh/', **csrf).status_code, 401)
        token = refresh.json()['access']
        auth = {'HTTP_AUTHORIZATION': 'Bearer ' + token}
        self.assertEqual(self.client.post('/api/auth/token/verify/', {'token': token}, format='json').json(),
                         {'valid': True})
        access.set_exp(from_time=timezone.now() - timedelta(minutes=2), lifetime=timedelta(seconds=1))
        self.assertEqual(self.client.get('/api/auth/me/', HTTP_AUTHORIZATION='Bearer ' + str(access)).status_code, 401)
        self.client.cookies[cookie_name] = rotated
        self.assertEqual(self.client.post('/api/auth/logout/', **csrf).status_code, 204)
        self.client.cookies[cookie_name] = rotated
        self.assertEqual(self.client.post('/api/auth/token/refresh/', **csrf).status_code, 401)
        self.assertEqual(self.client.get('/api/auth/me/', **auth).status_code, 401)
        self.assertEqual(self.client.post('/api/auth/token/verify/', {'token': token}, format='json').status_code, 401)

    def test_validation_methods_and_csrf(self):
        _, csrf = self.bootstrap()
        self.assertEqual(self.client.post('/api/auth/google/', {'credential': 'mock'}, format='json').status_code, 403)
        self.assertEqual(self.client.post('/api/auth/logout/').status_code, 403)
        self.assertEqual(self.client.post('/api/auth/token/refresh/').status_code, 403)
        self.assertEqual(self.client.post('/api/auth/google/', {}, format='json', **csrf).status_code, 400)
        self.assertEqual(self.client.post('/api/auth/token/verify/', {}, format='json').status_code, 400)
        self.assertEqual(self.client.get('/api/auth/google/').status_code, 405)
        self.assertEqual(self.client.get('/api/auth/me/').status_code, 401)
        self.assertEqual(self.client.get('/api/records/mine/').status_code, 401)

    def test_database_health_staff_only_and_generic_connection_error(self):
        self.assertEqual(self.client.get('/api/health/').json(), {'status': 'ok'})
        self.assertEqual(self.client.get('/api/health/database/').status_code, 401)
        response, _ = self.login()
        auth = {'HTTP_AUTHORIZATION': 'Bearer ' + response.json()['access']}
        self.assertEqual(self.client.get('/api/health/database/', **auth).status_code, 403)
        user = get_user_model().objects.get()
        user.is_staff = True
        user.save(update_fields=['is_staff'])
        self.assertEqual(self.client.get('/api/health/database/', **auth).json(),
                         {'status': 'ok', 'database': 'available'})
        self.client.force_authenticate(user=user)
        with patch('accounts.views.connection.cursor', side_effect=OperationalError('private host')):
            failed = self.client.get('/api/health/database/')
        self.assertEqual(failed.status_code, 503)
        self.assertEqual(failed.json(), {'detail': 'Database temporarily unavailable.'})

    def test_student_access_is_explicit_and_scoped(self):
        first = get_user_model().objects.create_user(username='first', email='same-as-school@example.test')
        second = get_user_model().objects.create_user(username='second')
        department = Department.objects.create(dept_id=1, dept_name='Science')
        student = Student.objects.create(student_id=10, name='First Student', department=department, email=first.email)
        other = Student.objects.create(student_id=20, name='Second Student', department=department)
        if connection.vendor == 'mysql':
            with connection.cursor() as cursor:
                cursor.execute("INSERT INTO COURSE (course_id, course_Name, COURSE_CODE, INSTRUCTOR_NAME) "
                               "VALUES (1, 'Biology', 'BIO', 'Teacher')")
                cursor.execute("INSERT INTO faculty (faculty_id, dept_id, faculty_name) VALUES (1, 1, 'Teacher')")
                cursor.execute("INSERT INTO subjects (subject_id, subject_name, student_name, student_id, "
                               "faculty_id, course_id) VALUES (1, 'Biology', 'First Student', 10, 1, 1)")
                cursor.execute("INSERT INTO enrollment (enrollment_id, student_name, course_id, student_id) "
                               "VALUES (1, 'First Student', 1, 10), (2, 'Second Student', 1, 20)")
        else:
            course = Course.objects.create(course_id=1, name='Biology')
            Subject.objects.create(subject_id=1, subject_name='Biology')
            Enrollment.objects.create(enrollment_id=1, course=course, student=student)
            Enrollment.objects.create(enrollment_id=2, course=course, student=other)
        Attendance.objects.create(attendance_id=1, student=student, subject_id=1,
                                  attendance_date=date(2026, 1, 1), status='Present')
        Attendance.objects.create(attendance_id=2, student=other, subject_id=1,
                                  attendance_date=date(2026, 1, 1), status='Absent')
        self.client.force_authenticate(user=first)
        self.assertIsNone(self.client.get('/api/records/mine/').json()['student'])
        StudentAccess.objects.create(user=first, student=student)
        StudentAccess.objects.create(user=second, student=other)
        response = self.client.get('/api/records/mine/?student_id=20').json()
        self.assertEqual(response['student']['id'], 10)
        self.assertEqual([row['id'] for row in response['enrollment']], [1])
        self.assertEqual([row['id'] for row in response['attendance']], [1])
        self.assertEqual(self.client.patch('/api/records/mine/', {}, format='json').status_code, 405)
        self.client.force_authenticate(user=second)
        self.assertEqual(self.client.get('/api/records/mine/?student_id=10').json()['student']['id'], 20)
        with self.assertRaises(IntegrityError), transaction.atomic():
            StudentAccess.objects.create(user=second, student=student)
        third = get_user_model().objects.create_user(username='third')
        with self.assertRaises(IntegrityError), transaction.atomic():
            StudentAccess.objects.create(user=third, student_id=999)
            # SQLite checks this FK at commit by default.
            connection.check_constraints(table_names=['accounts_studentaccess'])
