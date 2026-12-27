#!/bin/sh
# AI service stays private inside the container on port 5000
gunicorn --chdir /app/ai-service --workers 1 --threads 4 --timeout 120 --bind 127.0.0.1:5000 app:app &
exec java -Xmx220m -Xss512k -XX:+UseSerialGC -jar app.jar --server.port="${PORT:-8080}"
