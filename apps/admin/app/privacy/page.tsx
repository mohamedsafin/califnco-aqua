// Public privacy policy, required by Meta for the Instagram automation app and useful for the Play-style APK.
export const metadata = { title: "Privacy Policy · Califnco Aqua" };

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12 text-slate-800">
      <h1 className="text-3xl font-bold">Privacy Policy</h1>
      <p className="mt-2 text-sm text-slate-500">Califnco Aqua (demo store) · Last updated 26 December 2026</p>

      <section className="mt-8 space-y-3">
        <h2 className="text-xl font-semibold">What we collect</h2>
        <p>
          When you create an account in the Califnco Aqua app we store your name, email, phone number and delivery
          address, plus your orders and service requests. Dealers also provide a business name and optional GSTIN.
        </p>
      </section>

      <section className="mt-6 space-y-3">
        <h2 className="text-xl font-semibold">How we use it</h2>
        <p>
          Only to process orders and service bookings, and to send order updates by push notification, email and SMS.
          Payments are handled by Razorpay (test mode); we never see or store card details.
        </p>
      </section>

      <section className="mt-6 space-y-3">
        <h2 className="text-xl font-semibold">Social media automation</h2>
        <p>
          Our automation publishes one product post per day to our own Instagram account and WhatsApp Status. It does
          not read, collect or store data about other Instagram or WhatsApp users.
        </p>
      </section>

      <section className="mt-6 space-y-3">
        <h2 className="text-xl font-semibold">Storage and deletion</h2>
        <p>
          Data is stored in Google Firebase. To delete your account and data, email the store owner using the contact
          address listed on our Instagram profile and we will remove it within 7 days.
        </p>
      </section>
    </main>
  );
}
