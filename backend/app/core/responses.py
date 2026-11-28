from flask import jsonify

def ok(data=None, message="Success", status_code=200):
    payload = {
        "success": True,
        "message": message,
        "data": data
    }
    return jsonify(payload), status_code

def error(message="An error occurred", code="BAD_REQUEST", status_code=400, details=None):
    payload = {
        "success": False,
        "error": message,
        "code": code
    }
    if details is not None:
        payload["details"] = details
    return jsonify(payload), status_code

