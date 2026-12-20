# Pay & Play

Pay & Play offers hourly GTA VI sessions on one PS5. The Next.js app serves the [homepage](http://localhost:3000), [slot picker](http://localhost:3000/book), and [host dashboard](http://localhost:3000/admin). The server uses Supabase Postgres. The host checks payments and runs the stream manually.

## Local preview

1. Install dependencies with `npm ci`. On Windows PowerShell, use `npm.cmd` if script execution is disabled.
2. Copy `.env.example` to `.env.local`. Set `ADMIN_PASSWORD` to a long, random secret for the dashboard. Leaving it empty disables admin access.
3. Run `npm run dev` and use the local URL printed by Next.js. For a different port, run `npm run dev -- --port 3146`.

With both Supabase variables blank, development mode uses temporary, in-memory bookings marked **Demo**. Use fictitious customer details and any unused 12-digit test reference. No payment link or QR is created. Restarting the process clears the demo. The production build disables this fallback.

## Connect the service

1. Apply [supabase/schema.sql](supabase/schema.sql) in the Supabase SQL editor before starting the updated app. It creates the tables for a new installation or updates the original schema in place. It replaces the five-argument reservation function with a version that verifies the displayed price.
2. Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `ADMIN_PASSWORD` as server secrets locally and in your hosting environment. Keep the service key private. Run `npm run build` and `npm start` to test production locally.
3. Open `/admin` over HTTPS in production. Under **Settings**, set the UPI ID, support email and WhatsApp number including the country code. A blank or original placeholder UPI ID disables new bookings. Leave the optional QR URL empty for an amount-specific QR generated on the customer’s device. A custom image must be hosted on HTTPS and kept in sync with the recipient account.
4. Configure the hourly rate, booking window, hold time and availability. Enter the private streaming address and any instructions for the host to share. Never enter PSN credentials.
5. Test the separate PS5-to-streaming-PC setup, controller input and Moonlight pairing before accepting bookings. The site does not control the console or Sunshine. The [official Moonlight setup guide](https://github.com/moonlight-stream/moonlight-docs/wiki/Setup-Guide) explains PC hosting and client pairing.

## Session workflow

- All times are IST. The window includes today. A booking consists of consecutive whole hours on the same calendar day. Any positive buffer up to 60 minutes leaves one whole slot between customers.
- Reservation and slot insertion run in one database transaction. The primary key on the slot time prevents a second booking for that hour. An unpaid hold expires at the earlier of the configured deadline or the session start. The next availability check, reservation or admin refresh releases expired rows.
- Customers should keep the checkout tab open to see updates. Its booking summary survives a reload in that tab. A submitted UTR changes the status to **Verification pending** and keeps the hours held for review.
- Verify the recipient, amount and UTR independently in the bank or UPI app. Then use **Confirm payment & booking**. Reject or cancel to release the hours. Only the host can approve. The customer can refresh the status or wait for automatic polling.
- For a confirmed booking, use the dashboard’s email and WhatsApp links to review and send the connection details 10–15 minutes before the session. End the stream manually and mark the booking completed.

## Visual assets

The homepage and setup walkthrough use the supplied [GTA VI JPG artwork](public/images). The site uses a custom Pay & Play mark and locally served Inter from Fontsource.
