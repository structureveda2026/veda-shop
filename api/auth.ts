import { ApiError, ApiRequest, ApiResponse, bodyObject, noStore, queryParam, sendError } from './_lib/http.js';
import { adminConfigured, lookupShopper } from './_lib/shopifyAdmin.js';
import { createSession, readSession } from './_lib/session.js';
import { pick, pickString, SR_PATHS, srConfigured, srPost } from './_lib/shiprocket.js';
import type { CustomerProfile } from '../src/types/orders';

/**
 * Site login = mobile number + OTP. There is NO sign-up on the site: an account exists only once the number has
 * placed an order through Shiprocket checkout (where the shopper is registered with Shiprocket's own mobile OTP).
 *
 *   POST /api/auth { action:'send-otp',   phone }                       → { challenge }
 *   POST /api/auth { action:'verify-otp', phone, otp, challenge }       → { accessToken, expiresIn, profile }
 *   GET  /api/auth?action=profile  (Authorization: Bearer <token>)      → { profile }
 *
 * The OTP itself is sent and checked by Shiprocket (same OTP as at checkout). We only issue our own signed
 * session afterwards, and only if that number already has an order (so the shopper is registered).
 */

const tenDigits = (value: unknown): string => {
  let d = String(value ?? '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  if (!/^[6-9]\d{9}$/.test(d)) throw new ApiError(422, 'invalid_phone', 'Please enter a valid 10-digit mobile number.');
  return d;
};

const profileOf = (s: { phone: string; cid: string; email: string; name: string }): CustomerProfile => {
  const [firstName, ...rest] = (s.name || '').trim().split(/\s+/);
  return {
    id: `phone:${s.phone}`,
    email: s.email || '',
    firstName: firstName || 'Customer',
    lastName: rest.join(' '),
    phone: `+91${s.phone}`,
  };
};

async function sendOtp(phone: string): Promise<{ challenge: string }> {
  const res = await srPost(SR_PATHS.otpInitiate(), {
    phone,
    countryCode: '91',
    country_code: '91',
    modes: ['SMS'], // how the OTP is delivered; Shiprocket rejects an empty list
    timestamp: new Date().toISOString(),
  });
  // Log only the SHAPE of Shiprocket's reply (key names + lengths, never values) so a wrong field name is easy to spot.
  const shape = (o: unknown): unknown =>
    o && typeof o === 'object' ? Object.fromEntries(Object.entries(o as Record<string, unknown>).map(([k, v]) => [k, shape(v)])) : typeof o === 'string' ? `str(${o.length})` : typeof o;
  console.log('[shiprocket] otp initiate reply shape', JSON.stringify(shape(res)));
  const challenge = pickString(
    res,
    'result.token', 'data.token', 'token',
    'result.otpToken', 'result.otp_token', 'result.requestId', 'result.request_id', 'result.transactionId', 'result.transaction_id',
    'result.sessionId', 'result.session_id', 'result.verificationToken', 'result.verification_token',
    'result.access_token', 'data.access_token',
  );
  if (!challenge) throw new ApiError(502, 'otp_failed', 'We could not send the OTP. Please try again.');
  return { challenge };
}

async function verifyOtp(phone: string, otp: string, challenge: string) {
  if (!/^\d{4,8}$/.test(otp)) throw new ApiError(422, 'invalid_otp', 'Please enter the OTP you received.');
  if (!challenge) throw new ApiError(422, 'invalid_otp', 'Please request a new OTP.');

  let res;
  try {
    res = await srPost(SR_PATHS.otpVerify(), {
      otp,
      token: challenge,
      phone,
      countryCode: '91',
      country_code: '91',
      // We never read the shopper's saved Shiprocket addresses, so we do not claim their consent to share them.
      userAddressConsent: false,
      user_address_consent: false,
      timestamp: new Date().toISOString(),
    }, { Authorization: `Bearer ${challenge}` }); // the OTP token is also sent as a bearer token, which this endpoint may require
  } catch (e) {
    if (e instanceof ApiError && e.code === 'shiprocket_error') {
      // Only call it a wrong OTP when Shiprocket says so; otherwise show Shiprocket's own message (e.g. a missing field).
      if (/otp|code|expired|invalid|incorrect|mismatch/i.test(e.message) && !/must not be|required|blank|empty|null/i.test(e.message)) {
        throw new ApiError(401, 'wrong_otp', 'That OTP is incorrect or has expired.');
      }
      throw new ApiError(502, 'verify_failed', `Shiprocket: ${e.message}`);
    }
    throw e;
  }
  const verified = pick(res, 'result.access_token', 'data.access_token', 'access_token') || pick(res, 'ok') === true;
  if (!verified) throw new ApiError(401, 'wrong_otp', 'That OTP is incorrect or has expired.');

  if (!adminConfigured()) throw new ApiError(503, 'not_configured', 'Login is not available yet. Please try again later.');
  const shopper = await lookupShopper(phone);
  if (!shopper) {
    throw new ApiError(
      404,
      'not_registered',
      'No account found for this number yet. Place your first order — you will be registered with a mobile OTP at checkout, then you can log in here.'
    );
  }
  const name = [shopper.firstName, shopper.lastName].filter(Boolean).join(' ');
  const session = { phone, cid: shopper.customerId, email: shopper.email, name };
  const { token, expiresIn } = createSession(session);
  return { accessToken: token, expiresIn, profile: profileOf(session) };
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  try {
    noStore(res);

    if (req.method === 'GET') {
      if (queryParam(req, 'action') !== 'profile') throw new ApiError(400, 'bad_request', 'Unknown action.');
      res.status(200).json({ profile: profileOf(readSession(req)) });
      return;
    }

    if (req.method === 'POST') {
      if (!srConfigured()) throw new ApiError(503, 'not_configured', 'Login is not available yet. Please try again later.');
      const body = bodyObject(req);
      if (body.action === 'send-otp') {
        res.status(200).json(await sendOtp(tenDigits(body.phone)));
        return;
      }
      if (body.action === 'verify-otp') {
        res.status(200).json(await verifyOtp(tenDigits(body.phone), String(body.otp ?? '').trim(), String(body.challenge ?? '')));
        return;
      }
      throw new ApiError(400, 'bad_request', 'Unknown action.');
    }

    res.setHeader('Allow', 'GET, POST');
    throw new ApiError(405, 'method_not_allowed', 'Method not allowed.');
  } catch (err) {
    sendError(res, err);
  }
}