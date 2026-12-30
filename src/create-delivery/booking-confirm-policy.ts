/**
 * Fresh booking clicks may auto-start payment/confirmation. Restored or resumed
 * sessions (URL reload / shared link) must wait for an explicit user action.
 */
export function shouldAutoConfirmBooking(input: {
  restoredFromUrl: boolean;
}): boolean {
  return !input.restoredFromUrl;
}
