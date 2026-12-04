import base64
import hashlib
import hmac
import os

os.environ.setdefault("MONGO_URL", "mongodb://localhost:27017")
os.environ.setdefault("DB_NAME", "aura_test")
os.environ.setdefault("JWT_SECRET", "test-only-secret")

from server import payment_amount_matches, verify_cashfree_webhook_signature


def test_cashfree_webhook_signature_accepts_the_unmodified_payload():
    secret = "cashfree-test-secret"
    timestamp = "1700000000000"
    raw_body = b'{"type":"PAYMENT_SUCCESS_WEBHOOK"}'
    signature = base64.b64encode(
        hmac.new(secret.encode(), timestamp.encode() + raw_body, hashlib.sha256).digest(),
    ).decode()

    assert verify_cashfree_webhook_signature(raw_body, timestamp, signature, secret)


def test_cashfree_webhook_signature_rejects_a_modified_payload():
    secret = "cashfree-test-secret"
    timestamp = "1700000000000"
    raw_body = b'{"type":"PAYMENT_SUCCESS_WEBHOOK"}'
    signature = base64.b64encode(
        hmac.new(secret.encode(), timestamp.encode() + raw_body, hashlib.sha256).digest(),
    ).decode()

    assert not verify_cashfree_webhook_signature(
        raw_body + b" ",
        timestamp,
        signature,
        secret,
    )


def test_payment_amount_must_match_to_the_paisa():
    assert payment_amount_matches("899.00", 899)
    assert not payment_amount_matches("899.01", 899)
    assert not payment_amount_matches("invalid", 899)
