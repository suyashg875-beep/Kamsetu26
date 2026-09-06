# KamSetu Home Connect

Build a complete mobile-first web application called "KamSetu".

KamSetu is a local home-service platform for Dhule, Maharashtra.

IMPORTANT:
This is a real application, not a static UI demo.

For now, create the frontend structure and prepare it to connect to Supabase later.

Do NOT create fake backend functionality.
Do NOT use fake provider data in the final application.
Do NOT create a new database.

APP NAME:
KamSetu

LOCATION:
Dhule, Maharashtra

CUSTOMER FLOW:

Home
→ Sign Up / Login
→ Customer Dashboard
→ Select Service
→ Select Problem
→ See Matching Service Providers
→ Provider Details
→ Call Provider
→ Request Service
→ Payment Method
→ My Requests

MAIN SERVICES:

Plumbing

AC Repairing

Fan Repairing

Electricity Issue

Cooler Repairing

PLUMBING PROBLEMS:

Tap Leakage

Pipe Cleaning

Pipe Leakage

Toilet Issue

Drainage Cleaning

Sewage Problem

AC PROBLEMS:

AC Repairing

AC Not Cooling

AC Water Leakage

AC Not Turning On

AC Cleaning

AC Unusual Noise

FAN PROBLEMS:

Fan Repairing

Fan Not Working

Fan Making Noise

Fan Slow Speed

Regulator Issue

ELECTRICITY PROBLEMS:

Power Failure

Switch or Socket Problem

Wiring Problem

MCB or Breaker Problem

Light Connection

COOLER PROBLEMS:

Cooler Repairing

Cooler Not Starting

Water Pump Problem

Cooler Fan Problem

Water Leakage

Cooling Problem

CUSTOMER SIGNUP FIELDS:

Full Name

Mobile Number

Email

Password

Address

City

Pincode

Use Dhule as the default city.

PROVIDER CARD SHOULD SHOW:

Provider name

Profession

Area

City

Experience

Availability

Approximate charge

Rating

Verified status

Call Provider button

Request Service button

IMPORTANT UI REQUIREMENTS:

Clean professional design

Mobile-first

Responsive on desktop and mobile

Simple navigation

Large readable buttons

Clear service cards

Indian local-service marketplace style

Use INR ₹ for prices

Use Dhule as the default city

Use clear loading states

Use clear error messages

Use empty states when no providers are found

DATABASE PREPARATION:

The existing Supabase database will contain these tables:

profiles
service_categories
service_problems
service_providers
provider_services
service_requests

Do NOT create another database.

Do NOT invent additional provider records.

The application should be structured so that service categories, problems, providers and requests can later be fetched from the existing Supabase database.

AUTHENTICATION:

Prepare the application for Supabase email/password authentication.

The final authentication flow must be:

Sign Up
→ Supabase Auth
→ profiles table
→ Customer Dashboard

Login
→ Supabase Auth
→ Customer Dashboard

LOGOUT:

Provide a logout button.

After logout, return the customer to the login page.

IMPORTANT:

Do not use hard-coded provider information as the source of truth.

Do not create fake login authentication.

Do not store passwords in the profiles table.

Build the frontend cleanly with reusable components.

After building the frontend, do not add fake data just to make the UI appear functional.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/4c45d6ef-ce33-41ff-9dd2-f51af482911f).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
