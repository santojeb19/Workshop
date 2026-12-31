import { formatRupees } from '../data/garageData';
import type { InvoicePayload } from './api';

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function openPrintableInvoice(data: InvoicePayload): void {
  const { workshop, booking, payment, partsUsed } = data;
  const invoiceNo = payment?.invoiceNumber || `INV-${booking.bookingCode}`;
  const serviceAmt =
    payment?.serviceAmount ??
    (booking.finalPrice || booking.estimatedMinPrice || 0);
  const partsAmt = payment?.partsCharges ?? 0;
  const labourAmt = payment?.labourCharges ?? 0;
  const discountAmt = payment?.discount ?? 0;
  const totalPayable =
    payment?.finalPayable ??
    Math.max(0, serviceAmt + partsAmt + labourAmt - discountAmt);
  const amountPaid = payment?.amountPaid ?? 0;
  const balance = payment?.remainingBalance ?? Math.max(0, totalPayable - amountPaid);
  const payStatus = payment?.paymentStatus || booking.paymentStatus || 'Unpaid';
  const payMethod = payment?.paymentMethod || 'Pending';
  const payDate = payment?.paymentDate || new Date().toISOString().slice(0, 10);

  const partsRows =
    partsUsed.length > 0
      ? partsUsed
          .map(
            (p) => `
        <tr>
          <td>${esc(p.part_code)} · ${esc(p.part_name)} (${esc(p.brand)})</td>
          <td style="text-align:center">${esc(p.quantity_used)}</td>
          <td style="text-align:right">${esc(formatRupees(p.unit_price))}</td>
          <td style="text-align:right">${esc(
            formatRupees((p.quantity_used || 0) * (p.unit_price || 0))
          )}</td>
        </tr>`
          )
          .join('')
      : `<tr><td colspan="4" style="color:#666;font-style:italic">No individual spare parts logged separately (included in package / service charge).</td></tr>`;

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Invoice ${esc(invoiceNo)} — ${esc(workshop.name)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; color: #141518; margin: 0; padding: 32px; background: #fff; }
    .sheet { max-width: 820px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden; }
    .header { background: #141518; color: #fff; padding: 24px 28px; display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
    .brand { display: flex; align-items: center; gap: 12px; }
    .logo-badge { width: 42px; height: 42px; border-radius: 10px; background: #f05a1a; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 18px; color: #fff; }
    .brand h1 { margin: 0; font-size: 20px; }
    .brand p { margin: 3px 0 0; font-size: 12px; color: #d1d5db; }
    .inv-meta { text-align: right; font-size: 13px; }
    .inv-meta .inv-no { font-family: monospace; font-size: 16px; font-weight: 700; color: #f5a07a; }
    .body { padding: 24px 28px; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 22px; }
    .box { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 10px; padding: 14px 16px; font-size: 13px; }
    .box h3 { margin: 0 0 8px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #6b7280; }
    .box p { margin: 3px 0; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px; }
    th { background: #f3f4f6; text-align: left; padding: 10px 12px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #4b5563; border-bottom: 1px solid #e5e7eb; }
    td { padding: 10px 12px; border-bottom: 1px solid #e5e7eb; }
    .totals { max-width: 340px; margin-left: auto; font-size: 13px; }
    .totals-row { display: flex; justify-content: space-between; padding: 6px 0; }
    .totals-final { border-top: 2px solid #141518; margin-top: 6px; padding-top: 10px; font-size: 16px; font-weight: 800; }
    .status-pill { display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; background: ${
      payStatus === 'Paid' ? '#dcfce7' : payStatus === 'Partially Paid' ? '#fef3c7' : '#fee2e2'
    }; color: ${
      payStatus === 'Paid' ? '#166534' : payStatus === 'Partially Paid' ? '#92400e' : '#991b1b'
    }; }
    .footer { border-top: 1px solid #e5e7eb; padding: 14px 28px; font-size: 12px; color: #6b7280; display: flex; justify-content: space-between; }
    .actions { max-width: 820px; margin: 16px auto 0; text-align: right; }
    .print-btn { background: #f05a1a; color: #fff; border: 0; padding: 10px 18px; border-radius: 8px; font-weight: 700; cursor: pointer; }
    @media print { .actions { display: none; } body { padding: 0; } .sheet { border: 0; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div class="brand">
        <div class="logo-badge">PC</div>
        <div>
          <h1>${esc(workshop.name)}</h1>
          <p>${esc(workshop.addressLine1)}, ${esc(workshop.addressLine2)}</p>
          <p>${esc(workshop.phoneDisplay)} · ${esc(workshop.email)}</p>
        </div>
      </div>
      <div class="inv-meta">
        <div class="inv-no">${esc(invoiceNo)}</div>
        <div>Booking ID: <strong>${esc(booking.bookingCode)}</strong></div>
        <div>Date: ${esc(payDate)}</div>
        <div style="margin-top:6px"><span class="status-pill">${esc(payStatus)}</span></div>
      </div>
    </div>

    <div class="body">
      <div class="grid-2">
        <div class="box">
          <h3>Customer Information</h3>
          <p><strong>${esc(booking.customerName)}</strong></p>
          <p>Phone: ${esc(booking.phone)}</p>
          ${booking.email ? `<p>Email: ${esc(booking.email)}</p>` : ''}
          ${booking.customerAddress ? `<p>Address: ${esc(booking.customerAddress)}</p>` : ''}
        </div>
        <div class="box">
          <h3>Two-Wheeler &amp; Service</h3>
          <p><strong>${esc(booking.bikeBrand ? booking.bikeBrand + ' ' : '')}${esc(booking.bikeModel)}</strong></p>
          <p>Type: ${esc(booking.bikeType)}</p>
          <p>Reg No: ${esc(booking.vehicleNumber || '—')} ${booking.manufacturingYear ? `· Year: ${esc(booking.manufacturingYear)}` : ''}</p>
          ${booking.kilometresDriven ? `<p>Odometer: ${esc(booking.kilometresDriven)}</p>` : ''}
          ${booking.assignedMechanicName ? `<p>Mechanic: ${esc(booking.assignedMechanicName)}</p>` : ''}
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Service / Spare Parts Description</th>
            <th style="text-align:center">Qty</th>
            <th style="text-align:right">Unit Price</th>
            <th style="text-align:right">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>${esc(booking.serviceTitle)}</strong>${booking.additionalProblems ? `<br/><span style="color:#6b7280;font-size:12px">${esc(booking.additionalProblems)}</span>` : ''}</td>
            <td style="text-align:center">1</td>
            <td style="text-align:right">${esc(formatRupees(serviceAmt))}</td>
            <td style="text-align:right">${esc(formatRupees(serviceAmt))}</td>
          </tr>
          ${partsRows}
        </tbody>
      </table>

      <div class="totals">
        <div class="totals-row"><span>Service Amount</span><span>${esc(formatRupees(serviceAmt))}</span></div>
        <div class="totals-row"><span>Spare Parts Charges</span><span>${esc(formatRupees(partsAmt))}</span></div>
        <div class="totals-row"><span>Labour Charges</span><span>${esc(formatRupees(labourAmt))}</span></div>
        <div class="totals-row"><span>Discount</span><span>- ${esc(formatRupees(discountAmt))}</span></div>
        <div class="totals-row totals-final"><span>Final Payable</span><span>${esc(formatRupees(totalPayable))}</span></div>
        <div class="totals-row" style="color:#166534;font-weight:700"><span>Amount Paid (${esc(payMethod)})</span><span>${esc(formatRupees(amountPaid))}</span></div>
        <div class="totals-row" style="color:${balance > 0 ? '#b91c1c' : '#374151'};font-weight:700"><span>Remaining Balance</span><span>${esc(formatRupees(balance))}</span></div>
      </div>
    </div>

    <div class="footer">
      <span>Thank you for riding with ${esc(workshop.name)}!</span>
      <span>Computer-generated workshop invoice</span>
    </div>
  </div>
  <div class="actions">
    <button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
  </div>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=920,height=800');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
  }
}

export function downloadCsvReport(
  filename: string,
  headers: string[],
  rows: (string | number)[][]
): void {
  const escapeCell = (cell: string | number) => {
    const s = String(cell ?? '');
    if (/[",\n]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function printReportPdf(
  title: string,
  subtitle: string,
  headers: string[],
  rows: (string | number)[][]
): void {
  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${esc(title)} — Pearl City Bike Care</title>
  <style>
    body { font-family: system-ui, sans-serif; padding: 28px; color: #141518; }
    h1 { margin: 0 0 4px; font-size: 20px; }
    p { margin: 0 0 18px; color: #4b5563; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th { background: #141518; color: #fff; padding: 8px 10px; text-align: left; }
    td { padding: 8px 10px; border-bottom: 1px solid #e5e7eb; }
    tr:nth-child(even) td { background: #f9fafb; }
    @media print { button { display: none; } }
  </style>
</head>
<body>
  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
    <div>
      <h1>Pearl City Bike Care — ${esc(title)}</h1>
      <p>${esc(subtitle)} · Generated ${new Date().toLocaleString('en-IN')}</p>
    </div>
    <button onclick="window.print()" style="background:#f05a1a;color:#fff;border:0;padding:8px 16px;border-radius:8px;font-weight:700;cursor:pointer">Print / Save PDF</button>
  </div>
  <table>
    <thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
    <tbody>${rows
      .map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`)
      .join('')}</tbody>
  </table>
</body>
</html>`;
  const win = window.open('', '_blank', 'width=960,height=780');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
  }
}
