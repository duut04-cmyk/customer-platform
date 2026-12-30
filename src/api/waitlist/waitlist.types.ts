export type WaitlistRegistrationRequest = {
  name: string;
  email: string;
  source: "WAITLIST_PAGE";
};

export type WaitlistRegistrationStatus = "REGISTERED" | "ALREADY_REGISTERED";

export type WaitlistConfirmationEmailStatus =
  "ACCEPTED" | "FAILED" | "RECONCILIATION_REQUIRED" | "NOT_SENT";

export type WaitlistRegistrationResponse = {
  success: true;
  data: {
    status: WaitlistRegistrationStatus;
    confirmationEmail: WaitlistConfirmationEmailStatus;
  };
  message: string;
};
