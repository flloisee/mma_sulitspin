export function peso(amount: number): string {
  return `₱${Math.round(amount).toLocaleString('en-US')}`;
}

export function signedPeso(amount: number): string {
  return `${amount < 0 ? '−' : '+'}${peso(Math.abs(amount))}`;
}

export function multiplierText(multiplier: number): string {
  return `${Number.isInteger(multiplier) ? multiplier : multiplier.toFixed(2)}x`;
}

export function maskMobile(mobile: string): string {
  return mobile.length === 11 ? `${mobile.slice(0, 4)} ${mobile.slice(4, 7)} ${mobile.slice(7)}` : mobile;
}
