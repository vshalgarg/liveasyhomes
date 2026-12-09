import Footer from "@/components/Footer";
import AdminListings from "@/components/admin/AdminListings";

export const metadata = {
  title: "Admin · Listings",
  description: "Manage LiveEasy Homes listings.",
  robots: { index: false, follow: false },
};

export default function AdminPropertiesPage() {
  return (
    <>
      <main id="main-content" className="bg-[#F8F5F1]">
        <section className="pt-10 pb-6 md:pt-14 md:pb-8">
          <div className="container mx-auto px-4 lg:px-8">
            <p className="text-xs sm:text-sm uppercase tracking-[0.2em] text-[#B08B6D] font-medium">
              Secure admin
            </p>
            <h1 className="mt-3 text-3xl sm:text-4xl font-serif text-[#2B2118] leading-snug">
              Listings
            </h1>
            <p className="mt-3 text-gray-600 max-w-xl leading-relaxed">
              Edit a listing, mark it inactive, or delete it. New listings are
              added from the button on this page.
            </p>
          </div>
        </section>
        <section className="pb-16 md:pb-24" aria-label="Admin listings">
          <div className="container mx-auto px-4 lg:px-8 max-w-5xl">
            <AdminListings />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
