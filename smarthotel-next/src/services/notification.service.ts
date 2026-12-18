import { Resend } from 'resend';
import twilio from 'twilio';
import { v2 as cloudinary } from 'cloudinary';

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  react: React.ReactElement;
}) {
  if (!resend) return { delivered: false, mode: 'unconfigured' };
  const result = await resend.emails.send({
    from: 'SmartHotel <no-reply@smarthotel.tn>',
    to: [params.to],
    subject: params.subject,
    react: params.react,
  });
  return { delivered: !result.error, mode: 'resend' };
}

export async function sendTwilioVerifyOtp(phone: string) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const serviceSid = process.env.TWILIO_VERIFY_SERVICE_SID;
  if (!sid || !token || !serviceSid) return { sent: false, mode: 'unconfigured' };

  const client = twilio(sid, token);
  await client.verify.v2.services(serviceSid).verifications.create({
    to: phone,
    channel: 'sms',
  });
  return { sent: true, mode: 'twilio' };
}

export { cloudinary };
