package calculate

import (
	"math"
	"testing"
)

func TestEvaluate(t *testing.T) {
	for _, tc := range []struct {
		name     string
		op       string
		operands []float64
		want     float64
	}{
		{"decimal addition", "add", []float64{0.5, 1.25}, 1.75},
		{"negative difference", "subtract", []float64{3, 7}, -4},
		{"signed product", "multiply", []float64{-2, -4}, 8},
		{"fraction", "divide", []float64{1, 8}, 0.125},
		{"negative exponent", "power", []float64{2, -2}, 0.25},
		{"integer exponent of negative base", "power", []float64{-3, 3}, -27},
		{"square root", "sqrt", []float64{81}, 9},
		{"percentage fraction", "percent", []float64{12.5}, 0.125},
		{"zero root", "sqrt", []float64{0}, 0},
		{"zero product", "multiply", []float64{-1, 0}, 0},
	} {
		t.Run(tc.name, func(t *testing.T) {
			got, err := Evaluate(tc.op, tc.operands)
			if err != nil || got != tc.want || (got == 0 && math.Signbit(got)) {
				t.Errorf("Evaluate(%q, %v) = %v, %v; want %v", tc.op, tc.operands, got, err, tc.want)
			}
		})
	}
}

func TestEvaluateErrors(t *testing.T) {
	for _, tc := range []struct {
		name     string
		op       string
		operands []float64
	}{
		{"unknown operation", "factorial", []float64{4}},
		{"missing operands", "add", nil},
		{"extra operands", "sqrt", []float64{9, 4}},
		{"divide by zero", "divide", []float64{2, 0}},
		{"divide by signed zero", "divide", []float64{2, math.Copysign(0, -1)}},
		{"negative root", "sqrt", []float64{-1}},
		{"complex power", "power", []float64{-4, 0.5}},
		{"overflow", "multiply", []float64{math.MaxFloat64, 2}},
		{"infinite operand", "add", []float64{math.Inf(1), 1}},
		{"NaN operand", "percent", []float64{math.NaN()}},
	} {
		t.Run(tc.name, func(t *testing.T) {
			if _, err := Evaluate(tc.op, tc.operands); err == nil {
				t.Errorf("Evaluate(%q, %v) unexpectedly succeeded", tc.op, tc.operands)
			}
		})
	}
}
