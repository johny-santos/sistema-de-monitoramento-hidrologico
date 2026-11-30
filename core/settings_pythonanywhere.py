"""
Configurações para publicar o projeto no PythonAnywhere.

Este arquivo importa tudo de core/settings.py e sobrescreve apenas o necessário
para publicação, sem alterar o settings.py usado no desenvolvimento.

Uso (no arquivo WSGI do PythonAnywhere e nos comandos do console):
    DJANGO_SETTINGS_MODULE=core.settings_pythonanywhere
"""

import os

from .settings import *  # noqa: F401,F403

DEBUG = False

# Aceita o domínio do PythonAnywhere. Para outro domínio, defina ALLOWED_HOSTS
# (separado por vírgulas) como variável de ambiente.
ALLOWED_HOSTS = [h.strip() for h in os.environ.get('ALLOWED_HOSTS', '').split(',') if h.strip()] \
    or ['.pythonanywhere.com']

# Chave secreta: use uma variável de ambiente em vez da chave do repositório.
SECRET_KEY = os.environ.get('SECRET_KEY', SECRET_KEY)  # noqa: F405

# Pasta onde o `collectstatic` reúne os arquivos estáticos (Bootstrap, Chart.js,
# admin, Swagger). No PythonAnywhere, mapeie /static/ para esta pasta.
STATIC_ROOT = BASE_DIR / 'staticfiles'  # noqa: F405

# O PythonAnywhere serve o site por HTTPS.
CSRF_TRUSTED_ORIGINS = ['https://*.pythonanywhere.com']
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
