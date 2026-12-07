import type { Env } from "./types";

export interface LeadEmailPayload {
  refCode: string;
  customerName: string;
  contactChannel: string;
  contactValue: string;
  customerEmail: string;
  businessType: string;
  quantityTier: string;
  selectedItems: Array<{ sku: string; title: string; qty?: number }>;
  message: string;
  sourcePage: string;
  ipCountry: string;
}

function escHtml(s: string): string {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Sends wholesale lead notifications via native Cloudflare Email Service (send_email binding)
 * Supports both structured EmailMessageBuilder API and fallback RFC-2822 EmailMessage via cloudflare:email
 */
export async function sendLeadEmail(
  env: Env,
  lead: LeadEmailPayload
): Promise<{ sent: boolean; error?: string }> {
  const to = env.LEAD_TO_EMAIL || "k.wonglomnil@hotmail.com";
  const fromEmail = env.LEAD_FROM_EMAIL || "leads@jeansprop.com";
  const subject = `[JeansProp ขอราคาส่ง #${lead.refCode}] ${lead.customerName} (${lead.quantityTier})`;

  const totalPcs = lead.selectedItems.reduce((s, i) => s + (i.qty ? Number(i.qty) : 0), 0);
  const itemsText = lead.selectedItems.length
    ? lead.selectedItems
        .map((i, idx) => `  ${idx + 1}. [${i.sku}] ${i.title}${i.qty ? ` (ประมาณ ${i.qty} ตัว)` : ""}`)
        .join("\n") + (totalPcs > 0 ? `\n  รวมที่เลือกทั้งหมดประมาณ ${totalPcs} ตัว` : "")
    : "  - ลูกค้าให้ทีมงานแนะนำรุ่นขายดี / ขอแคตตาล็อกรวม";

  const itemsHtml = lead.selectedItems.length
    ? `<ul style="margin:6px 0;padding-left:20px;">${lead.selectedItems
        .map(
          (i) =>
            `<li><strong>${escHtml(i.sku)}</strong> — ${escHtml(i.title)}${i.qty ? ` <span style="color:#a85619;font-weight:700;">(${Number(i.qty)} ตัว)</span>` : ""}</li>`
        )
        .join("")}</ul>${totalPcs > 0 ? `<p style="margin:6px 0 0;font-weight:700;color:#0e1b2e;">รวมประมาณ ${totalPcs} ตัว</p>` : ""}`
    : `<p style="margin:4px 0;color:#5c6778;">ลูกค้าไม่ได้ระบุรุ่นเฉพาะ (ให้ทีมงานแนะนำรุ่นขายดี/ส่งแคตตาล็อกรวม)</p>`;

  const textBody = [
    `มีคำขอใบเสนอราคาขายส่งกางเกงยีนส์ใหม่จาก https://jeansprop.com`,
    `============================================================`,
    `รหัสอ้างอิง: ${lead.refCode}`,
    `ชื่อลูกค้า / ชื่อร้าน: ${lead.customerName}`,
    `ช่องทางติดต่อกลับหลัก: ${lead.contactChannel} — ${lead.contactValue}`,
    lead.customerEmail ? `อีเมลลูกค้า: ${lead.customerEmail}` : "",
    `ประเภทธุรกิจ: ${lead.businessType}`,
    `จำนวนที่ต้องการสั่ง: ${lead.quantityTier}`,
    `รุ่นสินค้าที่สนใจ:`,
    itemsText,
    `รายละเอียดเพิ่มเติม / งบประมาณที่ลูกค้าแจ้ง:`,
    lead.message || "-",
    `------------------------------------------------------------`,
    `หน้าต้นทาง: ${lead.sourcePage} | ประเทศ: ${lead.ipCountry || "TH"}`,
    `ดูรายการทั้งหมดได้ที่: ${env.SITE_URL}/admin`,
  ]
    .filter(Boolean)
    .join("\n");

  const htmlBody = `<!doctype html>
<html lang="th"><body style="margin:0;padding:24px;background:#f5f2ec;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#141c28;">
<div style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #e3ddd1;border-radius:12px;overflow:hidden;">
  <div style="background:#0f1d32;color:#faf8f4;padding:20px 24px;border-bottom:3px solid #c06f2b;">
    <div style="font-size:12px;letter-spacing:0.08em;color:#f4c694;font-weight:700;">JEANSPROP WHOLESALE LEAD</div>
    <h1 style="margin:6px 0 0;font-size:20px;">คำขอใบเสนอราคาขายส่งใหม่ #${escHtml(lead.refCode)}</h1>
  </div>
  <div style="padding:24px;">
    <table style="width:100%;border-collapse:collapse;font-size:15px;">
      <tr><td style="padding:8px 0;color:#5c6778;width:36%;">ชื่อลูกค้า / ร้าน</td><td style="padding:8px 0;font-weight:700;">${escHtml(lead.customerName)}</td></tr>
      <tr><td style="padding:8px 0;color:#5c6778;">ช่องทางติดต่อกลับ</td><td style="padding:8px 0;font-weight:700;color:#0f1d32;">${escHtml(lead.contactChannel)}: ${escHtml(lead.contactValue)}</td></tr>
      ${lead.customerEmail ? `<tr><td style="padding:8px 0;color:#5c6778;">อีเมลลูกค้า</td><td style="padding:8px 0;">${escHtml(lead.customerEmail)}</td></tr>` : ""}
      <tr><td style="padding:8px 0;color:#5c6778;">ประเภทธุรกิจ</td><td style="padding:8px 0;">${escHtml(lead.businessType)}</td></tr>
      <tr><td style="padding:8px 0;color:#5c6778;">จำนวนที่ต้องการ</td><td style="padding:8px 0;font-weight:700;color:#a45b1f;">${escHtml(lead.quantityTier)}</td></tr>
    </table>
    <div style="margin:18px 0;padding:14px 16px;background:#faf8f4;border:1px solid #e3ddd1;border-radius:8px;">
      <div style="font-weight:700;font-size:14px;color:#0f1d32;margin-bottom:6px;">รุ่นสินค้าที่ลูกค้าเลือก</div>
      ${itemsHtml}
    </div>
    <div style="margin:16px 0;padding:14px 16px;background:#faf8f4;border:1px solid #e3ddd1;border-radius:8px;">
      <div style="font-weight:700;font-size:14px;color:#0f1d32;margin-bottom:6px;">ข้อความ / รายละเอียดเพิ่มเติม</div>
      <p style="margin:0;white-space:pre-wrap;line-height:1.6;">${escHtml(lead.message || "-")}</p>
    </div>
    <p style="margin:20px 0 0;font-size:12.5px;color:#5c6778;">
      ส่งจากหน้า: ${escHtml(lead.sourcePage)} • ประเทศ: ${escHtml(lead.ipCountry || "TH")} • ป้องกันสแปมผ่าน Cloudflare Turnstile
    </p>
  </div>
</div>
</body></html>`;

  // Attempt 1: Native Cloudflare Email Routing RFC-2822 EmailMessage (works immediately with Email Routing enabled + verified destination_address!)
  try {
    const { EmailMessage } = await import("cloudflare:email");
    const boundary = `jp_${crypto.randomUUID().replace(/-/g, "")}`;
    const encodeHeader = (val: string) =>
      `=?UTF-8?B?${btoa(String.fromCharCode(...new TextEncoder().encode(val)))}?=`;
    const toBase64Utf8 = (val: string) => {
      const bytes = new TextEncoder().encode(val);
      let bin = "";
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return btoa(bin).replace(/(.{76})/g, "$1\r\n");
    };

    const rawLines = [
      `From: ${encodeHeader("JeansProp ขายส่งกางเกงยีนส์")} <${fromEmail}>`,
      `To: <${to}>`,
      ...(lead.customerEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.customerEmail)
        ? [`Reply-To: <${lead.customerEmail}>`]
        : []),
      `Subject: ${encodeHeader(subject)}`,
      `Date: ${new Date().toUTCString()}`,
      `Message-ID: <${lead.refCode.toLowerCase()}.${Date.now()}@jeansprop.com>`,
      `MIME-Version: 1.0`,
      `Content-Type: multipart/alternative; boundary="${boundary}"`,
      ``,
      `--${boundary}`,
      `Content-Type: text/plain; charset="utf-8"`,
      `Content-Transfer-Encoding: base64`,
      ``,
      toBase64Utf8(textBody),
      ``,
      `--${boundary}`,
      `Content-Type: text/html; charset="utf-8"`,
      `Content-Transfer-Encoding: base64`,
      ``,
      toBase64Utf8(htmlBody),
      ``,
      `--${boundary}--`,
      ``,
    ].join("\r\n");

    const msg = new EmailMessage(fromEmail, to, rawLines);
    await env.LEAD_EMAIL.send(msg);
    return { sent: true };
  } catch (err1) {
    // Attempt 2: Structured EmailMessageBuilder API (if account has new Email Service enabled)
    try {
      await (env.LEAD_EMAIL as unknown as { send: (m: unknown) => Promise<unknown> }).send({
        to,
        from: { email: fromEmail, name: "JeansProp ขายส่งกางเกงยีนส์" },
        ...(lead.customerEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.customerEmail)
          ? { replyTo: lead.customerEmail }
          : {}),
        subject,
        text: textBody,
        html: htmlBody,
      });
      return { sent: true };
    } catch (err2) {
      const msg = `${String(err1)} | ${String(err2)}`;
      console.error(JSON.stringify({ event: "lead_email_failed", refCode: lead.refCode, error: msg }));
      return { sent: false, error: msg.slice(0, 400) };
    }
  }
}
