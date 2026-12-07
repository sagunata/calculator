// Package api exposes the calculator over HTTP.
package api

import (
	"encoding/json"
	"errors"
	"io"
	"io/fs"
	"mime"
	"net/http"

	"calculator/internal/calculate"
)

// Handler constructs the API and optionally serves a built frontend at /.
func Handler(frontend fs.FS) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("/api/calculate", calculation)
	mux.HandleFunc("/api/health", health)
	mux.HandleFunc("/api/", unknownEndpoint)
	mux.HandleFunc("/api", unknownEndpoint)
	if frontend != nil {
		mux.Handle("/", http.FileServer(http.FS(frontend)))
	}
	return mux
}

func health(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		w.Header().Set("Allow", http.MethodGet)
		writeError(w, http.StatusMethodNotAllowed, "use GET for the health check")
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func unknownEndpoint(w http.ResponseWriter, _ *http.Request) {
	writeError(w, http.StatusNotFound, "unknown API endpoint")
}

type calculationRequest struct {
	Operation string     `json:"operation"`
	Operands  []*float64 `json:"operands"` // Pointers distinguish JSON null from zero.
}

func calculation(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		w.Header().Set("Allow", http.MethodPost)
		writeError(w, http.StatusMethodNotAllowed, "use POST to calculate")
		return
	}
	mediaType, _, err := mime.ParseMediaType(r.Header.Get("Content-Type"))
	if err != nil || mediaType != "application/json" {
		writeError(w, http.StatusUnsupportedMediaType, "send the request as application/json")
		return
	}

	r.Body = http.MaxBytesReader(w, r.Body, 4096)
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()
	var input *calculationRequest
	if err := decoder.Decode(&input); err != nil {
		writeDecodeError(w, err)
		return
	}
	if err := decoder.Decode(&json.RawMessage{}); err != io.EOF {
		writeDecodeError(w, err)
		return
	}
	if input == nil || input.Operation == "" || input.Operands == nil {
		writeError(w, http.StatusBadRequest, "provide an operation and an array of operands")
		return
	}
	operands := make([]float64, len(input.Operands))
	for i, value := range input.Operands {
		if value == nil {
			writeError(w, http.StatusBadRequest, "each operand must be a number")
			return
		}
		operands[i] = *value
	}

	result, err := calculate.Evaluate(input.Operation, operands)
	if err != nil {
		writeError(w, http.StatusUnprocessableEntity, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]float64{"result": result})
}

func writeDecodeError(w http.ResponseWriter, err error) {
	var tooLarge *http.MaxBytesError
	if errors.As(err, &tooLarge) {
		writeError(w, http.StatusRequestEntityTooLarge, "request exceeds the 4 KiB size limit")
		return
	}
	writeError(w, http.StatusBadRequest, "expected one JSON object with an operation and numeric operands")
}

func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}

func writeJSON(w http.ResponseWriter, status int, data any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(data)
}
