# SmartHotel REST API Documentation

Base URL: `http://localhost:3000/api`  
Default Currency: `TND`  
Authentication: HTTP-only `smarthotel_session` cookie or `Authorization: Bearer <token>` header.

## Authentication
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register Customer or Owner + send Email OTP |
| POST | `/api/auth/login` | Public | Sign in with email & password |
| POST | `/api/auth/logout` | Session | Revoke active session & clear cookie |
| GET | `/api/auth/me` | Optional | Return current authenticated user profile |
| PATCH | `/api/auth/profile` | Auth | Update name, phone, preferred locale (`fr`/`en`/`ar`) |
| POST | `/api/auth/send-email-otp` | Auth | Generate 6-digit Email OTP (HMAC hashed) |
| POST | `/api/auth/verify-email-otp` | Auth | Verify Email OTP (max 5 attempts) |
| POST | `/api/auth/send-phone-otp` | Auth | Generate 6-digit SMS OTP via Twilio Verify |
| POST | `/api/auth/verify-phone-otp` | Auth | Verify SMS OTP |
| POST | `/api/auth/forgot-password` | Public | Request password reset OTP |
| POST | `/api/auth/reset-password` | Public | Reset password & revoke all active sessions |

## Hotels & Rooms
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/hotels` | Public | Search, filter (`city`, `category`, `roomType`, `minPrice`, `maxPrice`, `minRating`, `amenity`, `checkIn`, `checkOut`, `guests`), sort & paginate |
| GET | `/api/hotels/:id` | Public | Hotel details, date-checked room availability & published reviews |
| POST | `/api/hotels` | Owner/Admin | Create hotel (starts as `PENDING_APPROVAL` for Owners) |
| PATCH | `/api/hotels/:id` | Owner/Admin | Update owned hotel |
| DELETE | `/api/hotels/:id` | Owner/Admin | Delete owned hotel & rooms |
| GET | `/api/hotels/:id/rooms` | Public | List rooms for a hotel |
| POST | `/api/hotels/:id/rooms` | Owner/Admin | Create room for owned hotel |
| GET | `/api/rooms/:id` | Public | Room details |
| PATCH | `/api/rooms/:id` | Owner/Admin | Update room |
| DELETE | `/api/rooms/:id` | Owner/Admin | Delete room |

## Bookings & Payments
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/bookings` | Auth | List customer bookings (or all for Admin) |
| GET | `/api/bookings/:id` | Auth | Booking details (Customer, Hotel Owner, or Admin) |
| POST | `/api/bookings` | Auth | Create `PENDING_PAYMENT` booking with server-side availability lock & TND calculation |
| PATCH | `/api/bookings/:id/cancel` | Auth | Cancel booking & trigger refund if paid |
| POST | `/api/payments/create-checkout` | Auth | Create checkout session (`LOCAL_TUNISIA_ADAPTER` or `STRIPE_TEST`) |
| POST | `/api/payments/webhook` | Signed | Verify HMAC webhook signature (`X-SmartHotel-Signature`) idempotently & confirm booking |
| GET | `/api/payments/:id` | Auth | Retrieve payment transaction |
| POST | `/api/payments/:id/refund` | Admin | Issue refund via payment provider |

## Reviews, Owner & Admin
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/reviews` | Public | List published reviews |
| POST | `/api/reviews` | Auth | Create review & recompute hotel rating |
| PATCH | `/api/reviews/:id` | Auth/Admin | Edit or moderate review (`PUBLISHED` / `HIDDEN`) |
| DELETE | `/api/reviews/:id` | Auth/Admin | Delete review |
| GET | `/api/owner/dashboard` | Owner/Admin | Owner hotels, rooms, bookings, payouts, net TND revenue |
| GET | `/api/admin/dashboard` | Admin | GMV, 12% commission, users, hotels, bookings, payments, audit logs |
| PATCH | `/api/admin/hotels/:id/approve` | Admin | Approve pending hotel |
| PATCH | `/api/admin/hotels/:id/reject` | Admin | Reject pending hotel with reason |
| PATCH | `/api/admin/users/:id/status` | Admin | Activate or suspend user |
| GET | `/api/admin/reports` | Admin | City revenue breakdown & audit logs |
