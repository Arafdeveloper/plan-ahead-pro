export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-background p-8 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Privacy Policy</h1>
      <p className="text-muted-foreground mb-4">Last updated: April 9, 2026</p>

      <section className="space-y-4 text-foreground/90">
        <h2 className="text-xl font-semibold mt-6">1. Information We Collect</h2>
        <p>We collect information you provide directly, such as your name, email address, and any messages you send through connected social media platforms (e.g., Facebook Messenger). We also collect usage data such as page views and interactions within the application.</p>

        <h2 className="text-xl font-semibold mt-6">2. How We Use Your Information</h2>
        <p>We use collected information to provide and improve our services, manage your ad campaigns and social media interactions, generate analytics and insights, and communicate with you about your account.</p>

        <h2 className="text-xl font-semibold mt-6">3. Facebook & Meta Data</h2>
        <p>When you connect your Facebook account, we access your ad accounts, pages, and messaging data solely to provide campaign management and lead tracking features. We do not sell this data to third parties.</p>

        <h2 className="text-xl font-semibold mt-6">4. Data Storage & Security</h2>
        <p>Your data is stored securely using Supabase with row-level security policies. We implement industry-standard security measures to protect your personal information.</p>

        <h2 className="text-xl font-semibold mt-6">5. Data Sharing</h2>
        <p>We do not sell, trade, or otherwise transfer your personal information to third parties. Data is only shared with service providers necessary to operate our platform.</p>

        <h2 className="text-xl font-semibold mt-6">6. Your Rights</h2>
        <p>You may request access to, correction of, or deletion of your personal data at any time by contacting us.</p>

        <h2 className="text-xl font-semibold mt-6">7. Data Deletion</h2>
        <p>You can request deletion of your data by contacting us. Upon request, we will delete all personal data associated with your account within 30 days.</p>

        <h2 className="text-xl font-semibold mt-6">8. Contact</h2>
        <p>For questions about this privacy policy, please contact us through the application.</p>
      </section>
    </div>
  );
}
