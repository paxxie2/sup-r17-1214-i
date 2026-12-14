export const subtotal = (lines) => lines.reduce((sum, line) => sum + line.units * line.cents, 0);
