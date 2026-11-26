import nodemailer from 'nodemailer';

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;

  if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
    transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT) || 587,
      secure: Number(SMTP_PORT) === 465,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
      },
    });
  }
  return transporter;
};

const sendMailWithFallback = async ({ to, subject, html, text }) => {
  const from = process.env.SMTP_FROM || 'Darly Reservations <no-reply@darly.com>';
  const transport = getTransporter();

  if (!transport) {
    console.log('\n================== EMAIL SERVICE (DEV / CONSOLE FALLBACK) ==================');
    console.log(`To: ${to}`);
    console.log(`From: ${from}`);
    console.log(`Subject: ${subject}`);
    console.log(`Plain Text Preview:\n${text}`);
    console.log('============================================================================\n');
    return { mockSent: true };
  }

  try {
    const info = await transport.sendMail({
      from,
      to,
      subject,
      text,
      html,
    });
    console.log(`[EmailService] Email sent successfully to ${to}: ${info.messageId}`);
    return info;
  } catch (error) {
    console.error(`[EmailService] Failed to send email via SMTP to ${to}:`, error.message);
    // Console fallback if SMTP transport fails
    console.log(`[EmailService Fallback] To: ${to} | Subject: ${subject}`);
    return { fallbackLogged: true, error: error.message };
  }
};

