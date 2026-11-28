from datetime import datetime
from backend.app.core.db import get_db
from backend.app.core.validators import to_object_id, serialize_docs

def log_action(user_id, action, collection, doc_id, old_value=None, new_value=None):
    try:
        db = get_db()
        log_entry = {
            "user_id": to_object_id(user_id) if user_id else None,
            "action": action,
            "collection": collection,
            "doc_id": str(doc_id) if doc_id else None,
            "old_value": old_value,
            "new_value": new_value,
            "timestamp": datetime.utcnow()
        }
        db.audit_logs.insert_one(log_entry)
        from backend.app.core.db import save_mock_db
        save_mock_db()
        return True
    except Exception as e:
        print(f"Audit log error: {e}")
        return False

def get_audit_logs(limit=100, user_id=None, action=None):
    db = get_db()
    query = {}
    if user_id:
        try:
            query["user_id"] = to_object_id(user_id)
        except ValueError:
            pass
    if action:
        query["action"] = action

    logs = list(db.audit_logs.find(query).sort("timestamp", -1).limit(limit))
    
    # Enrich with user details if possible
    user_ids = [l["user_id"] for l in logs if l.get("user_id")]
    users = {str(u["_id"]): u.get("username", "Unknown") for u in db.users.find({"_id": {"$in": user_ids}})}
    for l in logs:
        uid_str = str(l.get("user_id"))
        l["username"] = users.get(uid_str, "System")
        
    return serialize_docs(logs)
