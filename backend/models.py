from datetime import datetime, timezone
from typing import Optional
from database import get_db_connection


def utc_now_iso() -> str:
    """Return current UTC timestamp in ISO-8601 format."""
    return datetime.now(timezone.utc).isoformat()


def create_conversation_record(conv_id: str, title: str = "New Chat") -> dict:
    now = utc_now_iso()
    clean_title = title.strip() or "New Chat"
    with get_db_connection() as conn:
        conn.execute(
            "INSERT INTO conversations (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)",
            (conv_id, clean_title, now, now),
        )
        conn.commit()
    return {
        "id": conv_id,
        "title": clean_title,
        "created_at": now,
        "updated_at": now,
        "messages": [],
    }


def list_conversation_records() -> list[dict]:
    with get_db_connection() as conn:
        rows = conn.execute(
            """
            SELECT c.id, c.title, c.created_at, c.updated_at,
                   COUNT(m.id) AS message_count
            FROM conversations c
            LEFT JOIN messages m ON m.conversation_id = c.id
            GROUP BY c.id
            ORDER BY c.updated_at DESC
            """
        ).fetchall()
        return [dict(row) for row in rows]


def get_conversation_record(conv_id: str) -> Optional[dict]:
    with get_db_connection() as conn:
        conv_row = conn.execute(
            "SELECT id, title, created_at, updated_at FROM conversations WHERE id = ?",
            (conv_id,),
        ).fetchone()
        if not conv_row:
            return None

        msg_rows = conn.execute(
            "SELECT id, conversation_id, role, content, created_at FROM messages WHERE conversation_id = ? ORDER BY created_at ASC, rowid ASC",
            (conv_id,),
        ).fetchall()

        result = dict(conv_row)
        result["messages"] = [dict(m) for m in msg_rows]
        return result


def update_conversation_title(conv_id: str, title: str) -> Optional[dict]:
    now = utc_now_iso()
    clean_title = title.strip()
    with get_db_connection() as conn:
        cursor = conn.execute(
            "UPDATE conversations SET title = ?, updated_at = ? WHERE id = ?",
            (clean_title, now, conv_id),
        )
        conn.commit()
        if cursor.rowcount == 0:
            return None
    return get_conversation_record(conv_id)


def touch_conversation(conv_id: str) -> None:
    now = utc_now_iso()
    with get_db_connection() as conn:
        conn.execute(
            "UPDATE conversations SET updated_at = ? WHERE id = ?",
            (now, conv_id),
        )
        conn.commit()


def delete_conversation_record(conv_id: str) -> bool:
    with get_db_connection() as conn:
        cursor = conn.execute(
            "DELETE FROM conversations WHERE id = ?",
            (conv_id,),
        )
        conn.commit()
        return cursor.rowcount > 0


def add_message_record(msg_id: str, conv_id: str, role: str, content: str) -> dict:
    now = utc_now_iso()
    with get_db_connection() as conn:
        conn.execute(
            "INSERT INTO messages (id, conversation_id, role, content, created_at) VALUES (?, ?, ?, ?, ?)",
            (msg_id, conv_id, role, content, now),
        )
        conn.execute(
            "UPDATE conversations SET updated_at = ? WHERE id = ?",
            (now, conv_id),
        )
        conn.commit()
    return {
        "id": msg_id,
        "conversation_id": conv_id,
        "role": role,
        "content": content,
        "created_at": now,
    }


def get_conversation_messages(conv_id: str, limit: int = 20) -> list[dict]:
    with get_db_connection() as conn:
        rows = conn.execute(
            """
            SELECT id, conversation_id, role, content, created_at
            FROM messages
            WHERE conversation_id = ?
            ORDER BY created_at DESC, rowid DESC
            LIMIT ?
            """,
            (conv_id, limit),
        ).fetchall()
        ordered = [dict(r) for r in rows]
        ordered.reverse()
        return ordered
