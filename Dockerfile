FROM node:24-alpine AS frontend
WORKDIR /src/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM golang:1.26-alpine AS backend
WORKDIR /src/backend
COPY backend/ ./
RUN CGO_ENABLED=0 go build -trimpath -o /out/calculator ./cmd/server

FROM scratch
COPY --from=backend /out/calculator /calculator
COPY --from=frontend /src/frontend/dist/ /public/
USER 65532:65532
EXPOSE 8080
ENTRYPOINT ["/calculator"]
CMD ["-addr", ":8080", "-static", "/public"]
