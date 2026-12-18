import * as React from 'react';
import { Body, Container, Head, Heading, Html, Preview, Text } from '@react-email/components';

export function VerificationOtpEmail({
  locale,
  name,
  code,
}: {
  locale: 'fr' | 'en';
  name: string;
  code: string;
}) {
  const isFr = locale === 'fr';
  return (
    <Html>
      <Head />
      <Preview>{isFr ? 'Votre code de vérification SmartHotel' : 'Your SmartHotel verification code'}</Preview>
      <Body style={{ backgroundColor: '#FAF9F6', fontFamily: 'sans-serif', padding: '24px' }}>
        <Container style={{ backgroundColor: '#ffffff', padding: '24px', borderRadius: '8px' }}>
          <Heading style={{ fontSize: '20px', color: '#0f172a' }}>
            {isFr ? `Bonjour ${name},` : `Hello ${name},`}
          </Heading>
          <Text style={{ color: '#334155', fontSize: '14px' }}>
            {isFr
              ? 'Utilisez le code ci-dessous pour vérifier votre compte SmartHotel (valide 15 minutes) :'
              : 'Use the code below to verify your SmartHotel account (valid for 15 minutes):'}
          </Text>
          <Text style={{ fontSize: '28px', fontWeight: 'bold', letterSpacing: '4px', color: '#1e3a8a' }}>
            {code}
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export function BookingConfirmationEmail({
  locale,
  guestName,
  hotelName,
  reference,
  totalTnd,
}: {
  locale: 'fr' | 'en';
  guestName: string;
  hotelName: string;
  reference: string;
  totalTnd: number;
}) {
  const isFr = locale === 'fr';
  return (
    <Html>
      <Head />
      <Preview>{isFr ? `Confirmation ${reference}` : `Booking confirmed ${reference}`}</Preview>
      <Body style={{ backgroundColor: '#FAF9F6', fontFamily: 'sans-serif', padding: '24px' }}>
        <Container style={{ backgroundColor: '#ffffff', padding: '24px', borderRadius: '8px' }}>
          <Heading style={{ fontSize: '20px', color: '#0f172a' }}>
            {isFr ? 'Réservation confirmée' : 'Reservation Confirmed'}
          </Heading>
          <Text style={{ color: '#334155', fontSize: '14px' }}>
            {isFr
              ? `Bonjour ${guestName}, votre séjour à ${hotelName} (${reference}) est confirmé pour un montant de ${totalTnd.toFixed(2)} TND.`
              : `Hello ${guestName}, your stay at ${hotelName} (${reference}) is confirmed for ${totalTnd.toFixed(2)} TND.`}
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
