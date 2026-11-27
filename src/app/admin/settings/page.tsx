import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { emailConfigured } from "@/lib/email";
import { Area, Card, Check, PageTitle, Text } from "@/components/admin/fields";
import { AdminForm } from "@/components/admin/admin-form";
import { saveSettings } from "../actions";

export const metadata = { title: "Settings" };

export default async function SettingsAdmin() {
  await requireAdmin("settings");
  const s = await getSettings();
  return (
    <div>
      <PageTitle title="Settings" />
      <AdminForm action={saveSettings} submitLabel="Save settings" buttonClass="btn btn-primary">
        <div className="space-y-6">
          <Card title="WhatsApp ordering">
            <p className="mb-4 text-xs leading-relaxed text-ash">
              Customers place their order on the site, then send it to this WhatsApp number. Reply with payment details (DuitNow QR or bank transfer), and once the money is in
              your account, record the payment in Admin → Orders.
            </p>
            <div className="grid gap-3 md:grid-cols-2">
              <Text label="WhatsApp number (with country code, digits only)" name="whatsappNumber" defaultValue={s.whatsappNumber} placeholder="60123456789" hint="Orders are sent here. Also shown as a contact link on product and contact pages." />
              <Text label="Hold unpaid orders for (hours)" name="whatsappHoldHours" type="number" min={1} max={168} defaultValue={s.whatsappHoldHours} hint="Stock stays reserved while you wait for payment. After this, unpaid orders are cancelled and stock is released." />
              <Area label="Instructions shown after an order is placed" name="paymentInstructions" defaultValue={s.paymentInstructions} rows={3} className="md:col-span-2" hint="Don't put bank account numbers here — send them on WhatsApp after you've checked the order." />
            </div>
          </Card>

          <Card title="Business details">
            <p className="mb-4 text-xs text-ash">Shown in the footer and on the contact page.</p>
            <div className="grid gap-3 md:grid-cols-2">
              <Text label="Brand name" name="businessName" defaultValue={s.businessName} />
              <Area label="Business address" name="businessAddress" defaultValue={s.businessAddress} rows={2} className="md:col-span-2" />
            </div>
          </Card>

          <Card title="Customer support">
            <div className="grid gap-3 md:grid-cols-3">
              <Text label="Support email" name="supportEmail" type="email" defaultValue={s.supportEmail} hint="Contact form messages are also emailed here." />
              <Text label="Support phone" name="supportPhone" defaultValue={s.supportPhone} />
              <Text label="Support hours" name="supportHours" defaultValue={s.supportHours} />
            </div>
            <p className={`mt-4 text-xs ${emailConfigured() ? "text-ok" : "text-oxblood-hi"}`}>
              {emailConfigured() ? "Email sending is configured." : "Email sending isn't configured: emails are written to the server log. Add SMTP settings to .env (see docs/LAUNCH.md)."}
            </p>
          </Card>

          <Card title="Social">
            <div className="grid gap-3 md:grid-cols-2">
              <Text label="Instagram URL" name="instagramUrl" defaultValue={s.instagramUrl} placeholder="https://instagram.com/…" />
              <Text label="Instagram handle" name="instagramHandle" defaultValue={s.instagramHandle} placeholder="ghostphergear" />
              <Text label="TikTok URL" name="tiktokUrl" defaultValue={s.tiktokUrl} placeholder="https://tiktok.com/@…" />
              <Text label="Facebook URL" name="facebookUrl" defaultValue={s.facebookUrl} placeholder="https://facebook.com/…" />
            </div>
          </Card>

          <Card title="Launch checklist">
            <p className="mb-4 text-xs text-ash">Tick each item once it's done. Unticked items stay on the admin overview.</p>
            <div className="grid gap-3 md:grid-cols-2">
              <Check label="Product price confirmed" name="launch_priceConfirmed" defaultChecked={s.launch.priceConfirmed} />
              <Check label="Real stock counts entered" name="launch_stockConfirmed" defaultChecked={s.launch.stockConfirmed} />
              <Check label="Shipping rates match my courier" name="launch_shippingRatesConfirmed" defaultChecked={s.launch.shippingRatesConfirmed} />
              <Check label="Policies reviewed" name="launch_policiesReviewed" defaultChecked={s.launch.policiesReviewed} />
              <Check label="Business details complete" name="launch_businessDetailsComplete" defaultChecked={s.launch.businessDetailsComplete} />
            </div>
          </Card>
        </div>
      </AdminForm>
    </div>
  );
}
