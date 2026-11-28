from backend.app.core.responses import error

def register_error_handlers(app):
    @app.errorhandler(400)
    def bad_request(e):
        return error(str(e.description) if hasattr(e, "description") else "Bad request", "BAD_REQUEST", 400)

    @app.errorhandler(401)
    def unauthorized(e):
        return error("Unauthorized access", "UNAUTHORIZED", 401)

    @app.errorhandler(403)
    def forbidden(e):
        return error("Forbidden: You do not have permission to access this resource", "FORBIDDEN", 403)

    @app.errorhandler(404)
    def not_found(e):
        return error("Resource not found", "NOT_FOUND", 404)

    @app.errorhandler(405)
    def method_not_allowed(e):
        return error("HTTP method not allowed", "METHOD_NOT_ALLOWED", 405)

    @app.errorhandler(500)
    def internal_server_error(e):
        return error("Internal server error", "INTERNAL_SERVER_ERROR", 500)

    @app.errorhandler(ValueError)
    def handle_value_error(e):
        return error(str(e), "VALIDATION_ERROR", 400)

