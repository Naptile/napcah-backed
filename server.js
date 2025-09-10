const express = require("express");
const fetch = require("node-fetch");
const dotenv = require("dotenv");
const cors = require("cors");

dotenv.config();
const app = express();
app.use(express.json());
app.use(cors());

// Withdraw API
app.post("/api/withdraw", async (req, res) => {
  const { uid, amount, phone } = req.body;

  if (!uid || !amount || !phone) {
    return res.json({ success: false, message: "Missing details" });
  }

  try {
    // Step 1: Create transfer recipient
    const recipientRes = await fetch("https://api.paystack.co/transferrecipient", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        type: "mobile_money",
        name: `User_${uid}`,
        account_number: phone,
        bank_code: "MPESA", // for M-Pesa mobile money
      }),
    });
    const recipientData = await recipientRes.json();
    if (!recipientData.status) {
      return res.json({ success: false, message: recipientData.message });
    }

    const recipientCode = recipientData.data.recipient_code;

    // Step 2: Send transfer
    const transferRes = await fetch("https://api.paystack.co/transfer", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        source: "balance",
        reason: "Referral Withdrawal",
        amount: amount * 100, // Paystack works in kobo/cents
        recipient: recipientCode,
      }),
    });

    const transferData = await transferRes.json();
    if (transferData.status) {
      return res.json({ success: true, message: "Transfer initiated" });
    } else {
      return res.json({ success: false, message: transferData.message });
    }
  } catch (err) {
    console.error(err);
    res.json({ success: false, message: "Server error" });
  }
});

// Start server
app.listen(process.env.PORT, () => {
  console.log(`✅ Server running on http://localhost:${process.env.PORT}`);
});
