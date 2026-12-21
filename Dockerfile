FROM python:3.12-slim AS wheels
RUN apt-get update && apt-get install -y --no-install-recommends build-essential pkg-config default-libmysqlclient-dev && rm -rf /var/lib/apt/lists/*
COPY backend/requirements.txt /tmp/requirements.txt
RUN --mount=type=secret,id=build_ca,target=/etc/ssl/certs/ca-certificates.crt pip wheel --wheel-dir /wheels -r /tmp/requirements.txt

FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends libmariadb3 && rm -rf /var/lib/apt/lists/*
COPY --from=wheels /wheels /wheels
RUN pip install --no-index --no-cache-dir /wheels/*.whl && rm -rf /wheels && useradd --create-home campus
WORKDIR /app
COPY --chown=campus:campus schema.sql .
COPY --chown=campus:campus backend/myproject backend/myproject
WORKDIR /app/backend/myproject
RUN DJANGO_SECRET_KEY=collectstatic-only DJANGO_DEBUG=True DB_ENGINE=django.db.backends.sqlite3 python manage.py collectstatic --noinput
USER campus
CMD ["sh","-c","exec gunicorn myproject.wsgi:application --bind 0.0.0.0:${PORT:-8000} --access-logfile -"]
