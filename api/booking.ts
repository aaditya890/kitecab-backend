// POST /api/booking — customer confirms a cab.
// Replies as soon as the booking is saved (about one database round trip after the checks);
// the Razorpay advance link and the WhatsApps are prepared right after (GET /api/pay-link).
import { waitUntil } from '@vercel/functions';
import { createBooking, quote, recentDuplicate } from '../lib/booking';
import { getSettings } from '../lib/db';
import { ipHash, route } from '../lib/http';
import { payToken } from '../lib/pay-token';
import { assertNotSpam } from '../lib/rate-limit';
import { bookingInput } from '../lib/validate';

export default route({ methods: ['POST'], cors: true }, async (req, res) => {
  const input = bookingInput.parse(req.body);
  const ip = ipHash(req);

  // independent checks in parallel
  const [, settings, q] = await Promise.all([
    assertNotSpam('bookings', { ipHash: ip, mobile: input.customer.mobile, perIp: 6, perMobile: 4, minutes: 10 }),
    getSettings(),
    quote(input),
  ]);

  // the same booking sent twice (double tap / retry) → answer with the first one, nothing new is made
  const dup = await recentDuplicate(input);
  if (dup) {
    const advance = dup.advance_amount ?? 0;
    return res.status(200).json({
      ok: true, bookingId: dup.id, fare: dup.fare, advanceAmount: advance, paymentLink: null,
      payToken: advance > 0 ? payToken(dup.id) : null, duplicate: true,
    });
  }

  const result = await createBooking(input, settings, ip, q);
  waitUntil(result.afterReply);

  res.status(201).json({
    ok: true,
    bookingId: result.bookingId,
    fare: result.fare,
    advanceAmount: result.advanceAmount,
    paymentLink: null,
    payToken: result.advanceAmount > 0 ? payToken(result.bookingId) : null,
  });
});
