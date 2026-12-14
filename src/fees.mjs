const assertFee = (value, name) => {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a nonnegative safe integer`);
  }
  return value;
};

export const sumFees = (left, right) => {
  const total = assertFee(left, 'left') + assertFee(right, 'right');
  if (!Number.isSafeInteger(total)) {
    throw new RangeError('fee total must be a safe integer');
  }
  return total;
};
