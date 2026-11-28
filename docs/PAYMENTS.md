# Pre-orders (WhatsApp)

Nothing is bought on the website. It's a catalogue with pre-orders by WhatsApp.

## What the customer does

1. Opens a product, picks a size and quantity (the size guide is on the page).
2. Taps **Pre-order on WhatsApp**. WhatsApp opens to your number with the pre-order written out: product, colour, size, quantity, price and a link to the product.
3. Sends the message.

Shipping prices are shown on the product page (set in `src/lib/store-config.ts`).

## What you do

1. Reply on WhatsApp: confirm the size, the shipping cost for their country, the expected ship date, and your payment details (DuitNow QR or bank transfer).
2. Check the money has arrived before confirming. A screenshot is not proof of payment.
3. Ship and send the tracking number on WhatsApp.

Keep track of pre-orders in your WhatsApp chats (labels in WhatsApp Business help). The website doesn't save anything.

## Settings

Everything is in `src/lib/store-config.ts`: the WhatsApp number (digits with country code, e.g. `60123456789`), price, stock per size, photos and shipping prices.
