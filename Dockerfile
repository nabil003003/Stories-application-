FROM node:22-bookworm-slim AS web
WORKDIR /studio
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages packages
COPY apps/desktop apps/desktop
RUN npm install --global pnpm@10.11.0 \
    && pnpm install --frozen-lockfile \
    && pnpm build:hosted

FROM python:3.11-slim-bookworm
ENV PYTHONUNBUFFERED=1 \
    STORYFORGE_HOSTED=1 \
    STORYFORGE_DATA_DIR=/data \
    STORYFORGE_EXPORTS_DIR=/data/exports \
    STORYFORGE_WEB_DIST=/studio/apps/desktop/dist-hosted \
    IMAGEIO_FFMPEG_EXE=/usr/bin/ffmpeg
WORKDIR /studio/apps/backend
RUN apt-get update \
    && apt-get install -y --no-install-recommends build-essential ca-certificates ffmpeg fonts-dejavu-core fonts-noto-core espeak-ng libsndfile1 \
    && rm -rf /var/lib/apt/lists/* \
    && pip install --no-cache-dir uv
COPY apps/backend/pyproject.toml apps/backend/uv.lock apps/backend/README.md ./
RUN uv sync --frozen --no-dev
COPY scripts /studio/scripts
RUN python -m venv .venv-kokoro \
    && .venv-kokoro/bin/pip install --no-cache-dir -r /studio/scripts/requirements-kokoro.txt \
    && .venv-kokoro/bin/python /studio/scripts/setup_distinct_voices.py
RUN python -m venv .venv-voices \
    && .venv-voices/bin/pip install --no-cache-dir torch==2.6.0 torchaudio==2.6.0 --index-url https://download.pytorch.org/whl/cpu \
    && .venv-voices/bin/pip install --no-cache-dir chatterbox-tts==0.1.7 -r /studio/scripts/requirements-chatterbox-repair.txt \
    && .venv-voices/bin/python /studio/scripts/setup_local_voices.py
COPY apps/backend/app app
COPY packages/shared-types/voice-catalog.json /studio/packages/shared-types/voice-catalog.json
COPY LICENSES.md /studio/LICENSES.md
COPY --from=web /studio/apps/desktop/dist-hosted /studio/apps/desktop/dist-hosted
EXPOSE 8080
CMD ["/bin/sh", "-c", "exec .venv/bin/uvicorn app.hosted:app_factory --factory --host 0.0.0.0 --port ${PORT:-8080} --no-access-log"]