const emailLayout = (title, contentHtml) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #fafafa; margin: 0; padding: 24px; color: #171717; }
    .container { max-width: 560px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e5e5; border-radius: 4px; overflow: hidden; }
    .header { padding: 24px 32px; border-bottom: 1px solid #f5f5f5; }
    .header h1 { margin: 0; font-size: 18px; font-weight: 600; letter-spacing: -0.02em; color: #171717; }
    .content { padding: 32px; }
    .footer { padding: 20px 32px; background: #fafafa; border-top: 1px solid #e5e5e5; font-size: 12px; color: #737373; text-align: center; }
    .badge { display: inline-block; padding: 4px 10px; font-size: 12px; font-weight: 600; border-radius: 2px; }
    .badge-pending { background-color: #fef3c7; color: #92400e; }
    .badge-confirmed { background-color: #d1fae5; color: #065f46; }
    .badge-declined { background-color: #fee2e2; color: #991b1b; }
    .btn { display: inline-block; padding: 10px 20px; background-color: #171717; color: #ffffff !important; text-decoration: none; font-size: 14px; font-weight: 500; border-radius: 2px; }
    .summary-table { width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 14px; }
    .summary-table td { padding: 10px 0; border-bottom: 1px solid #f5f5f5; }
    .summary-table td.label { color: #737373; width: 40%; }
    .summary-table td.value { font-weight: 500; text-align: right; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>${title}</h1>
    </div>
    <div class="content">
      ${contentHtml}
    </div>
    <div class="footer">
      This is an automated notification from the reservation system.
    </div>
  </div>
</body>
</html>
`;

export const emailService = {
  // 1. On New Reservation Request (Guest)
  async sendGuestRequestReceived({ reservation, property, room }) {
    const formattedIn = new Date(reservation.checkIn).toLocaleDateString('en-US', { dateStyle: 'medium' });
    const formattedOut = new Date(reservation.checkOut).toLocaleDateString('en-US', { dateStyle: 'medium' });
    const currency = property.currency || 'EUR';

    const content = `
      <p>Dear ${reservation.guestName},</p>
      <p>Thank you for your reservation request at <strong>${property.name}</strong>. Your request has been received and is currently under review by the property team.</p>
      
      <div style="margin: 20px 0;">
        <span class="badge badge-pending">PENDING CONFIRMATION</span>
      </div>

      <table class="summary-table">
        <tr>
          <td class="label">Booking Reference:</td>
          <td class="value"><strong>${reservation.bookingRef}</strong></td>
        </tr>
        <tr>
          <td class="label">Property:</td>
          <td class="value">${property.name}</td>
        </tr>
        <tr>
          <td class="label">Room:</td>
          <td class="value">${room.name} (${room.roomType})</td>
        </tr>
        <tr>
          <td class="label">Dates:</td>
          <td class="value">${formattedIn} &rarr; ${formattedOut}</td>
        </tr>
        <tr>
          <td class="label">Guests:</td>
          <td class="value">${reservation.adults} Adults${reservation.children ? `, ${reservation.children} Children` : ''}</td>
        </tr>
        <tr>
          <td class="label">Estimated Total:</td>
          <td class="value" style="font-size: 16px; font-weight: 700;">${currency} ${reservation.totalPrice.toFixed(2)}</td>
        </tr>
      </table>

      <p style="color: #737373; font-size: 13px;">Our team will review your booking and send an official confirmation shortly. No charge has been finalized.</p>
    `;

    const text = `Dear ${reservation.guestName},\n\nThank you for your reservation request at ${property.name}.\nBooking Ref: ${reservation.bookingRef}\nRoom: ${room.name}\nDates: ${formattedIn} to ${formattedOut}\nTotal: ${currency} ${reservation.totalPrice}\n\nOur team will review your booking and respond shortly.`;

    return sendMailWithFallback({
      to: reservation.guestEmail,
      subject: `Reservation Request Received: ${reservation.bookingRef} - ${property.name}`,
      html: emailLayout(property.name, content),
      text,
    });
  },

  // 2. On New Reservation Request (Manager)
  async sendManagerNewRequest({ reservation, property, room, dashboardUrl }) {
    const formattedIn = new Date(reservation.checkIn).toLocaleDateString('en-US', { dateStyle: 'medium' });
    const formattedOut = new Date(reservation.checkOut).toLocaleDateString('en-US', { dateStyle: 'medium' });
    const currency = property.currency || 'EUR';
    const targetUrl = dashboardUrl || `${process.env.FRONTEND_URL || 'http://localhost:3000'}/dashboard/reservations`;

    const content = `
      <p>Hello,</p>
      <p>You have received a new booking request for <strong>${property.name}</strong>.</p>

      <table class="summary-table">
        <tr>
          <td class="label">Booking Ref:</td>
          <td class="value"><strong>${reservation.bookingRef}</strong></td>
        </tr>
        <tr>
          <td class="label">Guest:</td>
          <td class="value">${reservation.guestName} (${reservation.guestEmail}${reservation.guestPhone ? ` / ${reservation.guestPhone}` : ''})</td>
        </tr>
        <tr>
          <td class="label">Room:</td>
          <td class="value">${room.name} (${room.roomType})</td>
        </tr>
        <tr>
          <td class="label">Dates:</td>
          <td class="value">${formattedIn} &rarr; ${formattedOut}</td>
        </tr>
        <tr>
          <td class="label">Guests:</td>
          <td class="value">${reservation.adults} Adults${reservation.children ? `, ${reservation.children} Children` : ''}</td>
        </tr>
        <tr>
          <td class="label">Total Amount:</td>
          <td class="value"><strong>${currency} ${reservation.totalPrice.toFixed(2)}</strong></td>
        </tr>
        ${reservation.guestNotes ? `
        <tr>
          <td class="label">Special Requests:</td>
          <td class="value" style="font-style: italic;">"${reservation.guestNotes}"</td>
        </tr>` : ''}
      </table>

      <div style="margin-top: 24px; text-align: center;">
        <a href="${targetUrl}" class="btn">View in Dashboard to Confirm or Decline</a>
      </div>
    `;

    const text = `New Reservation Request for ${property.name}!\nBooking Ref: ${reservation.bookingRef}\nGuest: ${reservation.guestName} (${reservation.guestEmail})\nRoom: ${room.name}\nDates: ${formattedIn} to ${formattedOut}\nTotal: ${currency} ${reservation.totalPrice}\n\nReview at: ${targetUrl}`;

    return sendMailWithFallback({
      to: property.contactEmail,
      subject: `[New Request] ${reservation.bookingRef} - ${reservation.guestName} (${property.name})`,
      html: emailLayout(`${property.name} Management`, content),
      text,
    });
  },

  // 3. On Manager Confirmation (Guest)
  async sendGuestConfirmation({ reservation, property, room }) {
    const formattedIn = new Date(reservation.checkIn).toLocaleDateString('en-US', { dateStyle: 'medium' });
    const formattedOut = new Date(reservation.checkOut).toLocaleDateString('en-US', { dateStyle: 'medium' });
    const currency = property.currency || 'EUR';

    const content = `
      <p>Dear ${reservation.guestName},</p>
      <p>Great news! Your stay at <strong>${property.name}</strong> is officially <strong>confirmed</strong>.</p>
      
      <div style="margin: 20px 0;">
        <span class="badge badge-confirmed">BOOKING CONFIRMED</span>
      </div>

      <table class="summary-table">
        <tr>
          <td class="label">Booking Reference:</td>
          <td class="value"><strong>${reservation.bookingRef}</strong></td>
        </tr>
        <tr>
          <td class="label">Property Address:</td>
          <td class="value">${property.address || ''}${property.city ? `, ${property.city}` : ''}</td>
        </tr>
        <tr>
          <td class="label">Check-in:</td>
          <td class="value">${formattedIn} (${property.checkInTime || '15:00'})</td>
        </tr>
        <tr>
          <td class="label">Check-out:</td>
          <td class="value">${formattedOut} (${property.checkOutTime || '11:00'})</td>
        </tr>
        <tr>
          <td class="label">Room:</td>
          <td class="value">${room.name} (${room.roomType})</td>
        </tr>
        <tr>
          <td class="label">Total Price:</td>
          <td class="value" style="font-size: 16px; font-weight: 700;">${currency} ${reservation.totalPrice.toFixed(2)}</td>
        </tr>
      </table>

      <p style="font-size: 13px; color: #525252;">If you need to make any changes or have arrival questions, you may contact the property directly at <a href="mailto:${property.contactEmail}" style="color: #171717;">${property.contactEmail}</a>${property.phone ? ` or by phone at ${property.phone}` : ''}.</p>
    `;

    const text = `Dear ${reservation.guestName},\n\nYour reservation at ${property.name} is CONFIRMED!\nBooking Ref: ${reservation.bookingRef}\nDates: ${formattedIn} to ${formattedOut}\nRoom: ${room.name}\nTotal: ${currency} ${reservation.totalPrice}\nCheck-in: ${property.checkInTime || '15:00'}, Check-out: ${property.checkOutTime || '11:00'}\n\nWe look forward to welcoming you!`;

    return sendMailWithFallback({
      to: reservation.guestEmail,
      subject: `Reservation Confirmed: ${reservation.bookingRef} - ${property.name}`,
      html: emailLayout(property.name, content),
      text,
    });
  },

  // 4. On Manager Decline/Cancellation (Guest)
  async sendGuestCancellation({ reservation, property, room, status = 'DECLINED' }) {
    const isCancelled = status === 'CANCELLED';
    const statusText = isCancelled ? 'Cancelled' : 'Declined';
    const formattedIn = new Date(reservation.checkIn).toLocaleDateString('en-US', { dateStyle: 'medium' });
    const formattedOut = new Date(reservation.checkOut).toLocaleDateString('en-US', { dateStyle: 'medium' });

    const content = `
      <p>Dear ${reservation.guestName},</p>
      <p>We are writing regarding your reservation request (<strong>${reservation.bookingRef}</strong>) for <strong>${room.name}</strong> at <strong>${property.name}</strong> (${formattedIn} &rarr; ${formattedOut}).</p>
      
      <div style="margin: 20px 0;">
        <span class="badge badge-declined">${statusText.toUpperCase()}</span>
      </div>

      <p>Unfortunately, your reservation request could not be accepted for these dates or has been cancelled.</p>
      <p style="font-size: 13px; color: #737373;">If you believe this was in error, or if you would like to inquire about alternative available dates, please feel free to reach out to us at <a href="mailto:${property.contactEmail}">${property.contactEmail}</a>.</p>
    `;

    const text = `Dear ${reservation.guestName},\n\nYour reservation ${reservation.bookingRef} at ${property.name} has been ${statusText}.\nIf you have any questions, contact ${property.contactEmail}.`;

    return sendMailWithFallback({
      to: reservation.guestEmail,
      subject: `Reservation ${statusText}: ${reservation.bookingRef} - ${property.name}`,
      html: emailLayout(property.name, content),
      text,
    });
  }
};
