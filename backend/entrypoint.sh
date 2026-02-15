#!/usr/bin/env sh
set -e

python manage.py migrate --noinput

# Collect static for WhiteNoise.
# In production you generally want this to be deterministic and fail fast.
if [ "${DJANGO_COLLECTSTATIC:-1}" = "1" ]; then
  python manage.py collectstatic --noinput
fi

exec gunicorn refundsvc.wsgi:application \
  --bind 0.0.0.0:8000 \
  --workers ${GUNICORN_WORKERS:-2} \
  --timeout ${GUNICORN_TIMEOUT:-30}
