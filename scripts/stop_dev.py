"""Stop verified development listeners belonging to this project."""

import os
import signal
import subprocess
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PORTS = (8000, 5173)


def run(*args):
    """Return command output."""
    return subprocess.run(
        args,
        capture_output=True,
        text=True,
        check=False,
    ).stdout.strip()


def listeners():
    """Find processes listening on development ports."""
    processes = set()

    for port in PORTS:
        output = run(
            "lsof", "-nP", "-t",
            f"-iTCP:{port}", "-sTCP:LISTEN"
        )

        processes.update(
            int(pid) for pid in output.splitlines()
            if pid.isdigit()
        )

    return sorted(processes)


def belongs_to_project(pid):
    """Verify process identity and working directory."""
    command = run(
        "ps", "-p", str(pid), "-o", "command="
    )

    cwd = run(
        "lsof", "-a", "-p", str(pid),
        "-d", "cwd", "-Fn"
    )

    directories = [
        Path(line[1:]).resolve()
        for line in cwd.splitlines()
        if line.startswith("n")
    ]

    owned = any(
        folder == ROOT or ROOT in folder.parents
        for folder in directories
    )

    recognized = any(
        name in command.lower()
        for name in ("vite", "uvicorn")
    )

    print(f"PID {pid}: {command}")

    return owned and recognized


def main():
    """Stop verified listeners and confirm port availability."""
    processes = listeners()

    if any(not belongs_to_project(pid) for pid in processes):
        raise SystemExit(
            "STOP_REFUSED: Unverified process. Inspect before stopping."
        )

    for pid in processes:
        try:
            os.kill(pid, signal.SIGTERM)
        except ProcessLookupError:
            pass

    deadline = time.monotonic() + 10

    while listeners() and time.monotonic() < deadline:
        time.sleep(0.25)

    if listeners():
        raise SystemExit("STOP_INCOMPLETE: Ports remain occupied.")

    print("PORT_AVAILABILITY: PASS")
    print("DEVELOPMENT_STOP: PASS")


if __name__ == "__main__":
    main()
