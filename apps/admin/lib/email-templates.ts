import { formatINR, type Order } from "@shared";

const wrap = (title: string, inner: string) => `
<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:auto;border:1px solid #e5eef5;border-radius:12px;overflow:hidden">
  <div style="background:#0e7490;color:#fff;padding:18px 24px;font-size:20px;font-weight:600">Califnco Aqua</div>
  <div style="padding:24px;color:#0f172a">
    <h2 style="margin:0 0 12px;font-size:18px">${title}</h2>
    ${inner}
  </div>
  <div style="background:#f1f5f9;padding:12px 24px;font-size:12px;color:#64748b">Califnco · Saidapet, Chennai</div>
</div>`;

export function orderPaidEmail(o: Order) {
  const rows = o.items
    .map(
      (i) => `<tr><td style="padding:6px 0">${i.name} × ${i.qty}</td><td style="text-align:right">${formatINR(i.unitPrice * i.qty)}</td></tr>`,
    )
    .join("");
  return wrap(
    `Order ${o.orderId} confirmed`,
    `<p>Hi ${o.customerName}, thank you! Your payment was received.</p>
     <table style="width:100%;border-collapse:collapse;font-size:14px">${rows}
       ${o.discount ? `<tr><td>Referral discount</td><td style="text-align:right">−${formatINR(o.discount)}</td></tr>` : ""}
       <tr><td style="padding-top:10px;border-top:1px solid #e2e8f0"><b>Total paid</b></td>
       <td style="padding-top:10px;border-top:1px solid #e2e8f0;text-align:right"><b>${formatINR(o.total)}</b></td></tr>
     </table>
     <p style="font-size:13px;color:#475569">Delivering to: ${o.address.line}</p>`,
  );
}

export function orderStatusEmail(o: Order, statusLabel: string) {
  return wrap(`Order ${o.orderId}: ${statusLabel}`, `<p>Hi ${o.customerName}, your order is now <b>${statusLabel}</b>.</p>`);
}

export function dealerDecisionEmail(name: string, approved: boolean) {
  return wrap(
    approved ? "Your dealer account is approved 🎉" : "Dealer application update",
    approved
      ? `<p>Hi ${name}, you can now log in to see wholesale prices and place bulk orders.</p>`
      : `<p>Hi ${name}, we could not approve your dealer application right now. Contact support for details.</p>`,
  );
}
