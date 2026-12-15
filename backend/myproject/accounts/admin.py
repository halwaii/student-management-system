from django.contrib import admin

from .models import StudentAccess


@admin.register(StudentAccess)
class StudentAccessAdmin(admin.ModelAdmin):
    list_display = ['user', 'student']
    raw_id_fields = ['user', 'student']
