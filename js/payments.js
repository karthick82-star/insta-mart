/* Payment layer: swap simulate() with Razorpay/UPI gateway later. No real money moves in this demo. */
const PAY_METHODS=['UPI','Google Pay','PhonePe','Other UPI Apps','Cash on Delivery'];
const Pay={simulate(method,amount){if(method==='Cash on Delivery')return true;return confirm('DEMO PAYMENT\n'+method+' · ₹'+Math.round(amount)+'\n\nOK = simulate success\nCancel = simulate failure')}};
