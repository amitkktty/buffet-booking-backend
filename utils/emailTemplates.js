const wrapEmail = (title, icon, color, bodyHtml, footerNote) => `
  <div style="font-family:Arial, sans-serif; max-width:600px; margin:0 auto; padding:24px; background-color:#fff; border-radius:8px; box-shadow:0 2px 8px rgba(0,0,0,0.05);">
    <h2 style="margin-top:0; color:${color};">${icon} ${title}</h2>
    ${bodyHtml}
    <hr style="margin:32px 0; border:none; border-top:1px solid #eee;" />
    <p style="font-size:12px; color:#999; text-align:center;">Shantilal Buffet • ${footerNote}</p>
  </div>
`;

const emailTemplates = {
  bookingConfirmation: (name, bookingId, branch, date, time) => ({
    subject: `Your Booking at ${branch} is Confirmed!`,
    text: `Hi ${name}, your buffet booking at ${branch} is confirmed for ${date} at ${time}. Booking ID: ${bookingId}.`,
    html: wrapEmail(
      "Booking Confirmed", "🎉", "#1e90ff",
      `
        <p style="font-size:16px;">Hi <strong>${name}</strong>,</p>
        <p style="font-size:16px;">Your buffet booking has been confirmed at <strong>${branch}</strong>.</p>
        <ul style="font-size:16px; padding-left:20px;">
          <li><strong>Booking ID:</strong> ${bookingId}</li>
          <li><strong>Date:</strong> ${date}</li>
          <li><strong>Time:</strong> ${time}</li>
        </ul>
        <p style="font-size:16px;">We’re excited to host you!</p>
      `,
      "A Treat Awaits You"
    ),
  }),

  bookingCancelled: (name, bookingId) => ({
    subject: `Booking Cancelled: ${bookingId}`,
    text: `Hi ${name}, your booking ${bookingId} has been cancelled. Hope to see you soon.`,
    html: wrapEmail(
      "Booking Cancelled", "❌", "#e74c3c",
      `
        <p style="font-size:16px;">Hi <strong>${name}</strong>,</p>
        <p style="font-size:16px;">Your booking <strong>${bookingId}</strong> has been cancelled successfully.</p>
        <p style="font-size:16px;">We hope to serve you another time!</p>
      `,
      "Sad to See You Go"
    ),
  }),

  paymentReceived: (name, amount, method, bookingId) => ({
    subject: `Payment Received for Booking ${bookingId}`,
    text: `Hi ${name}, we’ve received ₹${amount} via ${method} for your booking ${bookingId}.`,
    html: wrapEmail(
      "Payment Received", "💳", "#2ecc71",
      `
        <p style="font-size:16px;">Hi <strong>${name}</strong>,</p>
        <p style="font-size:16px;">We’ve received your payment for Booking ID <strong>${bookingId}</strong>.</p>
        <ul style="font-size:16px; padding-left:20px;">
          <li><strong>Amount:</strong> ₹${amount}</li>
          <li><strong>Payment Mode:</strong> ${method}</li>
        </ul>
        <p style="font-size:16px;">Thank you for your payment.</p>
      `,
      "Smooth Transactions"
    ),
  }),

  profileUpdated: (name) => ({
    subject: `Your Profile Was Updated`,
    text: `Hi ${name}, your profile was updated successfully. If this wasn’t you, contact support.`,
    html: wrapEmail(
      "Profile Updated", "📝", "#f39c12",
      `
        <p style="font-size:16px;">Hi <strong>${name}</strong>,</p>
        <p style="font-size:16px;">Your profile has been updated successfully.</p>
        <p style="font-size:16px;">If this wasn’t you, please contact our support immediately.</p>
      `,
      "Your Data, Your Control"
    ),
  }),

  thankYou: (name) => ({
    subject: `Thank You for Visiting Shantilal Buffet`,
    text: `Hi ${name}, thank you for visiting us! We hope you had a delightful experience.`,
    html: wrapEmail(
      "Thank You", "🙏", "#3498db",
      `
        <p style="font-size:16px;">Hi <strong>${name}</strong>,</p>
        <p style="font-size:16px;">Thank you for choosing Shantilal Buffet. We value your presence!</p>
        <p style="font-size:16px;">We hope you had a delightful experience.</p>
      `,
      "Warm Regards"
    ),
  }),

  feedbackRequest: (name, bookingId, feedbackLink) => ({
    subject: `How Was Your Visit to Shantilal Buffet?`,
    text: `Hi ${name}, please share your feedback for your booking ${bookingId}: ${feedbackLink}`,
    html: wrapEmail(
      "Share Your Feedback", "🌟", "#8e44ad",
      `
        <p style="font-size:16px;">Hi <strong>${name}</strong>,</p>
        <p style="font-size:16px;">We hope you enjoyed your visit. Could you take a moment to tell us how we did?</p>
        <p style="font-size:16px;"><a href="${feedbackLink}" style="color:#2980b9; text-decoration:underline;">Click here to submit feedback</a></p>
        <p style="font-size:16px;">Your feedback helps us improve!</p>
      `,
      "Customer First"
    ),
  }),

  slotChanged: (name, bookingId, newDate, newTime) => ({
    subject: `Your Booking Has Been Rescheduled`,
    text: `Hi ${name}, your booking ${bookingId} is now on ${newDate} at ${newTime}.`,
    html: wrapEmail(
      "Slot Rescheduled", "🔄", "#27ae60",
      `
        <p style="font-size:16px;">Hi <strong>${name}</strong>,</p>
        <p style="font-size:16px;">Your booking <strong>${bookingId}</strong> has been rescheduled.</p>
        <ul style="font-size:16px; padding-left:20px;">
          <li><strong>New Date:</strong> ${newDate}</li>
          <li><strong>New Time:</strong> ${newTime}</li>
        </ul>
        <p style="font-size:16px;">Please contact us if this wasn't requested.</p>
      `,
      "Always Flexible"
    ),
  }),

  passwordReset: (name, resetLink) => ({
    subject: `Reset Your Password`,
    text: `Hi ${name}, reset your password here: ${resetLink}`,
    html: wrapEmail(
      "Reset Your Password", "🔐", "#e67e22",
      `
        <p style="font-size:16px;">Hi <strong>${name}</strong>,</p>
        <p style="font-size:16px;">Click the link below to reset your password:</p>
        <p style="font-size:16px;"><a href="${resetLink}" style="color:#2980b9; text-decoration:underline;">Reset Password</a></p>
        <p style="font-size:16px;">This link will expire in 15 minutes.</p>
      `,
      "Your Security Matters"
    ),
  }),

  refundProcessed: (name, amount, bookingId) => ({
    subject: `Refund Processed: ₹${amount}`,
    text: `Hi ${name}, your refund of ₹${amount} for booking ${bookingId} has been processed.`,
    html: wrapEmail(
      "Refund Processed", "💰", "#c0392b",
      `
        <p style="font-size:16px;">Hi <strong>${name}</strong>,</p>
        <p style="font-size:16px;">Your refund of ₹${amount} for Booking ID <strong>${bookingId}</strong> has been processed successfully.</p>
        <p style="font-size:16px;">It may take 5–7 business days to reflect in your account.</p>
      `,
      "Fair & Transparent"
    ),
  }),

  announcement: (title, message, actionLink) => ({
    subject: title,
    text: `${title} - ${message}`,
    html: wrapEmail(
      title, "📢", "#1abc9c",
      `
        <p style="font-size:16px;">${message}</p>
        ${actionLink ? `<p style="font-size:16px;"><a href="${actionLink}" style="color:#2980b9;">Learn more</a></p>` : ''}
      `,
      "Stay Updated"
    ),
  }),

  otp: (name, otp) => ({
    subject: `OTP to Verify Your Shantilal's Account`,
    text: `Hi ${name}, your OTP is ${otp}. It is valid for 10 minutes. Do not share this with anyone.`,
    html: wrapEmail(
      "Your OTP Code", "🔑", "#1e90ff",
      `
        <p style="font-size:16px;">Hi <strong>${name}</strong>,</p>
        <p style="font-size:16px;">Your One-Time Password (OTP) is:</p>
        <h3 style="color:#000; background:#f2f2f2; padding:10px; border-radius:8px; display:inline-block;">${otp}</h3>
        <p style="font-size:16px;">This code is valid for 10 minutes. Do not share this OTP with anyone.</p>
      `,
      "Account Security"
    ),
  }),

  adminAlert: (recipient, error) => ({
    subject: `Email permanently failed to ${recipient}`,
    text: `Failed to send email to ${recipient}. Error: ${error}`,
    html: wrapEmail(
      "Email Delivery Failed", "🚨", "#e74c3c",
      `
        <p style="font-size:16px;">We failed to send an email to <strong>${recipient}</strong> even after multiple retries.</p>
        <p style="font-size:16px;"><strong>Error:</strong> ${error}</p>
      `,
      "Notification System"
    ),
  }),
};

export default emailTemplates;
