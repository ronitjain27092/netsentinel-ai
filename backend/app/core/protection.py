
import asyncio
import os
import time

from collections import deque

from starlette.responses import JSONResponse


class PublicDemoProtection:

    def __init__(self, app):

        self.app = app

        self.enabled = (
            os.getenv(
                "NETSENTINEL_PUBLIC_DEMO",
                "false",
            ).lower() == "true"
        )

        self.max_body_bytes = 1024 * 1024

        self.max_requests_per_minute = 300

        self.max_simulations_per_minute = 20

        self.requests = deque()

        self.simulations = deque()

        self.simulation_lock = asyncio.Lock()

    async def reject(self, scope, receive, send, status, detail):

        response = JSONResponse(
            status_code=status,
            content={"detail": detail},
            headers=(
                {"Retry-After": "60"}
                if status == 429
                else {}
            ),
        )

        await response(scope, receive, send)

    @staticmethod
    def allow_request(bucket, limit):

        now = time.monotonic()

        while bucket and now - bucket[0] >= 60:
            bucket.popleft()

        if len(bucket) >= limit:
            return False

        bucket.append(now)

        return True

    async def __call__(self, scope, receive, send):

        if scope["type"] != "http" or not self.enabled:

            await self.app(scope, receive, send)

            return

        path = scope["path"].rstrip("/")
        method = scope["method"]

        if method == "OPTIONS" or path == "/api/health":

            await self.app(scope, receive, send)

            return

        if not self.allow_request(
            self.requests,
            self.max_requests_per_minute,
        ):

            await self.reject(
                scope, receive, send, 429,
                "Public demo request limit reached. Try again shortly.",
            )

            return

        if method not in {"GET", "HEAD"}:

            if method != "POST" or path != "/api/simulate":

                await self.reject(
                    scope, receive, send, 403,
                    "Custom predictions are disabled in the public demo. "
                    "Run NetSentinel AI locally to analyze your own data.",
                )

                return

            headers = dict(scope["headers"])

            content_length = headers.get(b"content-length")

            if content_length is not None:

                try:
                    length = int(content_length)
                except ValueError:
                    length = -1

                if length < 0 or length > self.max_body_bytes:

                    await self.reject(
                        scope, receive, send, 413,
                        "Request body exceeds the permitted size.",
                    )

                    return

            if not self.allow_request(
                self.simulations,
                self.max_simulations_per_minute,
            ):

                await self.reject(
                    scope, receive, send, 429,
                    "Simulation limit reached. Try again shortly.",
                )

                return

            body = bytearray()

            while True:

                message = await receive()

                if message["type"] == "http.disconnect":
                    return

                body.extend(message.get("body", b""))

                if len(body) > self.max_body_bytes:

                    await self.reject(
                        scope, receive, send, 413,
                        "Request body exceeds the permitted size.",
                    )

                    return

                if not message.get("more_body", False):
                    break

            async def replay_body():

                nonlocal body

                message = {
                    "type": "http.request",
                    "body": bytes(body),
                    "more_body": False,
                }

                body = bytearray()

                return message

            if self.simulation_lock.locked():

                await self.reject(
                    scope, receive, send, 429,
                    "Another simulation is running. Try again shortly.",
                )

                return

            async with self.simulation_lock:

                await self.app(scope, replay_body, send)

            return

        await self.app(scope, receive, send)
