from datetime import date
from unittest import skipUnless

from django.contrib.auth import get_user_model
from django.db import connection
from django.test import TransactionTestCase
from rest_framework.test import APITestCase


@skipUnless(connection.vendor == 'mysql', 'Requires the campus schema on MySQL')
class CampusCRUDTests(APITestCase):
    def test_all_modules_persist_and_staff_controls_access(self):
        user = get_user_model()(username='campus-crud-staff', is_staff=True)
        self.client.force_authenticate(user=user)
        created = []

        def create(module, **data):
            response = self.client.post(f'/api/records/{module}', data, format='json')
            self.assertEqual(response.status_code, 201, (module, response.data))
            row = response.data
            created.append((module, row['id'], data))
            return row['id']

        department = create('departments', dept_name='CRUD fixture department')
        student = create('students', name='CRUD fixture student', dept_id=department)
        faculty = create('faculty', faculty_name='CRUD fixture faculty', dept_id=department)
        course = create('courses', course_Name='CRUD', COURSE_CODE='CRUD_TEST', INSTRUCTOR_NAME='Fixture')
        subject = create('subjects', subject_name='CRUD fixture subject', student_name='CRUD fixture student', student_id=student,
                         faculty_id=faculty, course_id=course)
        create('classrooms', CLASS_NAME='CRUD room', student_id=student,
               BUILDING_NAME='Fixture', COURSE_NAME='CRUD')
        create('enrollment', student_id=student, course_id=course, semester=3, applying_date=date.today().isoformat(), student_name='CRUD fixture')
        create('fees', student_id=student, student_name='CRUD fixture', amount=32,
               payment_method='cash', fees_paid='false')
        examination = create('examinations', exam_name='CRUD fixture exam', student_id=student,
                             subject_id=subject, total_marks=100, passing_marks=40)
        create('results', student_id=student, exam_id=examination, student_Fname='CRUD',
               student_Lname='Fixture', Subject_name='CRUD fixture subject', marks_obtained=81)
        create('library', student_id=student, book_title='CRUD fixture book',
               issue_date='2026-01-01', due_date='2026-01-10')
        create('attendance', student_id=student, subject_id=subject, attendance_date=date.today().isoformat(), status='Present')

        def version(path):
            return {'HTTP_IF_MATCH': '"' + self.client.get(path).data['version'] + '"'}

        for module, identifier, data in created:
            path = f'/api/records/{module}/{identifier}'
            response = self.client.patch(path, data, format='json', **version(path))
            self.assertEqual(response.status_code, 200, (module, response.data))
            for key, value in data.items():
                self.assertEqual(self.client.get(path).data[key], value)
            self.assertEqual(self.client.get(f'/api/records/{module}').data['count'], 1)

        path = f'/api/records/students/{student}'
        stale = version(path)
        self.assertEqual(self.client.patch(path, {'name': 'Updated fixture'}, format='json').status_code, 428)
        self.assertEqual(self.client.patch(path, {'name': 'Updated fixture'}, format='json', **stale).status_code, 200)
        self.assertEqual(self.client.patch(path, {'name': 'Old'}, format='json', **stale).status_code, 412)
        self.assertEqual(self.client.delete(path, **stale).status_code, 412)
        self.assertEqual(self.client.delete(path, **version(path)).status_code, 409)
        self.assertEqual(self.client.get(path).data['name'], 'Updated fixture')
        found = self.client.get('/api/records/students', {'q': 'fixture department', 'dept_id': department})
        self.assertEqual(found.data['results'][0]['labels']['dept_id'], 'CRUD fixture department')
        self.assertEqual(self.client.get('/api/records/students?q=missing').data['count'], 0)
        dashboard = self.client.get('/api/dashboard/').data
        self.assertEqual(dashboard['pendingFees'], 32)
        self.assertEqual(dashboard['paidFees'], 0)
        self.assertEqual(dashboard['latestStudents'][0]['id'], student)
        self.assertEqual(dashboard['months'][-1]['Students'], 1)
        self.assertEqual(dashboard['weeks'][-1]['Present'], 1)
        self.assertEqual(dashboard['present'], 1)
        self.assertTrue(all(count == 1 for count in dashboard['counts'].values()))
        invalid = self.client.post('/api/records/courses', {'course_Name': 'Far too long'}, format='json')
        self.assertEqual(invalid.status_code, 400)
        self.assertIn('course_Name', invalid.data)
        self.assertIn('student_id', self.client.post('/api/records/enrollment', {}, format='json').data)

        user.is_staff = False
        self.client.force_authenticate(user=user)
        self.assertEqual(self.client.get('/api/dashboard/').status_code, 403)
        self.assertEqual(self.client.get('/api/records/students').status_code, 403)
        self.assertEqual(self.client.delete(path).status_code, 403)
        self.client.force_authenticate(user=None)
        self.assertEqual(self.client.get('/api/records/students').status_code, 401)
        user.is_staff = user.is_superuser = True
        self.client.force_authenticate(user=user)
        another = create('departments', dept_name='Another')
        page = self.client.get('/api/records/departments?page=2&page_size=1').data
        self.assertEqual(page['results'][0]['id'], department)
        for module, identifier, _ in reversed(created):
            path = f'/api/records/{module}/{identifier}'
            self.assertEqual(self.client.delete(path, **version(path)).status_code, 204)
        next_id = create('departments', dept_name='New')
        self.assertGreater(int(next_id), int(another))


@skipUnless(connection.vendor == 'mysql', 'Requires row locking on MySQL')
class SimultaneousWriteTests(TransactionTestCase):
    def test_only_one_writer_commits_the_same_revision(self):
        from concurrent.futures import ThreadPoolExecutor
        from threading import Barrier
        from django.db import connections
        from rest_framework.test import APIClient

        def client():
            api = APIClient()
            api.force_authenticate(get_user_model()(username='editor', is_staff=True))
            return api

        api = client()
        record = api.post('/api/records/departments', {'dept_name': 'Concurrent'}, format='json').data
        path = '/api/records/departments/' + record['id']
        rendezvous = Barrier(2)

        def change(name):
            try:
                other = client()
                rendezvous.wait(timeout=10)
                response = other.patch(path, {'dept_name': name}, format='json',
                                       HTTP_IF_MATCH='"' + record['version'] + '"')
                return response.status_code
            finally:
                connections.close_all()

        try:
            with ThreadPoolExecutor(max_workers=2) as pool:
                self.assertEqual(sorted(pool.map(change, ['First', 'Second'])), [200, 412])
        finally:
            current = api.get(path).data
            api.delete(path, HTTP_IF_MATCH='"' + current['version'] + '"')
