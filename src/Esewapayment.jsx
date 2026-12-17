
import { useState } from "react";

function EsewaPayment({ amount, onPaymentStart }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const startPayment = async () => {
    try {
      setLoading(true);
      setError("");

      if (!amount || Number(amount) <= 0) {
        throw new Error("Please enter a valid payment amount.");
      }

      const response = await fetch("/api/esewa/initiate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: Number(amount),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Payment initiation failed");
      }

      onPaymentStart?.();

      const form = document.createElement("form");
      form.method = "POST";
      form.action = result.paymentUrl;

      Object.entries(result.fields).forEach(([key, value]) => {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = key;
        input.value = value;
        form.appendChild(input);
      });

      document.body.appendChild(form);
      form.submit();

    } catch (err) {
      setError(err.message || "Something went wrong.");
      setLoading(false);
    }
  };

  return (
    <div className="esewa-payment">
      <button
        type="button"
        onClick={startPayment}
        disabled={loading}
        className="esewa-pay-button"
      >
        {loading
          ? "Connecting to eSewa..."
          : `Pay Rs. ${Number(amount || 0).toFixed(2)} with eSewa`}
      </button>

      {error && (
        <p className="esewa-error">{error}</p>
      )}
    </div>
  );
}

export default EsewaPayment;
