from unittest import skipUnless

from django.contrib.auth import get_user_model
from django.db import connection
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
            row = max(response.data['records'][module], key=lambda item: int(item['id']))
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
        create('enrollment', student_id=student, course_id=course, semester=3, student_name='CRUD fixture')
        create('fees', student_id=student, student_name='CRUD fixture', amount=32,
               payment_method='cash', fees_paid='false')
        examination = create('examinations', exam_name='CRUD fixture exam', student_id=student,
                             subject_id=subject, total_marks=100, passing_marks=40)
        create('results', student_id=student, exam_id=examination, student_Fname='CRUD',
               student_Lname='Fixture', Subject_name='CRUD fixture subject', marks_obtained=81)
        create('library', student_id=student, book_title='CRUD fixture book',
               issue_date='2026-01-01', due_date='2026-01-10')
        create('attendance', student_id=student, subject_id=subject, attendance_date='2026-01-01')

        for module, identifier, data in created:
            response = self.client.patch(f'/api/records/{module}/{identifier}', data, format='json')
            self.assertEqual(response.status_code, 200, (module, response.data))
        response = self.client.patch(f'/api/records/students/{student}', {'name': 'Updated fixture'}, format='json')
        self.assertEqual(response.status_code, 200)
        snapshot = self.client.get('/api/records').data['records']
        for module, identifier, data in created:
            row = next(item for item in snapshot[module] if item['id'] == identifier)
            expected = {**data, 'name': 'Updated fixture'} if module == 'students' else data
            for key, value in expected.items():
                self.assertEqual(row[key], value, (module, key))
        self.assertEqual(self.client.delete(f'/api/records/students/{student}').status_code, 409)

        user.is_staff = False
        self.client.force_authenticate(user=user)
        self.assertEqual(self.client.get('/api/records').status_code, 403)
        self.assertEqual(self.client.delete(f'/api/records/students/{student}').status_code, 403)
        user.is_staff = True
        self.client.force_authenticate(user=user)
        for module, identifier, _ in reversed(created):
            response = self.client.delete(f'/api/records/{module}/{identifier}')
            self.assertEqual(response.status_code, 200, (module, response.data))
