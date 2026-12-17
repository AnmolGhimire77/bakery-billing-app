
import crypto from "node:crypto";

export default function handler(req, res) {
  res.setHeader("Content-Type", "application/json");

  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      error: "Method not allowed"
    });
  }

  try {
    const amount = Number(req.body?.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({
        success: false,
        error: "Invalid payment amount"
      });
    }

    const productCode = process.env.ESEWA_PRODUCT_CODE?.trim();
    const secretKey = process.env.ESEWA_SECRET_KEY?.trim();
    const appUrl = process.env.APP_URL?.trim();
    const formUrl = process.env.ESEWA_FORM_URL?.trim();

    const configStatus = {
      productCode: Boolean(productCode),
      secretKey: Boolean(secretKey),
      appUrl: Boolean(appUrl),
      formUrl: Boolean(formUrl),
      secretIsPlaceholder:
        Boolean(secretKey) &&
        /YOUR_|PLACEHOLDER|CHANGE_ME/i.test(secretKey)
    };

    console.log("eSewa configuration:", configStatus);

    if (
      !productCode ||
      !secretKey ||
      !appUrl ||
      !formUrl ||
      configStatus.secretIsPlaceholder
    ) {
      return res.status(500).json({
        success: false,
        error: "Payment configuration is incomplete.",
        configStatus
      });
    }

    const total = amount.toFixed(2);

    const transactionUuid =
      `CP-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;

    const signedFieldNames =
      "total_amount,transaction_uuid,product_code";

    const message =
      `total_amount=${total},transaction_uuid=${transactionUuid},product_code=${productCode}`;

    const signature = crypto
      .createHmac("sha256", secretKey)
      .update(message)
      .digest("base64");

    const baseUrl = appUrl.replace(/\/+$/, "");

    const fields = {
      amount: total,
      tax_amount: "0",
      total_amount: total,
      transaction_uuid: transactionUuid,
      product_code: productCode,
      product_service_charge: "0",
      product_delivery_charge: "0",
      success_url: `${baseUrl}/api/esewa/success`,
      failure_url: `${baseUrl}/?payment=failed&txn=${encodeURIComponent(transactionUuid)}`,
      signed_field_names: signedFieldNames,
      signature
    };

    return res.status(200).json({
      success: true,
      paymentUrl: formUrl,
      transactionUuid,
      fields
    });

  } catch (error) {
    console.error("eSewa initiation error:", error);

    return res.status(500).json({
      success: false,
      error: "Payment initiation failed"
    });
  }
}
