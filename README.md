# Tally calculator

A responsive React and TypeScript calculator backed by a Go REST API. Use the keypad or keyboard for arithmetic, switch to Scientific for powers and square roots, and select a history entry to reuse its result.

## Quick start

**Windows Desktop copy.** Double-click **Start Calculator.cmd**, then open [the calculator](http://127.0.0.1:8080). The supplied Desktop folder contains the compiled Windows x64 server and frontend. Keep the terminal open while using the app. Press Ctrl+C to stop it.

**Docker.** From a checkout with Docker running in Linux container mode, build and serve both layers with these commands.

```sh
docker build -t tally-calculator .
docker run --rm -p 127.0.0.1:8080:8080 tally-calculator
```

Open [the calculator](http://127.0.0.1:8080). The image builds the frontend and Go binary in separate stages and runs the Go HTTP server as an unprivileged user. To use a different host port, change the first 8080 in the port mapping.

## Setup from source

Install Node.js 22.12 or later with npm (Node 24 LTS is the Docker build version) and Go 1.22 or later. The frontend dependencies are locked in `frontend/package-lock.json`. The Go service uses the standard library.

Starting in the project root, install the frontend dependencies once.

```sh
npm --prefix frontend ci
```

### Development with live frontend updates

Start the API in one terminal.

```sh
cd backend
go run ./cmd/server
```

From the project root in a second terminal, start Vite.

```sh
npm --prefix frontend run dev
```

Open the local URL Vite prints, usually [http://localhost:5173](http://localhost:5173). Vite forwards `/api` requests to the Go server on port 8080.

### Serve a production frontend and API together

From the project root, build the static frontend, then serve it with Go.

```sh
npm --prefix frontend run build
cd backend
go run ./cmd/server -static ../frontend/dist
```

Open [http://127.0.0.1:8080](http://127.0.0.1:8080). The server accepts `-addr` to change the listen address. For example, append `-addr 127.0.0.1:8090` if port 8080 is occupied. Run the server without `-static` for API-only development.

The Windows launcher builds any missing frontend or server output on first use from a fresh clone. After editing source, rerun the frontend build and run `go build -trimpath -o ../bin/calculator.exe ./cmd/server` from `backend/` to refresh the launcher’s binaries.

## REST API

`POST /api/calculate` accepts a single JSON object with an operation and an ordered array of numbers. Send `Content-Type: application/json`. Left and right operands appear in that order.

| Operation | Example operands | Result |
| --- | --- | ---: |
| `add` | `[7, 2]` | 9 |
| `subtract` | `[7, 2]` | 5 |
| `multiply` | `[7, 2]` | 14 |
| `divide` | `[7, 2]` | 3.5 |
| `power` | `[2, 10]` | 1024 |
| `sqrt` | `[81]` | 9 |
| `percent` | `[25]` | 0.25 |

**curl** (Bash or another POSIX shell)

```sh
curl -sS http://127.0.0.1:8080/api/health
# {"status":"ok"}

curl -sS http://127.0.0.1:8080/api/calculate \
  -H 'Content-Type: application/json' \
  -d '{"operation":"divide","operands":[7,2]}'
# {"result":3.5}

curl -i http://127.0.0.1:8080/api/calculate \
  -H 'Content-Type: application/json' \
  -d '{"operation":"divide","operands":[1,0]}'
# HTTP 422 with {"error":"cannot divide by zero"}
```

**PowerShell**

```powershell
$body = @{ operation = 'sqrt'; operands = @(81) } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8080/api/calculate -ContentType 'application/json' -Body $body
# result = 9
```

`GET /api/health` returns HTTP 200 when the service is running. Calculator errors use `{"error":"message"}`.

| HTTP status | Meaning |
| ---: | --- |
| 400 | Invalid JSON, missing fields, nonnumeric operands, or a number outside the input range |
| 404 | Unknown API path |
| 405 | Incorrect HTTP method |
| 413 | Request exceeds 4 KiB |
| 415 | Content type is missing or differs from `application/json` |
| 422 | Unsupported operation, wrong operand count, invalid arithmetic domain, or result overflow |

## Tests and coverage

The [coverage report](COVERAGE.md) records both layers, including the application entry points. Run the following from the project root after installing dependencies to regenerate the report and local HTML views.

```sh
npm --prefix frontend run coverage
cd backend
go test -coverprofile coverage.out ./...
go tool cover -html coverage.out -o coverage.html
go vet ./...
cd ..
node scripts/coverage-report.mjs
```

Open `frontend/coverage/index.html` or `backend/coverage.html` for line-level results. For a quick run without coverage, use `npm --prefix frontend test` from the root and `go test ./...` from `backend/`.

The frontend tests exercise input transitions, delayed responses, cancellation, API failures, and keypad and keyboard interactions. Go table tests exercise arithmetic, request decoding, error codes, routing, and static file delivery.

## Design decisions and assumptions

- **One arithmetic implementation.** The React input model sends each arithmetic operation to Go. `backend/internal/calculate` owns the math, while `backend/internal/api` handles HTTP and JSON. The arithmetic package can be tested independently of the HTTP handler.
- **Handheld calculator semantics.** Operations run left to right. For example, `2 + 3 × 4 =` yields `20`. The percent key divides the displayed operand by 100. Square root and percent can transform a right-hand operand before equals.
- **Number representation.** The API uses IEEE 754 double precision and accepts finite real numbers. Division by zero, negative square roots, and non-finite results produce errors. The UI accepts up to 15 typed digits, displays results to 15 significant digits, and retains the API value when chaining calculations.
- **Ordered input.** A small React hook queues keystrokes across API calls. All clear cancels an in-flight request. An error keeps the inputs available for correction or retry.
- **Session history.** The latest 50 completed calculations live in the current page’s memory. Reloading the page clears them. The backend is stateless.
- **Single origin.** In production Go serves the built React assets and API from one port. During development Vite provides the same relative API path through its proxy.
