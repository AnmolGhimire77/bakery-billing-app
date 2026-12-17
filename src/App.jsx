
import React, { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Trash2,
  Printer,
  RotateCcw,
  ReceiptText,
  ShoppingBasket,
  History,
  Search,
  Package,
  TrendingUp,
  ArrowLeft
} from "lucide-react";

const PRODUCTS = [
  { id: 1, name: "Cookies", unit: "packet", price: 100 },
  { id: 2, name: "Toast", unit: "packet", price: 80 },
  { id: 3, name: "Bread", unit: "pcs", price: 60 },
  { id: 4, name: "Bun", unit: "pcs", price: 15 },
  { id: 5, name: "Doughnut", unit: "pcs", price: 35 },
  { id: 6, name: "Chocolate", unit: "pcs", price: 40 }
];

const money = n =>
  "Rs. " + Number(n || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};

const getBillName = bill =>
  bill.personName ||
  bill.customer ||
  bill.salesman ||
  "Walk-in Customer";

const getBillNameType = bill =>
  bill.personType || (bill.customer ? "Customer" : "Salesman");

const readBills = () => {
  try {
    return JSON.parse(localStorage.getItem("bakeryBills") || "[]");
  } catch {
    return [];
  }
};

export default function App() {
  const [activePage, setActivePage] = useState("home");

  const [items, setItems] = useState([]);

  const [personType, setPersonType] = useState("Customer");
  const [personName, setPersonName] = useState("");
  const [phone, setPhone] = useState("");
  const [billDate, setBillDate] = useState(today());

  const [discount, setDiscount] = useState(0);
  const [vatEnabled, setVatEnabled] = useState(false);
  const [paid, setPaid] = useState("");

  const [paymentMethod, setPaymentMethod] = useState("Cash");

  const [productId, setProductId] = useState(1);
  const [qty, setQty] = useState(1);
  const [rate, setRate] = useState(100);

  const [invoiceNo, setInvoiceNo] = useState(
    () => Number(localStorage.getItem("bakeryInvoice") || 1001)
  );

  const [history, setHistory] = useState(readBills);
  const [tab, setTab] = useState("new");
  const [search, setSearch] = useState("");

  const [printBill, setPrintBill] = useState(null);

  const [paymentMessage, setPaymentMessage] = useState("");
  const [paymentLoading, setPaymentLoading] = useState(false);

  // Update rate when product changes
  useEffect(() => {
    const product = PRODUCTS.find(
      p => p.id === Number(productId)
    );

    if (product) setRate(product.price);
  }, [productId]);

  // Handle eSewa return
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    const payment = params.get("payment");
    const txn = params.get("txn");
    const ref = params.get("ref");
    const amount = Number(params.get("amount"));

    if (!payment) return;

    const bills = readBills();

    const index = bills.findIndex(
      bill => bill.payment?.transactionUuid === txn
    );

    if (payment === "success" && index !== -1) {
      const bill = bills[index];
      const expected = Number(bill.payment?.esewaAmount || 0);

      if (
        Number.isFinite(amount) &&
        Math.abs(amount - expected) < 0.01 &&
        bill.payment?.status !== "PAID"
      ) {
        bills[index] = {
          ...bill,
          paid: Number(bill.paid || 0) + expected,
          due: Math.max(
            0,
            Number(bill.total || 0) -
            Number(bill.paid || 0) -
            expected
          ),
          payment: {
            ...bill.payment,
            method: "eSewa",
            status: "PAID",
            reference: ref || "",
            paidAt: new Date().toISOString()
          }
        };

        localStorage.setItem("bakeryBills", JSON.stringify(bills));
        setHistory(bills);

        setPaymentMessage(
          `eSewa payment recorded for invoice #${bill.invoiceNo}.`
        );
      } else if (bill.payment?.status === "PAID") {
        setPaymentMessage("This payment has already been recorded.");
      } else {
        setPaymentMessage(
          "Payment amount did not match the pending invoice."
        );
      }
    } else {
      if (index !== -1) {
        bills[index] = {
          ...bills[index],
          payment: {
            ...bills[index].payment,
            status: "FAILED"
          }
        };

        localStorage.setItem("bakeryBills", JSON.stringify(bills));
        setHistory(bills);
      }

      setPaymentMessage("eSewa payment was not completed.");
    }

    window.history.replaceState(
      {},
      document.title,
      window.location.pathname
    );
  }, []);

  // Bill calculations
  const subtotal = useMemo(
    () => items.reduce(
      (sum, item) => sum + item.qty * item.rate,
      0
    ),
    [items]
  );

  const discountValue = Math.min(
    subtotal,
    Math.max(0, Number(discount) || 0)
  );

  const taxable = Math.max(0, subtotal - discountValue);
  const vat = vatEnabled ? taxable * 0.13 : 0;
  const total = taxable + vat;

  const paidValue = Math.max(0, Number(paid) || 0);
  const due = Math.max(0, total - paidValue);

  // Save bills
  function persistBills(updated) {
    setHistory(updated);
    localStorage.setItem("bakeryBills", JSON.stringify(updated));
  }

  // Add product
  function addItem() {
    const product = PRODUCTS.find(
      p => p.id === Number(productId)
    );

    const q = Number(qty);
    const r = Number(rate);

    if (
      !product ||
      !Number.isInteger(q) ||
      q <= 0 ||
      !Number.isFinite(r) ||
      r < 0
    ) {
      alert("Enter a valid quantity and rate.");
      return;
    }

    setItems(old => {
      const existing = old.find(
        item => item.id === product.id && item.rate === r
      );

      if (existing) {
        return old.map(item =>
          item === existing
            ? { ...item, qty: item.qty + q }
            : item
        );
      }

      return [...old, { ...product, qty: q, rate: r }];
    });

    setQty(1);
  }

  // Reset bill
  function reset() {
    setItems([]);
    setPersonType("Customer");
    setPersonName("");
    setPhone("");
    setBillDate(today());
    setDiscount(0);
    setVatEnabled(false);
    setPaid("");
    setPaymentMethod("Cash");
    setProductId(1);
    setQty(1);
    setRate(100);
  }

  // Create bill
  function makeBill() {
    return {
      invoiceNo,
      personType,
      personName: personName.trim(),
      phone: phone.trim(),
      billDate,
      items: [...items],
      subtotal,
      discount: discountValue,
      vat,
      vatEnabled,
      total,
      paid: paidValue,
      due: Math.max(0, total - paidValue),
      payment: {
        method: paymentMethod,
        status: paymentMethod === "Cash" ? "PAID" : "PENDING"
      }
    };
  }

  // Save cash bill
  function saveCashBill() {
    if (!items.length) {
      alert("Add at least one product before saving.");
      return;
    }

    if (paidValue > total) {
      alert("Received amount cannot exceed the bill total.");
      return;
    }

    const bill = makeBill();

    bill.payment = {
      method: "Cash",
      status: due > 0 ? "PARTIAL" : "PAID"
    };

    persistBills([bill, ...history]);

    setInvoiceNo(n => {
      localStorage.setItem("bakeryInvoice", String(n + 1));
      return n + 1;
    });

    setPrintBill(bill);
  }

  // eSewa payment with improved API response handling
  async function payWithEsewa() {
    if (!items.length) {
      alert("Add at least one product before payment.");
      return;
    }

    if (paidValue > total) {
      alert("Cash received cannot exceed the bill total.");
      return;
    }

    const esewaAmount = Number((total - paidValue).toFixed(2));

    if (esewaAmount <= 0) {
      alert("There is no remaining amount to pay through eSewa.");
      return;
    }

    try {
      setPaymentLoading(true);
      setPaymentMessage("");

      const response = await fetch("/api/esewa/initiate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify({
          amount: esewaAmount
        })
      });

      // Read response as text first.
      // This prevents a crash when the API returns empty content.
      const responseText = await response.text();

      let result = {};

      if (responseText.trim()) {
        try {
          result = JSON.parse(responseText);
        } catch {
          throw new Error(
            `Invalid API response (HTTP ${response.status}). ` +
            "Check your Vercel API function."
          );
        }
      } else {
        throw new Error(
          `Empty API response (HTTP ${response.status}). ` +
          "The eSewa initiate API did not return JSON."
        );
      }

      if (!response.ok) {
        throw new Error(
          result.error ||
          result.message ||
          `Payment API error: HTTP ${response.status}`
        );
      }

      if (
        !result.paymentUrl ||
        !result.fields ||
        !result.transactionUuid
      ) {
        throw new Error(
          "The API response is missing paymentUrl, fields or transactionUuid."
        );
      }

      const bill = makeBill();

      bill.payment = {
        method: "eSewa",
        status: "PENDING",
        cashPaid: paidValue,
        esewaAmount,
        transactionUuid: result.transactionUuid,
        reference: ""
      };

      // Save pending invoice before redirecting
      const updated = [bill, ...history];
      persistBills(updated);

      localStorage.setItem(
        "bakeryInvoice",
        String(invoiceNo + 1)
      );

      setInvoiceNo(invoiceNo + 1);

      // Submit eSewa form
      const form = document.createElement("form");
      form.method = "POST";
      form.action = result.paymentUrl;

      Object.entries(result.fields).forEach(([key, value]) => {
        const input = document.createElement("input");

        input.type = "hidden";
        input.name = key;
        input.value = String(value);

        form.appendChild(input);
      });

      document.body.appendChild(form);
      form.submit();

    } catch (error) {
      console.error("eSewa payment error:", error);

      setPaymentMessage(
        error.message || "Payment could not be started."
      );

      setPaymentLoading(false);
    }
  }

  // Reprint bill
  function reprintBill(bill) {
    setPrintBill({
      ...bill,
      personType: getBillNameType(bill),
      personName: getBillName(bill),
      vatEnabled: bill.vatEnabled ?? Number(bill.vat) > 0
    });
  }

  // Print invoice
  useEffect(() => {
    if (!printBill) return;

    const handleAfterPrint = () => {
      setPrintBill(null);
      reset();
    };

    window.addEventListener("afterprint", handleAfterPrint);
    window.print();

    return () => {
      window.removeEventListener("afterprint", handleAfterPrint);
    };
  }, [printBill]);

  // Delete bill
  function deleteBill(invoiceNumber) {
    if (!window.confirm(`Delete invoice #${invoiceNumber}?`)) return;

    persistBills(
      history.filter(bill => bill.invoiceNo !== invoiceNumber)
    );
  }

  // Search bill history
  const filteredHistory = history.filter(bill =>
    String(bill.invoiceNo).includes(search) ||
    getBillName(bill).toLowerCase().includes(search.toLowerCase())
  );

  const totalSales = history.reduce(
    (sum, bill) => sum + Number(bill.total || 0),
    0
  );

  // HOME PAGE
  function HomePage() {
    return (
      <main className="wrap">
        <section className="welcome">
          <div>
            <p className="eyebrow">WELCOME TO CRUMB PILOT</p>
            <h2>Manage your bakery business smarter.</h2>
            <p>
              A simple and efficient billing system for everyday bakery sales.
            </p>

            <button
              className="add-btn"
              onClick={() => setActivePage("billing")}
            >
              <ReceiptText size={18} /> Start Billing
            </button>
          </div>

          <div className="welcome-icon">
            <ReceiptText size={48} />
          </div>
        </section>

        <div className="home-stats">
          <div className="home-stat-card">
            <ReceiptText size={25} />
            <h3>{history.length}</h3>
            <p>Total invoices</p>
          </div>

          <div className="home-stat-card">
            <TrendingUp size={25} />
            <h3>{money(totalSales)}</h3>
            <p>Total recorded sales</p>
          </div>

          <div className="home-stat-card">
            <Package size={25} />
            <h3>{PRODUCTS.length}</h3>
            <p>Available products</p>
          </div>
        </div>

        <section className="main-panel home-about">
          <h3>Everything your bakery needs</h3>
          <p>
            Create invoices, record payments, apply discounts,
            calculate VAT and manage previous sales.
          </p>

          <button
            className="print-btn"
            onClick={() => setActivePage("billing")}
          >
            Open Billing Dashboard
          </button>
        </section>

        <footer>
          © {new Date().getFullYear()} CrumbPilot ·
          Simple billing for everyday sales
        </footer>
      </main>
    );
  }

  // BILLING PAGE
  function BillingPage() {
    return (
      <main className="wrap">
        <section className="welcome">
          <div>
            <button
              className="text-btn"
              onClick={() => setActivePage("home")}
            >
              <ArrowLeft size={16} /> Back to Home
            </button>

            <p className="eyebrow">BAKERY SALES MANAGEMENT</p>
            <h2>Make every sale count.</h2>
            <p>
              Create bills, track payments and print receipts in seconds.
            </p>
          </div>

          <div className="welcome-icon">
            <ReceiptText size={42} />
          </div>
        </section>

        {paymentMessage && (
          <div className="payment-notice">
            {paymentMessage}
          </div>
        )}

        <nav className="tabs">
          <button
            className={tab === "new" ? "active" : ""}
            onClick={() => setTab("new")}
          >
            <ShoppingBasket size={17} /> New Bill
          </button>

          <button
            className={tab === "history" ? "active" : ""}
            onClick={() => setTab("history")}
          >
            <History size={17} /> Bill History
            <span className="count">{history.length}</span>
          </button>
        </nav>

        {tab === "new" ? (
          <div className="layout">
            <section className="main-panel">
              <div className="panel-heading">
                <div>
                  <h3>New sales bill</h3>
                  <p>Enter name and order details</p>
                </div>

                <span className="invoice">
                  INVOICE #{invoiceNo}
                </span>
              </div>

              <div className="customer-grid">
                <label>
                  Name type
                  <select
                    value={personType}
                    onChange={e => setPersonType(e.target.value)}
                  >
                    <option>Customer</option>
                    <option>Salesman</option>
                  </select>
                </label>

                <label>
                  {personType} name
                  <input
                    type="text"
                    value={personName}
                    onChange={e => setPersonName(e.target.value)}
                    placeholder={`Enter ${personType.toLowerCase()} name`}
                    autoComplete="off"
                  />
                </label>

                <label>
                  Phone number
                  <input
                    type="tel"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="Enter phone number"
                    maxLength={15}
                    autoComplete="off"
                  />
                </label>

                <label>
                  Bill date
                  <input
                    type="date"
                    value={billDate}
                    onChange={e => setBillDate(e.target.value)}
                  />
                </label>
              </div>

              <div className="section-title">
                <h4>Add products</h4>
                <span>Choose items and quantity</span>
              </div>

              <div className="add-row">
                <label className="product-select">
                  Product
                  <select
                    value={productId}
                    onChange={e => setProductId(Number(e.target.value))}
                  >
                    {PRODUCTS.map(product => (
                      <option key={product.id} value={product.id}>
                        {product.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Qty
                  <input
                    type="number"
                    min="1"
                    value={qty}
                    onChange={e => setQty(e.target.value)}
                  />
                </label>

                <label>
                  Rate (Rs.)
                  <input
                    type="number"
                    min="0"
                    value={rate}
                    onChange={e => setRate(e.target.value)}
                  />
                </label>

                <button className="add-btn" onClick={addItem}>
                  <Plus size={18} /> Add item
                </button>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Unit</th>
                      <th>Qty</th>
                      <th>Rate</th>
                      <th>Amount</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {items.length ? (
                      items.map((item, i) => (
                        <tr key={item.id + "-" + i}>
                          <td className="product-name">{item.name}</td>
                          <td>{item.unit}</td>

                          <td>
                            <input
                              className="qty-edit"
                              type="number"
                              min="1"
                              value={item.qty}
                              onChange={e => {
                                const value = Math.max(
                                  1,
                                  Math.floor(Number(e.target.value) || 1)
                                );

                                setItems(old =>
                                  old.map((x, j) =>
                                    j === i ? { ...x, qty: value } : x
                                  )
                                );
                              }}
                            />
                          </td>

                          <td>{money(item.rate)}</td>
                          <td className="amount">
                            {money(item.qty * item.rate)}
                          </td>

                          <td>
                            <button
                              className="icon-btn danger"
                              onClick={() =>
                                setItems(old =>
                                  old.filter((_, j) => j !== i)
                                )
                              }
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="6" className="empty">
                          No products added yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="bottom-actions">
                <button className="text-btn" onClick={reset}>
                  <RotateCcw size={16} /> Clear bill
                </button>
                <span>Prices can be adjusted for each sale.</span>
              </div>
            </section>

            <aside className="summary-panel">
              <h3>Bill summary</h3>
              <p className="muted">Review amount before payment</p>

              <div className="summary-line">
                <span>Subtotal</span>
                <strong>{money(subtotal)}</strong>
              </div>

              <label className="discount-field">
                Discount (Rs.)
                <input
                  type="number"
                  min="0"
                  value={discount}
                  onChange={e => setDiscount(e.target.value)}
                />
              </label>

              <label className="vat-toggle">
                <input
                  type="checkbox"
                  checked={vatEnabled}
                  onChange={e => setVatEnabled(e.target.checked)}
                />
                Apply VAT (13%)
              </label>

              {vatEnabled && (
                <div className="summary-line">
                  <span>VAT (13%)</span>
                  <strong>{money(vat)}</strong>
                </div>
              )}

              <div className="grand-total">
                <span>Grand total</span>
                <strong>{money(total)}</strong>
              </div>

              <label className="paid-field">
                Cash received (Rs.)
                <input
                  type="number"
                  min="0"
                  value={paid}
                  onChange={e => setPaid(e.target.value)}
                  placeholder="0.00"
                />
              </label>

              <div className="payment-box">
                <div>
                  <span>Cash received</span>
                  <strong>{money(paidValue)}</strong>
                </div>

                <div>
                  <span>Remaining due</span>
                  <strong className={due > 0 ? "due" : "settled"}>
                    {money(due)}
                  </strong>
                </div>
              </div>

              <label className="payment-method-label">
                Payment method
                <select
                  value={paymentMethod}
                  onChange={e => setPaymentMethod(e.target.value)}
                >
                  <option value="Cash">Cash</option>
                  <option value="eSewa">eSewa</option>
                </select>
              </label>

              {paymentMethod === "Cash" ? (
                <button
                  className="print-btn"
                  disabled={!items.length}
                  onClick={saveCashBill}
                >
                  <Printer size={18} /> Save & print bill
                </button>
              ) : (
                <button
                  className="esewa-pay-button"
                  disabled={!items.length || paymentLoading || due <= 0}
                  onClick={payWithEsewa}
                >
                  {paymentLoading
                    ? "Connecting to eSewa..."
                    : `Pay ${money(due)} with eSewa`}
                </button>
              )}

              <p className="tiny-note">
                Bills are saved in this browser on this device.
              </p>
            </aside>
          </div>
        ) : (
          <section className="history-panel">
            <div className="panel-heading">
              <div>
                <h3>Previous bills</h3>
                <p>Saved bills from this browser</p>
              </div>

              <div className="searchbox">
                <Search size={17} />
                <input
                  placeholder="Search name or invoice"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
            </div>

            {filteredHistory.length ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Invoice</th>
                      <th>Date</th>
                      <th>Name</th>
                      <th>Type</th>
                      <th>Total</th>
                      <th>Paid</th>
                      <th>Due</th>
                      <th>Payment</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredHistory.map(bill => (
                      <tr key={bill.invoiceNo}>
                        <td className="product-name">
                          #{bill.invoiceNo}
                        </td>
                        <td>{bill.billDate}</td>
                        <td>{getBillName(bill)}</td>
                        <td>{getBillNameType(bill)}</td>
                        <td className="amount">{money(bill.total)}</td>
                        <td>{money(bill.paid)}</td>
                        <td className={bill.due > 0 ? "due" : "settled"}>
                          {money(bill.due)}
                        </td>
                        <td>
                          {bill.payment?.method || "Cash"}
                          <br />
                          <small>
                            {bill.payment?.status || "PAID"}
                          </small>
                        </td>
                        <td className="history-actions">
                          <button
                            className="small-btn"
                            onClick={() => reprintBill(bill)}
                          >
                            <Printer size={14} /> Reprint
                          </button>

                          <button
                            className="delete-btn"
                            onClick={() => deleteBill(bill.invoiceNo)}
                          >
                            <Trash2 size={14} /> Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-history">
                <History size={32} />
                <h4>No bills found</h4>
                <p>Your saved sales bills will appear here.</p>
              </div>
            )}
          </section>
        )}

        <footer>
          © {new Date().getFullYear()} CrumbPilot ·
          Simple billing for everyday sales
        </footer>
      </main>
    );
  }

  // PRINT INVOICE
  function PrintInvoice() {
    if (!printBill) return null;

    const bill = printBill;

    return (
      <div className="print-only" id="print-bill">
        <div
          className="print-title"
          style={{ textAlign: "center", marginBottom: 25 }}
        >
          <h1>Anmol Paurroti Udhyog</h1>
          <p>Inaruwa 5, Balaha, Sunsari, Nepal</p>
          <h2>SALES INVOICE</h2>
        </div>

        <div className="print-info">
          <div>
            <span>Invoice No.</span>
            <strong>#{bill.invoiceNo}</strong>
          </div>
          <div>
            <span>Date</span>
            <strong>{bill.billDate}</strong>
          </div>
          <div>
            <span>Phone</span>
            <strong>{bill.phone || "—"}</strong>
          </div>
        </div>

        <div className="print-salesman">
          {getBillNameType(bill)}: <strong>{getBillName(bill)}</strong>
        </div>

        <table className="print-table">
          <thead>
            <tr>
              <th>ITEM</th>
              <th>QTY</th>
              <th>RATE</th>
              <th>AMOUNT</th>
            </tr>
          </thead>

          <tbody>
            {bill.items.map((item, i) => (
              <tr key={i}>
                <td>{item.name}</td>
                <td>{item.qty}</td>
                <td>{money(item.rate)}</td>
                <td>{money(item.qty * item.rate)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="print-totals">
          <p>
            <span>Subtotal:</span>
            <strong>{money(bill.subtotal)}</strong>
          </p>

          <p>
            <span>Discount:</span>
            <strong>{money(bill.discount)}</strong>
          </p>

          {bill.vat > 0 && (
            <p>
              <span>VAT (13%):</span>
              <strong>{money(bill.vat)}</strong>
            </p>
          )}

          <h3>
            <span>Total:</span>
            <strong>{money(bill.total)}</strong>
          </h3>

          <p>
            <span>Paid:</span>
            <strong>{money(bill.paid)}</strong>
          </p>

          <p>
            <span>Payment method:</span>
            <strong>{bill.payment?.method || "Cash"}</strong>
          </p>

          {bill.payment?.reference && (
            <p>
              <span>eSewa reference:</span>
              <strong>{bill.payment.reference}</strong>
            </p>
          )}

          <h3 className="print-due">
            <span>Due:</span>
            <strong>{money(bill.due)}</strong>
          </h3>
        </div>

        <div className="print-thanks">
          <h2>व्यापारका लागि धन्यवाद</h2>
          <p>Thank you for your business!</p>
        </div>

        <div className="print-footer">
          <div>
            <strong>Anmol Paurroti Udhyog</strong>
            <h3>Inaruwa 5, Balaha, Sunsari, Nepal</h3>
          </div>

          <div>
            <strong>Contact</strong>
            <span>+977 9826340245</span>
          </div>

          <div>
            <span>Sales & Billing Desk</span>
          </div>
        </div>
      </div>
    );
  }

  // Direct function calls prevent nested component remounts
  return (
    <div className="app">
      {activePage === "home" && HomePage()}
      {activePage === "billing" && BillingPage()}
      {PrintInvoice()}
    </div>
  );
}
