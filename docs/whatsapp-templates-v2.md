# KiteCab WhatsApp templates (MSG91, number 919009611602)

## In use since 28 Nov 2026 — the owner's emoji templates

The owner prefers his original short emoji templates, so the code (`lib/whatsapp.ts`) now sends these
(all approved, also used by the old site). Variable order must match exactly.

| Message | Template | Variables (in order) |
|---|---|---|
| Enquiry → admins | `admin_enquiry` | pickup, drop/package, mobile, date (dd/mm/yyyy), time (hh:mm am) |
| Booking → admins | `admin_booking_enquiry` | id, name, trip type, car, pickup, drop/package, address, date, time, mobile, email, passengers, fare |
| Booking → customer (one way / round trip) | `customer_booking_enquiry` | name, id, trip type, car, pickup, drop, address, date, time, fare + button `rzp.io/{{1}}` |
| Booking → customer (local rental) | `customer_local_rental_enquiry` | same 10, package in place of drop + button |
| Advance paid → customer | `customer_advance_payment_enquiry` | name, advance, id |
| Advance paid → admins | `admin_advance_payment_enquiry` | id, name, mobile, advance |
| Driver details → customer | `kc_driver_details` (older `kc_driver_assigned` kept as fallback) | name, id, driver, driver mobile, car model, car number, pickup |
| Booking → customer, no advance link | `kc_booking_confirm` (pending since 3 Dec 2026) | same 10 as `customer_booking_enquiry`, no Pay button |

Call buttons: `kc_driver_details` and `kc_booking_confirm` call **+91 6263676216** (changed 3 Dec 2026; `kc_driver_details` went back to Meta review after the edit). `kc_booking_received` is the same text with the old number; it was pending and Meta does not allow editing a pending template, so it was replaced by `kc_booking_confirm` and is not used. The owner's `customer_booking_enquiry` and `customer_local_rental_enquiry` "Need Help ?" button was changed from 9009611602 to **6263676216** on 10 Dec 2026 (sent back to Meta review). 9009611602 is the MSG91 sender only and must not be shown to customers.

`kc_driver_details` (submitted 28 Nov 2026, approved by 3 Dec 2026, call button edited to 6263676216 on 3 Dec 2026, same 7 variables, emoji style + "Call KiteCab" button):
```
Hello {{1}} 👋

🚖 Your driver is assigned.

🆔 Booking ID: #{{2}}
👨‍✈️ Driver: {{3}}
📞 Mobile: {{4}}
🚗 Car: {{5}} | {{6}}
📅 Pickup: {{7}}

😊 Please be ready at the pickup point on time.
```
Footer: `Thank you for choosing KiteCab.`

---

## Older kc_* set (approved, kept as a fallback, not used except kc_driver_assigned)

Meta rules that get templates rejected: a variable at the very start or end of the body,
two variables next to each other, promotional words in a Utility template. The texts below avoid all three.

---

## 1. `kc_enquiry_admin` — to admin numbers, on every "Check price"

**Body**
```
New enquiry on kitecab.com

Service: {{1}}
Pickup: {{2}}
Drop / package: {{3}}
Customer mobile: {{4}}
Time: {{5}}

Please call the customer if they have not booked.
```
Example values: `One way`, `Raipur`, `Bilaspur`, `9876543210`, `24 Oct, 4:51 PM`

---

## 2. `kc_booking_admin` — to admin numbers, on every new booking

**Body**
```
KiteCab: a new cab booking has been received on the website.

Booking ID: #{{1}}
Customer name: {{2}}
Customer mobile: {{3}}
Trip type and car: {{4}}
Route: {{5}}
Pickup address: {{6}}
Pickup date and time: {{7}}
Number of passengers: {{8}}
Total fare: ₹{{9}}, advance: ₹{{10}}

Please assign a driver and a car for this booking in the KiteCab admin panel.
```
Example: `999971`, `Rohit Sharma`, `9876543210`, `One way, Sedan`, `Raipur to Bilaspur`, `Telibandha, Raipur`, `25 Oct 2026, 6:30 PM`, `2`, `2200`, `440`

---

## 3. `kc_booking_customer` — to the customer, after booking (one way, round trip and rental)

**Body**
```
Hello {{1}}, your KiteCab booking request has been received.

Booking ID: #{{2}}
Trip type and car: {{3}}
Route: {{4}}
Pickup address: {{5}}
Pickup date and time: {{6}}
Total fare: ₹{{7}}

Please pay the advance of ₹{{8}} using the button below to confirm your cab. The remaining amount is paid to the driver after the trip.
```
**Footer:** `KiteCab - Taxi service in Chhattisgarh`

**Buttons**
- Visit website, dynamic: `Pay advance` → `https://rzp.io/{{1}}` (button_1 = link without `https://rzp.io/`)
- Call phone number: `Call KiteCab` → +91 9009611602

For a rental, "Route" carries the package, e.g. `Raipur · 8 hours 80 km`.

---

## 4. `kc_payment_customer` — to the customer, when the advance is paid

**Body**
```
Hello {{1}}, we have received your advance payment of ₹{{2}} for KiteCab booking #{{3}}.

Your cab booking is now confirmed. The driver name, mobile number and car number will be sent to you on WhatsApp before your pickup time.
```
**Footer:** `KiteCab - Taxi service in Chhattisgarh` · **Button:** Call phone number `Call KiteCab` → +91 9009611602

---

## 5. `kc_payment_admin` — to admin numbers, when the advance is paid

**Body**
```
KiteCab: an advance payment has been received for a cab booking.

Booking ID: #{{1}}
Customer name: {{2}}
Customer mobile: {{3}}
Advance amount: ₹{{4}}
Razorpay payment ID: {{5}}

The booking is now confirmed. Please make sure a driver is assigned before pickup.
```

---

## 6. `kc_driver_assigned` — NEW, to the customer, when admin assigns a driver

**Body**
```
Hello {{1}}, the driver for your KiteCab booking #{{2}} has been assigned.

Driver name: {{3}}
Driver mobile: {{4}}
Car model: {{5}}
Car number: {{6}}
Pickup date and time: {{7}}

Please be ready at the pickup point on time. Have a safe and comfortable trip with KiteCab.
```

---

## Code

`lib/whatsapp.ts` sends these kc_* templates (switched on 7 Nov 2026, before Meta approval
finished — messages start arriving as soon as each template is approved). Admin numbers come
from Admin → Settings. `kc_driver_assigned` is sent from the booking page ("Send driver details").
