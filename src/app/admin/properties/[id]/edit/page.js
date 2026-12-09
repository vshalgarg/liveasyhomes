import Footer from "@/components/Footer";
import AdminEditPropertyGate from "@/components/admin/AdminEditPropertyGate";

export const metadata = {
  title: "Admin · Edit property",
  robots: { index: false, follow: false },
};

export default async function AdminEditPropertyPage({ params }) {
  const { id } = await params;

  return (
    <>
      <main id="main-content" className="bg-[#F8F5F1]">
        <section className="pt-10 pb-6 md:pt-14 md:pb-8">
          <div className="container mx-auto px-4 lg:px-8">
            <p className="text-xs sm:text-sm uppercase tracking-[0.2em] text-[#B08B6D] font-medium">
              Secure admin
            </p>
            <h1 className="mt-3 text-3xl sm:text-4xl font-serif text-[#2B2118]">
              Edit listing
            </h1>
          </div>
        </section>
        <section className="pb-16 md:pb-24">
          <div className="container mx-auto px-4 lg:px-8 max-w-4xl">
            <AdminEditPropertyGate propertyId={id} />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
