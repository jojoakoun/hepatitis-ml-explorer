"""Supervise the local backend and frontend development servers."""

import json
import os
import signal
import socket
import subprocess
import sys
import time
from pathlib import Path
from urllib.request import ProxyHandler, build_opener


ROOT = Path(__file__).resolve().parents[1]

BACKEND_PORT = 8000
FRONTEND_PORT = 5173

BACKEND_URL = f"http://127.0.0.1:{BACKEND_PORT}"
FRONTEND_URL = f"http://127.0.0.1:{FRONTEND_PORT}"

PROCESSES = []
OPENER = build_opener(ProxyHandler({}))


def check_ports():
    """Ensure both development ports are available."""
    for port in (BACKEND_PORT, FRONTEND_PORT):
        with socket.socket() as server:
            try:
                server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
                server.bind(("127.0.0.1", port))
            except OSError:
                raise RuntimeError(
                    f"PORT_IN_USE: {port}. "
                    "Stop the existing server first."
                ) from None

    print("PORT_AVAILABILITY: PASS", flush=True)


def start_process(name, command, directory):
    """Start a managed process in its own process group."""
    process = subprocess.Popen(
        command,
        cwd=directory,
        start_new_session=True,
    )

    PROCESSES.append((name, process))

    print(
        f"{name}_STARTED: PID={process.pid}",
        flush=True,
    )


def check_processes():
    """Detect an unexpected server exit."""
    for name, process in PROCESSES:
        code = process.poll()

        if code is not None:
            raise RuntimeError(
                f"{name}_EXITED: {code}"
            )


def wait_for_service(name, url, expect_health=False):
    """Wait for a service to return a successful response."""
    deadline = time.monotonic() + 60

    while time.monotonic() < deadline:
        check_processes()

        try:
            with OPENER.open(url, timeout=2) as response:
                ready = response.status == 200

                if ready and expect_health:
                    data = json.load(response)
                    ready = (
                        data.get("status") == "healthy"
                        and data.get("model_loaded") is True
                    )

                if ready:
                    print(f"{name}: PASS", flush=True)
                    return

        except (OSError, ValueError):
            pass

        time.sleep(0.5)

    raise RuntimeError(f"{name}: STARTUP_TIMEOUT")


def stop_processes():
    """Stop all managed process groups."""
    print("\nStopping development servers...", flush=True)

    for name, process in reversed(PROCESSES):
        try:
            os.killpg(process.pid, signal.SIGTERM)
        except ProcessLookupError:
            pass

    for name, process in reversed(PROCESSES):
        try:
            process.wait(timeout=10)
        except subprocess.TimeoutExpired:
            try:
                os.killpg(process.pid, signal.SIGKILL)
            except ProcessLookupError:
                pass

            process.wait()

        print(f"{name}_STOPPED", flush=True)

    print("DEVELOPMENT_SHUTDOWN: COMPLETE", flush=True)


def handle_termination(signum, frame):
    """Convert termination signals into controlled shutdown."""
    raise KeyboardInterrupt


def main():
    """Launch and monitor the complete development application."""
    signal.signal(signal.SIGTERM, handle_termination)

    try:
        check_ports()

        start_process(
            "BACKEND",
            [
                sys.executable,
                "-m",
                "uvicorn",
                "backend.main:app",
                "--host",
                "127.0.0.1",
                "--port",
                str(BACKEND_PORT),
                "--reload",
                "--reload-dir",
                "backend",
                "--reload-dir",
                "artifacts",
            ],
            ROOT,
        )

        start_process(
            "FRONTEND",
            [
                "npm",
                "run",
                "dev",
            ],
            ROOT / "frontend",
        )

        wait_for_service(
            "BACKEND_HEALTH",
            f"{BACKEND_URL}/api/health",
            expect_health=True,
        )

        wait_for_service(
            "FRONTEND_HEALTH",
            FRONTEND_URL,
        )

        wait_for_service(
            "API_PROXY_HEALTH",
            f"{FRONTEND_URL}/api/health",
            expect_health=True,
        )

        print("\n" + "=" * 48, flush=True)
        print("DEVELOPMENT_ENVIRONMENT: READY", flush=True)
        print(f"APPLICATION: {FRONTEND_URL}", flush=True)
        print(f"SWAGGER: {BACKEND_URL}/docs", flush=True)
        print("BACKEND_AUTO_RELOAD: ENABLED", flush=True)
        print("FRONTEND_HOT_RELOAD: ENABLED", flush=True)
        print("Press Ctrl+C to stop both servers.", flush=True)
        print("=" * 48 + "\n", flush=True)

        result = subprocess.run(
            ["open", FRONTEND_URL],
            check=False,
        )

        if result.returncode != 0:
            print(
                "Open the application URL manually.",
                flush=True,
            )

        while True:
            check_processes()
            time.sleep(0.5)

    except KeyboardInterrupt:
        print("\nShutdown requested.", flush=True)
        return 0

    except Exception as error:
        print(f"DEVELOPMENT_ERROR: {error}", flush=True)
        return 1

    finally:
        stop_processes()


if __name__ == "__main__":
    sys.exit(main())
