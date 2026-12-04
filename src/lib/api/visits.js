import { API_BASE_URL, ApiError } from "./client";

/**
 * Submit a Firebase-verified visit request to the Spring API.
 *
 * POST {API}/api/visits/request
 * Authorization: Bearer <Firebase ID token>
 * Body: { name, email, phone, propertyId }
 *
 * This path is intentionally independent of /api/proxy and app JWT cookies.
 * Do not send otp, isVerified, refresh tokens, or Firebase secrets.
 */
export async function submitVisitRequest(payload, firebaseIdToken) {
  const idToken = String(firebaseIdToken || "").trim();
  assertFirebaseIdToken(idToken);

  const name = String(payload?.name || "").trim();
  const email = String(payload?.email || "").trim().toLowerCase();
  const phone = String(payload?.phone || "").trim();
  const propertyId = String(payload?.propertyId || "").trim();

  if (!name || !email || !phone || !propertyId) {
    throw new ApiError("Please complete all visit request details.", {
      status: 400,
    });
  }

  const claims = peekJwtPayload(idToken);
  if (claims) {
    const tokenPhone = normalizePhoneClaim(claims.phone_number);
    const bodyPhone = normalizePhoneClaim(phone);
    if (tokenPhone && bodyPhone && tokenPhone !== bodyPhone) {
      throw new ApiError(
        "Verified phone number does not match the visit request. Please request a new OTP.",
        { status: 400 }
      );
    }

    const provider =
      claims.firebase?.sign_in_provider || claims.sign_in_provider || "";
    if (provider && provider !== "phone") {
      throw new ApiError(
        "Phone verification is required to book a visit. Please verify with OTP again.",
        { status: 401 }
      );
    }

    if (typeof claims.exp === "number") {
      const nowSec = Math.floor(Date.now() / 1000);
      // Small skew allowance; a freshly forced-refresh token should never hit this.
      if (claims.exp + 30 < nowSec) {
        throw new ApiError(
          "Phone verification expired. Please request a new OTP and try again.",
          { status: 401 }
        );
      }
    }
  }

  const url = `${String(API_BASE_URL).replace(/\/$/, "")}/api/visits/request`;

  let res;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ name, email, phone, propertyId }),
      cache: "no-store",
      // Do not attach app session cookies — visit auth is Firebase-only.
      credentials: "omit",
    });
  } catch {
    throw new ApiError(
      "Cannot reach the API. Is the Java server running?",
      { status: 0 }
    );
  }

  const data = await parseBody(res);

  if (!res.ok) {
    throw new ApiError(mapVisitApiError(res.status, data), {
      status: res.status,
      fields: data?.fields || null,
      data,
    });
  }

  return data;
}

function assertFirebaseIdToken(idToken) {
  if (!idToken) {
    throw new ApiError("Firebase ID token is required.", { status: 401 });
  }
  // Firebase ID tokens are JWTs (three base64url segments). Reject refresh tokens
  // and other opaque strings so we never send the wrong credential type.
  if (idToken.split(".").length !== 3) {
    throw new ApiError(
      "Invalid phone verification token. Please request a new OTP.",
      { status: 401 }
    );
  }
  if (/^bearer\s+/i.test(idToken)) {
    throw new ApiError(
      "Invalid phone verification token. Please request a new OTP.",
      { status: 401 }
    );
  }
}

function peekJwtPayload(jwt) {
  try {
    const payload = jwt.split(".")[1];
    if (!payload) return null;
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(
      normalized.length + ((4 - (normalized.length % 4)) % 4),
      "="
    );
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

function normalizePhoneClaim(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (raw.startsWith("+")) return raw.replace(/\s+/g, "");
  const digits = raw.replace(/\D/g, "");
  if (/^[6-9]\d{9}$/.test(digits)) return `+91${digits}`;
  return digits ? `+${digits}` : "";
}

async function parseBody(res) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

function mapVisitApiError(status, data) {
  const apiMessage = data?.error || data?.message || "";

  switch (status) {
    case 400:
      return apiMessage || "Please check the visit details and try again.";
    case 401:
      return (
        apiMessage ||
        "Phone verification expired. Please request a new OTP and try again."
      );
    case 403:
      return (
        apiMessage ||
        "This phone number could not be authorized for the visit request."
      );
    case 404:
      return apiMessage || "This property listing was not found.";
    case 409:
      return (
        apiMessage ||
        "This number already has an open visit request for this home."
      );
    case 429:
      return (
        apiMessage ||
        "Too many visit requests. Please wait a moment and try again."
      );
    case 503:
      return (
        apiMessage ||
        "Visit booking is temporarily unavailable. Please try again later."
      );
    default:
      return apiMessage || "Could not submit the visit request. Please try again.";
  }
}
