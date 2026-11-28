from .app import create_app

# Expose a Flask app instance for Flask CLI and WSGI servers
app = create_app()
