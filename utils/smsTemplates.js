export const smsTemplates = {
  otpVerification: (otp) =>
    `OTP to verify your Shantilal's Account is ${otp}. It will be valid for 10 minutes. Do not share this OTP with anyone. Team, Shantilal's.`,

  newBookingAlert: (guestCount, date) =>
    `New booking for ${guestCount} guests on ${date} for VEG Unlimited Buffet received via website. Please check and update. Shantilal's IT Team`,

  bookingConfirmation: (branch, guestCount, date, time, helpline) =>
    `"Thanks for booking Veg Unlimited Buffet at Shantilal's ${branch}. You are booked for ${guestCount} Guests on ${date} at ${time} Looking forward to serving you! Let us know if you have any special requests." Helpline- ${helpline} Shantilal's Team`,

  thankYou: () =>
    `Thank You for choosing Shantilal's. India's No.1 Food Chain in Patna. Unlimited Buffet-399/- Call For Order/Franchise: 9128303303 Visit: shantilalsfoods.com`,

  interestFollowUp: () =>
    `Thank You for showing interest in Shantilal's. Our Executive will contact you soon. Call Order/Franchise - 9128303303, Visit: shantilalsfoods.com`,

  branchLaunchPhulwari: () =>
    `Shantilal's Foods Now in Phulwari Sharif. Grand Opening on 7th July 2024. Visit- Opp. Mahavir Cancer Sansthan, Patna. Call- 9576303303 www.shantilalsfoods.com`,

  appDownloadPromo: () =>
    `Thank you for showing interest in Shantilal's. You can Download Now App: bit.ly/shantilalsapp | Visit: www.shantilals.com | Location: https://goo.gl/maps/8pCktpE1TatS3TUMA | Call for Franchise/Order : 9128303303`,
};
