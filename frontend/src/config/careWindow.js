export const SHOW_ADMIN_CARE_CARD =
  process.env.REACT_APP_SHOW_ADMIN_CARE_CARD === "true" ||
  process.env.SHOW_ADMIN_CARE_CARD === "true";

// 24 Dec 2026, 9:00 PM IST (+05:30)
export const CARE_WINDOW_EXPIRY_ISO = "2026-12-24T21:00:00+05:30";

export const CARE_WINDOW_RENEWED =
  process.env.REACT_APP_CARE_WINDOW_RENEWED === "true";

export const CARE_CARD_DISMISSED_KEY = "adminCareCardDismissed";
