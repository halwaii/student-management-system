import uuid

from django.conf import settings
from django.db import models


class GoogleIdentity(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    subject = models.CharField(max_length=255, unique=True)
    email = models.EmailField(unique=True)


class LoginSession(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    login_nonce = models.CharField(max_length=64, unique=True)
    refresh_jti = models.CharField(max_length=32)
    expires_at = models.DateTimeField(db_index=True)
    revoked = models.BooleanField(default=False)


class Department(models.Model):
    dept_id = models.IntegerField(primary_key=True)
    dept_name = models.CharField(max_length=100)

    class Meta:
        managed = False
        db_table = 'DEPARTMENT'

    def __str__(self):
        return self.dept_name


class Student(models.Model):
    student_id = models.IntegerField(primary_key=True)
    name = models.CharField(max_length=50)
    email = models.EmailField(max_length=100, unique=True, null=True)
    department = models.ForeignKey(Department, db_column='dept_id', on_delete=models.DO_NOTHING)

    class Meta:
        managed = False
        db_table = 'student'

    def __str__(self):
        return f'{self.name} ({self.pk})'


class Course(models.Model):
    course_id = models.IntegerField(primary_key=True)
    name = models.CharField(db_column='course_Name', max_length=10)

    class Meta:
        managed = False
        db_table = 'COURSE'


class Enrollment(models.Model):
    enrollment_id = models.IntegerField(primary_key=True)
    student = models.ForeignKey(Student, on_delete=models.DO_NOTHING)
    course = models.ForeignKey(Course, on_delete=models.DO_NOTHING)
    applying_date = models.DateField(null=True)
    semester = models.IntegerField(null=True)

    class Meta:
        managed = False
        db_table = 'enrollment'
        unique_together = [('student', 'course')]


class Subject(models.Model):
    subject_id = models.IntegerField(primary_key=True)
    subject_name = models.CharField(max_length=50, unique=True, null=True)

    class Meta:
        managed = False
        db_table = 'subjects'


class Attendance(models.Model):
    attendance_id = models.IntegerField(primary_key=True)
    student = models.ForeignKey(Student, on_delete=models.DO_NOTHING)
    subject = models.ForeignKey(Subject, on_delete=models.DO_NOTHING)
    attendance_date = models.DateField()
    status = models.CharField(max_length=20, null=True)

    class Meta:
        managed = False
        db_table = 'Attendance'


class StudentAccess(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    student = models.OneToOneField(Student, on_delete=models.PROTECT)
