import nodemailer from "nodemailer";
import { formatTry } from "./money";

type OrderMail = {
  to: string;
  orderNumber: string;
  fullName: string;
  totalTry: number;
  trackUrl: string;
  items: { name: string; quantity: number; lineTotal: number }[];
  paidAt: Date;
};

function fromAddress() {
  return process.env.EMAIL_FROM || `CCIRIK <${process.env.GMAIL_USER || "celil.cirik.7@gmail.com"}>`;
}

function createTransport() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) return null;

  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user,
      pass: pass.replace(/\s/g, ""),
    },
  });
}

async function sendMail(opts: { to: string; subject: string; html: string }) {
  const transport = createTransport();
  if (!transport) {
    console.log("[email:demo]", opts.subject, "→", opts.to);
    console.log("[email:demo] GMAIL_APP_PASSWORD eksik — gerçek mail gitmedi");
    return { demo: true as const };
  }

  await transport.sendMail({
    from: fromAddress(),
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
  });

  return { demo: false as const };
}

export async function sendOrderConfirmationEmail(data: OrderMail) {
  const when = new Intl.DateTimeFormat("tr-TR", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Europe/Istanbul",
  }).format(data.paidAt);

  const itemRows = data.items
    .map(
      (i) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #e8e4d9">${i.name} × ${i.quantity}</td><td style="padding:8px 0;border-bottom:1px solid #e8e4d9;text-align:right">${formatTry(i.lineTotal)}</td></tr>`
    )
    .join("");

  const html = `
  <div style="font-family:Georgia,serif;background:#0c100e;color:#efe9dc;padding:32px">
    <div style="max-width:560px;margin:0 auto;background:#141a16;border:1px solid #2a332c;padding:28px">
      <p style="letter-spacing:0.2em;font-size:12px;color:#d4f34a;margin:0 0 8px">CCIRIK</p>
      <h1 style="font-size:28px;margin:0 0 12px;font-weight:500">Siparişin alındı</h1>
      <p style="margin:0 0 24px;line-height:1.5;color:#c9c2b2">
        Merhaba ${data.fullName}, ${when} tarihinde <strong style="color:#efe9dc">${data.orderNumber}</strong>
        numaralı siparişini verdin. Teşekkürler — paketini hazırlamaya başlıyoruz.
      </p>
      <table style="width:100%;border-collapse:collapse;margin-bottom:24px">${itemRows}</table>
      <p style="text-align:right;font-size:18px;margin:0 0 28px">Toplam <strong>${formatTry(data.totalTry)}</strong></p>
      <a href="${data.trackUrl}" style="display:inline-block;background:#d4f34a;color:#0c100e;text-decoration:none;padding:14px 22px;font-weight:600">
        Siparişini takip et
      </a>
      <p style="margin:28px 0 0;font-size:12px;color:#8a8478;line-height:1.5">
        Bu mail otomatik gönderildi. Takip linkin giriş gerektirmez; 90 gün geçerlidir.
      </p>
    </div>
  </div>`;

  return sendMail({
    to: data.to,
    subject: `CCIRIK · Siparişin alındı (${data.orderNumber})`,
    html,
  });
}

export async function sendShippingEmail(data: {
  to: string;
  orderNumber: string;
  fullName: string;
  carrier: string;
  trackingNumber: string;
  trackingUrl: string;
  trackUrl: string;
}) {
  const html = `
  <div style="font-family:Georgia,serif;background:#0c100e;color:#efe9dc;padding:32px">
    <div style="max-width:560px;margin:0 auto;background:#141a16;border:1px solid #2a332c;padding:28px">
      <p style="letter-spacing:0.2em;font-size:12px;color:#d4f34a;margin:0 0 8px">CCIRIK</p>
      <h1 style="font-size:26px;margin:0 0 12px">Siparişin yola çıktı</h1>
      <p style="line-height:1.5;color:#c9c2b2">
        Merhaba ${data.fullName}, <strong style="color:#efe9dc">${data.orderNumber}</strong> kargoya verildi.
      </p>
      <p style="margin:20px 0"><strong>${data.carrier}</strong> · ${data.trackingNumber}</p>
      <a href="${data.trackingUrl}" style="display:inline-block;background:#d4f34a;color:#0c100e;text-decoration:none;padding:12px 18px;font-weight:600;margin-right:8px">Kargo takip</a>
      <a href="${data.trackUrl}" style="display:inline-block;color:#d4f34a;padding:12px 8px">Sipariş sayfası</a>
    </div>
  </div>`;

  await sendMail({
    to: data.to,
    subject: `CCIRIK · Kargoda (${data.orderNumber})`,
    html,
  });
}

export async function sendRefundEmail(data: {
  to: string;
  orderNumber: string;
  fullName: string;
  amountTry: number;
  reason?: string | null;
  fullRefund: boolean;
  trackUrl: string;
}) {
  const when = new Intl.DateTimeFormat("tr-TR", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Europe/Istanbul",
  }).format(new Date());

  const reasonText = data.reason?.trim()
    ? data.reason.trim()
    : "Belirtilmedi";

  const headline = data.fullRefund ? "Siparişin iptal edildi" : "Kısmi iade yapıldı";
  const body = data.fullRefund
    ? `Merhaba ${data.fullName}, ${when} itibarıyla <strong style="color:#efe9dc">${data.orderNumber}</strong> numaralı siparişini iptal ettik ve ödemeni iade sürecine aldık.`
    : `Merhaba ${data.fullName}, ${when} itibarıyla <strong style="color:#efe9dc">${data.orderNumber}</strong> numaralı siparişinden kısmi iade yapıldı.`;

  const html = `
  <div style="font-family:Georgia,serif;background:#0c100e;color:#efe9dc;padding:32px">
    <div style="max-width:560px;margin:0 auto;background:#141a16;border:1px solid #2a332c;padding:28px">
      <p style="letter-spacing:0.2em;font-size:12px;color:#d4f34a;margin:0 0 8px">CCIRIK</p>
      <h1 style="font-size:26px;margin:0 0 12px;font-weight:500">${headline}</h1>
      <p style="margin:0 0 20px;line-height:1.5;color:#c9c2b2">${body}</p>
      <p style="margin:0 0 8px;color:#c9c2b2"><strong style="color:#efe9dc">İade tutarı:</strong> ${formatTry(data.amountTry)}</p>
      <p style="margin:0 0 24px;line-height:1.5;color:#c9c2b2"><strong style="color:#efe9dc">Neden:</strong> ${reasonText}</p>
      <p style="margin:0 0 28px;line-height:1.5;font-size:13px;color:#8a8478">
        İade, ödeme yönteme göre birkaç iş günü içinde yansır. Durumu sipariş takip sayfandan da görebilirsin.
      </p>
      <a href="${data.trackUrl}" style="display:inline-block;background:#d4f34a;color:#0c100e;text-decoration:none;padding:14px 22px;font-weight:600">
        Sipariş durumunu gör
      </a>
    </div>
  </div>`;

  return sendMail({
    to: data.to,
    subject: data.fullRefund
      ? `CCIRIK · Sipariş iptal edildi (${data.orderNumber})`
      : `CCIRIK · Kısmi iade (${data.orderNumber})`,
    html,
  });
}
