
const crypto = require("crypto");

module.exports = async (req, res) => {
  const appUrl = process.env.APP_URL;

  const fail = () =>
    res.redirect(302, `${appUrl}/?payment=failed`);

  try {
    const data = req.query.data;

    if (!data || data.length > 10000) return fail();

    const decoded = JSON.parse(
      Buffer.from(data, "base64").toString("utf8")
    );

    const {
      signed_field_names,
      signature,
      transaction_uuid,
      product_code,
      total_amount,
      status,
    } = decoded;

    const required = [
      "transaction_code",
      "status",
      "total_amount",
      "transaction_uuid",
      "product_code",
      "signed_field_names",
    ];

    const signedFields = String(signed_field_names || "").split(",");

    if (
      !signature ||
      status !== "COMPLETE" ||
      product_code !== process.env.ESEWA_PRODUCT_CODE ||
      !transaction_uuid ||
      !required.every(field => signedFields.includes(field))
    ) {
      return fail();
    }

    const message = signedFields
      .map(field => {
        if (decoded[field] === undefined) {
          throw new Error("Missing signed field");
        }
        return `${field}=${decoded[field]}`;
      })
      .join(",");

    const expected = crypto
      .createHmac("sha256", process.env.ESEWA_SECRET_KEY)
      .update(message)
      .digest("base64");

    const a = Buffer.from(signature);
    const b = Buffer.from(expected);

    if (
      a.length !== b.length ||
      !crypto.timingSafeEqual(a, b)
    ) {
      return fail();
    }

    const statusUrl = new URL(process.env.ESEWA_STATUS_URL);

    statusUrl.searchParams.set("product_code", product_code);
    statusUrl.searchParams.set("total_amount", total_amount);
    statusUrl.searchParams.set("transaction_uuid", transaction_uuid);

    const response = await fetch(statusUrl.toString());

    if (!response.ok) return fail();

    const result = await response.json();

    const normalize = value =>
      Number(String(value).replace(/,/g, ""));

    if (
      result.status !== "COMPLETE" ||
      result.transaction_uuid !== transaction_uuid ||
      result.product_code !== product_code ||
      normalize(result.total_amount) !== normalize(total_amount)
    ) {
      return fail();
    }

    const params = new URLSearchParams({
      payment: "success",
      txn: transaction_uuid,
      ref: result.ref_id || decoded.transaction_code || "",
      amount: String(normalize(total_amount)),
    });

    return res.redirect(302, `${appUrl}/?${params.toString()}`);

  } catch (error) {
    console.error("eSewa verification error:", error);
    return fail();
  }
};
