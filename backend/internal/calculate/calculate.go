// Package calculate evaluates real-number operations used by the calculator API.
package calculate

import (
	"errors"
	"fmt"
	"math"
)

// Evaluate computes one operation using IEEE 754 double-precision arithmetic.
func Evaluate(operation string, operands []float64) (float64, error) {
	switch operation {
	case "sqrt", "percent":
		if len(operands) != 1 {
			return 0, fmt.Errorf("%s requires one operand", operation)
		}
	case "add", "subtract", "multiply", "divide", "power":
		if len(operands) != 2 {
			return 0, fmt.Errorf("%s requires two operands", operation)
		}
	default:
		return 0, errors.New("unknown operation")
	}

	for _, value := range operands {
		if math.IsNaN(value) || math.IsInf(value, 0) {
			return 0, errors.New("operands must be finite numbers")
		}
	}

	first := operands[0]
	var result float64
	switch operation {
	case "add":
		result = first + operands[1]
	case "subtract":
		result = first - operands[1]
	case "multiply":
		result = first * operands[1]
	case "divide":
		if operands[1] == 0 {
			return 0, errors.New("cannot divide by zero")
		}
		result = first / operands[1]
	case "power":
		result = math.Pow(first, operands[1])
	case "sqrt":
		if first < 0 {
			return 0, errors.New("square root requires a non-negative number")
		}
		result = math.Sqrt(first)
	case "percent":
		result = first / 100
	}

	if math.IsNaN(result) {
		return 0, errors.New("the result is outside the real numbers")
	}
	if math.IsInf(result, 0) {
		return 0, errors.New("the result is outside the supported number range")
	}
	if result == 0 {
		return 0, nil // Normalize negative zero for JSON clients.
	}
	return result, nil
}
