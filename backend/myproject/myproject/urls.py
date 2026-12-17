"""
URL configuration for myproject project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/5.2/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path

from accounts import views
from accounts.campus import CampusRecordsView, CampusRecordWriteView

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/csrf/', views.BrowserSetupView.as_view(), name='auth-csrf'),
    path('api/auth/google/', views.GoogleLoginView.as_view(), name='auth-google'),
    path('api/auth/token/refresh/', views.RefreshView.as_view(), name='auth-refresh'),
    path('api/auth/logout/', views.LogoutView.as_view(), name='auth-logout'),
    path('api/auth/me/', views.ProfileView.as_view(), name='auth-profile'),
    path('api/auth/token/verify/', views.VerifyView.as_view(), name='auth-verify'),
    path('api/health/', views.HealthView.as_view(), name='health'),
    path('api/health/database/', views.DatabaseHealthView.as_view(), name='database-health'),
    path('api/records/mine/', views.MyRecordsView.as_view(), name='my-records'),
    path('api/records', CampusRecordsView.as_view(), name='campus-records'),
    path('api/records/<slug:module>', CampusRecordWriteView.as_view(), name='campus-create'),
    path('api/records/<slug:module>/<int:identifier>', CampusRecordWriteView.as_view(), name='campus-record'),
]
