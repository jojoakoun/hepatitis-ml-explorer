"""Serve the research application with a restricted public API."""

import json
from pathlib import Path

from fastapi import Request
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from backend.main import app

ROOT = Path(__file__).resolve().parents[1]

DEMO_FIELDS = {
    "/api/studio/explain-score": {"scenario"},
    "/api/studio/train": {"strength"},
    "/api/lab/pipeline": {"scenario"},
    "/api/lab/engineer": {"scenario"},
    "/api/lab/gradient": {"learning_rate"},
}

MAX_BODY_BYTES = 4096


class PublicDemoBoundary:
    """Accept only bounded demonstration requests in production."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope["method"] != "POST":
            await self.app(scope, receive, send)
            return

        fields = DEMO_FIELDS.get(scope["path"])

        if fields is None:
            response = JSONResponse(
                {"detail": "Endpoint unavailable in public mode."},
                status_code=404,
            )
            await response(scope, receive, send)
            return

        body = bytearray()

        async for chunk in Request(scope, receive).stream():
            if len(body) + len(chunk) > MAX_BODY_BYTES:
                response = JSONResponse(
                    {"detail": "Request too large."},
                    status_code=413,
                )
                await response(scope, receive, send)
                return

            body.extend(chunk)

        try:
            payload = json.loads(body)

            if not isinstance(payload, dict) or set(payload) != fields:
                raise ValueError("Unexpected request fields.")

        except (ValueError, UnicodeError):
            response = JSONResponse(
                {"detail": "Invalid demonstration request."},
                status_code=400,
            )
            await response(scope, receive, send)
            return

        delivered = False

        async def replay():
            nonlocal delivered

            if delivered:
                return await receive()

            delivered = True

            return {
                "type": "http.request",
                "body": bytes(body),
                "more_body": False,
            }

        await self.app(scope, replay, send)


# Preserve the local API contract while disabling arbitrary public inputs.
app.router.routes[:] = [
    route
    for route in app.router.routes
    if getattr(route, "path", None) != "/api/predict"
]

app.openapi_schema = None
app.add_middleware(PublicDemoBoundary)

# Only the compiled frontend is publicly served.
app.mount(
    "/",
    StaticFiles(directory=ROOT / "frontend/dist", html=True),
    name="frontend",
)
