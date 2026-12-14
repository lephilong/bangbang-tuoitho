"""Ephemeral room access checks. Public room records contain only a lock flag."""
import hashlib
import hmac
import secrets


def validate_password(value):
    if (not isinstance(value, str) or len(value) > 16
            or any(c.isspace() or ord(c) < 33 or ord(c) == 127 for c in value)
            or len(value.encode('utf-8')) > 64):
        raise ValueError('Mật khẩu phòng cần 1–16 ký tự, không có khoảng trắng.')
    return value


def password_record(value):
    validate_password(value)
    if not value:
        return None
    salt = secrets.token_bytes(16)
    return salt, hashlib.pbkdf2_hmac('sha256', value.encode('utf-8'), salt, 120000)


def password_matches(record, value):
    validate_password(value)
    if record is None:
        return True
    salt, expected = record
    actual = hashlib.pbkdf2_hmac('sha256', value.encode('utf-8'), salt, 120000)
    return hmac.compare_digest(expected, actual)
