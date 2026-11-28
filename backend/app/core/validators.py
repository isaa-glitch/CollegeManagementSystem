from bson import ObjectId
from datetime import datetime, date

def to_object_id(val):
    if val is None:
        return None
    if isinstance(val, ObjectId):
        return val
    try:
        return ObjectId(str(val).strip())
    except Exception:
        raise ValueError(f"Invalid ID format: {val}")

def serialize_doc(doc):
    if doc is None:
        return None
    if isinstance(doc, list):
        return [serialize_doc(item) for item in doc]
    if not isinstance(doc, dict):
        if isinstance(doc, ObjectId):
            return str(doc)
        if isinstance(doc, (datetime, date)):
            return doc.isoformat()
        return doc

    serialized = {}
    for k, v in doc.items():
        if k == "_id":
            serialized["id"] = str(v)
            serialized["_id"] = str(v)
        elif isinstance(v, ObjectId):
            serialized[k] = str(v)
        elif isinstance(v, (datetime, date)):
            serialized[k] = v.isoformat()
        elif isinstance(v, dict):
            serialized[k] = serialize_doc(v)
        elif isinstance(v, list):
            serialized[k] = [serialize_doc(item) for item in v]
        else:
            serialized[k] = v
    return serialized

def serialize_docs(docs):
    return [serialize_doc(d) for d in docs]

def validate_required(data, required_fields):
    if not isinstance(data, dict):
        return False, "Request body must be a JSON object"
    missing = [f for f in required_fields if f not in data or data[f] is None or (isinstance(data[f], str) and data[f].strip() == "")]
    if missing:
        return False, f"Missing required fields: {', '.join(missing)}"
    return True, None

