import asyncio
import base64
import hashlib
import hmac
import os

import pytest
from fastapi import HTTPException

os.environ.setdefault("MONGO_URL", "mongodb://localhost:27017")
os.environ.setdefault("DB_NAME", "aura_test")
os.environ.setdefault("JWT_SECRET", "test-only-secret")

from server import app, payment_amount_matches, verify_cashfree_webhook_signature


class FakeUsersCollection:
    def __init__(self, user):
        self.user = user

    async def update_one(self, query, update):
        self.user.update(update["$set"])

    async def find_one(self, query):
        return self.user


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


def test_local_checkout_preview_origin_is_allowed_by_cors():
    async def send_preflight():
        scope = {
            "type": "http",
            "asgi": {"version": "3.0"},
            "http_version": "1.1",
            "method": "OPTIONS",
            "scheme": "http",
            "path": "/api/payments/cashfree/orders",
            "raw_path": b"/api/payments/cashfree/orders",
            "query_string": b"",
            "headers": [
                (b"host", b"localhost:8000"),
                (b"origin", b"http://localhost:3002"),
                (b"access-control-request-method", b"POST"),
                (b"access-control-request-headers", b"content-type"),
            ],
            "client": ("127.0.0.1", 1),
            "server": ("localhost", 8000),
        }
        messages = []

        async def receive():
            return {"type": "http.request", "body": b"", "more_body": False}

        async def send(message):
            messages.append(message)

        await app(scope, receive, send)
        return messages

    messages = asyncio.run(send_preflight())
    response = next(message for message in messages if message["type"] == "http.response.start")
    headers = dict(response["headers"])

    assert response["status"] == 200
    assert headers[b"access-control-allow-origin"] == b"http://localhost:3002"


def test_account_profile_saves_addresses_and_deduplicates_wishlist(monkeypatch):
    from types import SimpleNamespace

    import server
    from bson import ObjectId

    user = {
        "_id": ObjectId(),
        "name": "AURA Customer",
        "email": "customer@example.com",
        "role": "customer",
    }
    monkeypatch.setattr(server, "db", SimpleNamespace(users=FakeUsersCollection(user)))
    input = server.AccountProfileUpdate(
        name="AURA Customer",
        phone="98765 43210",
        saved_addresses=[
            {
                "id": "home",
                "label": "Home",
                "full_name": "AURA Customer",
                "phone": "9876543210",
                "line1": "12 Market Road",
                "city": "Mumbai",
                "state": "Maharashtra",
                "pincode": "400001",
            },
        ],
        wishlist_product_ids=[2, 2, 1],
    )

    result = asyncio.run(
        server.update_account_profile(
            input,
            user,
        ),
    )

    assert result["user"]["phone"] == "9876543210"
    assert result["saved_addresses"][0]["id"] == "home"
    assert result["wishlist_product_ids"] == [2, 1]


def test_account_profile_rejects_unknown_wishlist_products(monkeypatch):
    from types import SimpleNamespace

    import server
    from bson import ObjectId

    user = {
        "_id": ObjectId(),
        "name": "AURA Customer",
        "email": "customer@example.com",
        "role": "customer",
    }
    monkeypatch.setattr(server, "db", SimpleNamespace(users=FakeUsersCollection(user)))

    with pytest.raises(HTTPException) as error:
        asyncio.run(
            server.update_account_profile(
                server.AccountProfileUpdate(wishlist_product_ids=[99]),
                user,
            ),
        )

    assert error.value.status_code == 422
