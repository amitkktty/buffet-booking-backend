import razorpayInstance from '../config/razorpayConfig.js';

export const createRazorpayOrder = async (amount, receiptId) => {
  const options = {
    amount: amount * 100, // convert to paise
    currency: 'INR',
    receipt: receiptId,
    payment_capture: 1
  };

  return await razorpayInstance.orders.create(options);
};
