# 1) Angular build
FROM node:24-slim AS web
WORKDIR /web
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# 2) Spring Boot build (Angular files are served by Spring Boot)
FROM maven:3.9-eclipse-temurin-21 AS api
WORKDIR /src
COPY backend/pom.xml ./
COPY backend/src ./src
COPY --from=web /web/dist/frontend/browser/ ./src/main/resources/static/
RUN mkdir -p /root/.m2 && echo '<settings><mirrors><mirror><id>google</id><mirrorOf>central</mirrorOf><url>https://maven-central.storage-download.googleapis.com/maven2/</url></mirror></mirrors></settings>' > /root/.m2/settings.xml
RUN mvn -q -DskipTests package

# 3) Runtime: Java + Python AI service + Tesseract OCR
FROM eclipse-temurin:21-jre-noble
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 python3-flask gunicorn tesseract-ocr tesseract-ocr-eng tesseract-ocr-hin \
    fontconfig && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY ai-service ./ai-service
COPY --from=api /src/target/*.jar app.jar
COPY start.sh ./
ENV TESSERACT_PATH=/usr/bin/tesseract \
    OMP_THREAD_LIMIT=1 \
    SPRING_H2_CONSOLE_ENABLED=false \
    SPRING_JPA_SHOW_SQL=false \
    MAIL_IMAP_USERNAME="" \
    MAIL_IMAP_PASSWORD=""
CMD ["sh", "start.sh"]
