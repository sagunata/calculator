package api

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"testing/fstest"
)

func TestCalculate(t *testing.T) {
	const valid = `{"operation":"divide","operands":[7,2]}`
	handler := Handler(nil)
	for _, tc := range []struct {
		name   string
		body   string
		status int
	}{
		{"result", valid, 200},
		{"missing body", "", 400},
		{"malformed JSON", "{", 400},
		{"unknown field", `{"operation":"add","operands":[1,2],"extra":3}`, 400},
		{"string operand", `{"operation":"add","operands":["1",2]}`, 400},
		{"null operand", `{"operation":"add","operands":[null,2]}`, 400},
		{"null body", "null", 400},
		{"missing operands", `{"operation":"add"}`, 400},
		{"multiple objects", valid + valid, 400},
		{"out-of-range literal", `{"operation":"sqrt","operands":[1e900]}`, 400},
		{"size limit", strings.Repeat(" ", 4097) + valid, 413},
		{"wrong arity", `{"operation":"sqrt","operands":[]}`, 422},
		{"unknown operation", `{"operation":"modulo","operands":[2,3]}`, 422},
		{"division by zero", `{"operation":"divide","operands":[1,0]}`, 422},
	} {
		t.Run(tc.name, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodPost, "/api/calculate", strings.NewReader(tc.body))
			req.Header.Set("Content-Type", "application/json; charset=utf-8")
			res := httptest.NewRecorder()
			handler.ServeHTTP(res, req)
			if res.Code != tc.status || res.Header().Get("Content-Type") != "application/json" {
				t.Fatalf("response %d %q: %s", res.Code, res.Header().Get("Content-Type"), res.Body)
			}
			var reply struct {
				Result *float64 `json:"result"`
				Error  string   `json:"error"`
			}
			if err := json.Unmarshal(res.Body.Bytes(), &reply); err != nil {
				t.Fatal(err)
			}
			if tc.status == 200 {
				if reply.Result == nil || *reply.Result != 3.5 || reply.Error != "" {
					t.Errorf("unexpected result: %s", res.Body)
				}
			} else if reply.Error == "" || reply.Result != nil {
				t.Errorf("unexpected error response: %s", res.Body)
			}
		})
	}
}

func TestRouting(t *testing.T) {
	handler := Handler(fstest.MapFS{"index.html": &fstest.MapFile{Data: []byte("calculator UI")}})
	for _, tc := range []struct {
		method, path string
		status       int
		contains     string
		allow        string
	}{
		{"GET", "/api/health", 200, `"status":"ok"`, ""},
		{"POST", "/api/health", 405, `"error"`, "GET"},
		{"GET", "/api/calculate", 405, `"error"`, "POST"},
		{"POST", "/api/calculate", 415, `"error"`, ""},
		{"GET", "/api/missing", 404, `"error"`, ""},
		{"GET", "/", 200, "calculator UI", ""},
	} {
		t.Run(tc.method+" "+tc.path, func(t *testing.T) {
			res := httptest.NewRecorder()
			handler.ServeHTTP(res, httptest.NewRequest(tc.method, tc.path, nil))
			if res.Code != tc.status || !strings.Contains(res.Body.String(), tc.contains) || res.Header().Get("Allow") != tc.allow {
				t.Errorf("unexpected response %d with headers %v and body %q", res.Code, res.Header(), res.Body)
			}
		})
	}
}
