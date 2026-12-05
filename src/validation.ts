export function isValidMobile(mobile: string): boolean {
  return /^09\d{9}$/.test(mobile);
}
