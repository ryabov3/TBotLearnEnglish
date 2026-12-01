#!/bin/bash
set -e

echo "⏳ Ожидание готовности MySQL..."
python - << 'PY'
import os, socket, time

host = os.getenv("DB_HOST", "db")
port = int(os.getenv("DB_PORT", "3306"))

for attempt in range(1, 31):
    try:
        with socket.create_connection((host, port), timeout=2):
            print(f"✅ MySQL доступен ({host}:{port})")
            break
    except OSError:
        print(f"⏳ Попытка {attempt}/30: MySQL ещё запускается...")
        time.sleep(2)
else:
    raise SystemExit("❌ Не удалось дождаться MySQL")
PY

echo "⏳ Применение миграций базы данных (alembic upgrade head)..."
for attempt in $(seq 1 10); do
    if alembic upgrade head; then
        echo "✅ Миграции успешно применены!"
        break
    fi
    if [ "$attempt" -eq 10 ]; then
        echo "❌ Не удалось применить миграции после 10 попыток"
        exit 1
    fi
    echo "⏳ Повторная попытка миграции ($attempt/10) через 3 сек..."
    sleep 3
done

echo "🚀 Запуск бота..."
exec "$@"
