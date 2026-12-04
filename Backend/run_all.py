"""
Launch all ShopSphere FastAPI microservices and API Gateway concurrently.

Usage (inside activated Backend/.venv):
    python run_all.py
"""

import signal
import subprocess
import sys
import time

SERVICES = [
    ("auth_service", "microservices.auth_service.main:app", "8001"),
    ("catalog_service", "microservices.catalog_service.main:app", "8002"),
    ("order_service", "microservices.order_service.main:app", "8003"),
    ("payment_service", "microservices.payment_service.main:app", "8004"),
    ("notification_service", "microservices.notification_service.main:app", "8005"),
    ("api_gateway", "microservices.gateway.main:app", "8000"),
]


def main() -> None:
    processes: list[tuple[str, subprocess.Popen]] = []

    print("Starting ShopSphere Microservices...")
    for name, app_path, port in SERVICES:
        cmd = [
            sys.executable,
            "-m",
            "uvicorn",
            app_path,
            "--host",
            "127.0.0.1",
            "--port",
            port,
        ]
        proc = subprocess.Popen(cmd)
        processes.append((name, proc))
        print(f"  -> {name:<16} listening on http://127.0.0.1:{port} (PID {proc.pid})")

    print("\nAPI Gateway Swagger Docs: http://127.0.0.1:8000/docs")
    print("Press Ctrl+C to stop all services.\n")

    def shutdown(_signum, _frame):
        print("\nShutting down all ShopSphere microservices...")
        for _, proc in processes:
            proc.terminate()
        for _, proc in processes:
            proc.wait(timeout=5)
        sys.exit(0)

    signal.signal(signal.SIGINT, shutdown)
    signal.signal(signal.SIGTERM, shutdown)

    try:
        while True:
            for name, proc in processes:
                if proc.poll() is not None:
                    print(f"[WARN] {name} exited with code {proc.returncode}")
                    shutdown(None, None)
            time.sleep(1)
    except KeyboardInterrupt:
        shutdown(None, None)


if __name__ == "__main__":
    main()
