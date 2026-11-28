from datetime import datetime
from backend.app.core.db import get_db
from backend.app.core.validators import to_object_id, serialize_docs

def create_notice(title, body, posted_by_user_id, audience="all", section_id=None):
    """
    audience: "all" | "teachers" | "students" | "section"
    """
    db = get_db()
    if not title or not body:
        raise ValueError("Title and body are required")

    sec_oid = to_object_id(section_id) if section_id else None
    now = datetime.utcnow()
    doc = {
        "title": title.strip(),
        "body": body.strip(),
        "posted_by": to_object_id(posted_by_user_id),
        "audience": audience.lower(),
        "section_id": sec_oid,
        "created_at": now
    }
    res = db.notices.insert_one(doc)
    return str(res.inserted_id)

def get_notices_for_user(user_id, role, section_id=None):
    db = get_db()
    clauses = [{"audience": "all"}]

    if role == "teacher":
        clauses.append({"audience": "teachers"})
    elif role == "student":
        clauses.append({"audience": "students"})
        if section_id:
            clauses.append({"audience": "section", "section_id": to_object_id(section_id)})
    elif role == "admin":
        # Admin can view all
        return list_all_notices()

    notices = list(db.notices.find({"$or": clauses}).sort("created_at", -1))
    return enrich_notices(notices)

def list_all_notices():
    db = get_db()
    notices = list(db.notices.find().sort("created_at", -1))
    return enrich_notices(notices)

def enrich_notices(notices):
    db = get_db()
    user_ids = [n["posted_by"] for n in notices if n.get("posted_by")]
    users = {str(u["_id"]): u for u in db.users.find({"_id": {"$in": user_ids}})}
    sections = {str(s["_id"]): s["name"] for s in db.sections.find()}

    for n in notices:
        uid = str(n.get("posted_by"))
        u = users.get(uid, {})
        n["author_name"] = u.get("username", "Admin")
        n["author_role"] = u.get("role", "admin")
        if n.get("section_id"):
            n["section_name"] = sections.get(str(n["section_id"]), "N/A")

    return serialize_docs(notices)

