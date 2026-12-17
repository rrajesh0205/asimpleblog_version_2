python manage.py collectstatic --noinput
python manage.py migrate
gunicorn --workers 2 your_project_name.wsgi