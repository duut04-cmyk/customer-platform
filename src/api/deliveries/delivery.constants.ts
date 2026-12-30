export const DELIVERY_ENDPOINTS = {
  list: "/deliveries",
  create: "/deliveries",
  byId: (id: string) => `/deliveries/${encodeURIComponent(id)}`,
  history: (id: string) => `/deliveries/${encodeURIComponent(id)}/history`,
  orchestrate: (id: string) => `/deliveries/${encodeURIComponent(id)}/orchestrate`,
  orchestration: (id: string) =>
    `/deliveries/${encodeURIComponent(id)}/orchestration`,
  confirm: (id: string) => `/deliveries/${encodeURIComponent(id)}/confirm`,
  booking: (id: string) => `/deliveries/${encodeURIComponent(id)}/booking`,
  driver: (id: string) => `/deliveries/${encodeURIComponent(id)}/driver`,
  tracking: (id: string) => `/deliveries/${encodeURIComponent(id)}/tracking`,
  trackingHistory: (id: string) =>
    `/deliveries/${encodeURIComponent(id)}/tracking/history`,
  pickupOtp: (id: string) => `/deliveries/${encodeURIComponent(id)}/pickup-otp`,
  verifyPickupOtp: (id: string) =>
    `/deliveries/${encodeURIComponent(id)}/pickup/verify-otp`,
  deliveryOtp: (id: string) =>
    `/deliveries/${encodeURIComponent(id)}/delivery-otp`,
  verifyDeliveryOtp: (id: string) =>
    `/deliveries/${encodeURIComponent(id)}/delivery/verify-otp`,
  rating: (id: string) => `/deliveries/${encodeURIComponent(id)}/rating`,
  feedback: (id: string) => `/deliveries/${encodeURIComponent(id)}/feedback`,
  experience: (id: string) => `/deliveries/${encodeURIComponent(id)}/experience`,
  cancel: (id: string) => `/deliveries/${encodeURIComponent(id)}/cancel`,
  cancellation: (id: string) =>
    `/deliveries/${encodeURIComponent(id)}/cancellation`,
  devAdvance: (id: string) => `/deliveries/${encodeURIComponent(id)}/dev/advance`,
} as const;

export const IDEMPOTENCY_HEADER = "Idempotency-Key";
