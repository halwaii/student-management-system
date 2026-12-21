from django.contrib.auth import get_user_model
from rest_framework import serializers


class GoogleCredentialSerializer(serializers.Serializer):
    credential = serializers.CharField(max_length=8192, trim_whitespace=False)


class AccessTokenSerializer(serializers.Serializer):
    token = serializers.CharField(max_length=8192, trim_whitespace=False)


class ProfileSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source='get_full_name')

    class Meta:
        model = get_user_model()
        fields = ['id', 'name', 'email', 'is_staff', 'is_superuser']
        read_only_fields = fields
