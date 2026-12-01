# INSTAA – Hyperlocal Grocery & Food Delivery (frontend demo)
Vanilla HTML/CSS/JS. Open `index.html` in a browser. Data lives in localStorage (clear site data to reset).

## Demo logins (login.html → pick role → "Quick demo login")
Customer Priya 9876500001 · Rider Karthik 9876500002 · Shop Alpha Omega 9876500003 · Restaurant Annapoorna 9876500004 · Admin Daniel 9876500005
Pay for Family demo: log in as Priya, enter 9876500006 (Arun, saved cart). OTPs appear as toasts.

## Full order loop (use separate tabs, same browser)
Customer orders → Shop/Restaurant accepts → prepares → packed → Rider accepts → verify order no. → picked → customer shows OTP → rider enters OTP → wallets update after commission.
Damage: Customer reports on a delivered order → Rider collects → Shop verifies & shows OTP → Rider submits → Admin processes refund.

## Placeholders to replace for production
Google Maps API key (maps are SVG placeholders; Navigate button uses a keyless Google Maps link) · payment gateway in js/payments.js (Pay.simulate) · SMS gateway in js/admin.js (sms()) · real backend/auth instead of localStorage.

## Tests (optional)
cd tests && npm i jsdom && node e2e-flows.js && node smoke-screens.js
# insta-mart
