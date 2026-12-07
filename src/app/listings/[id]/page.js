import Footer from "@/components/Footer";
import ListingDetailPage from "@/components/listings/ListingDetailPage";
import ListingDetailResolver from "@/components/listings/ListingDetailResolver";
import PropertyDetailJsonLd from "@/components/listings/PropertyDetailJsonLd";
import { BreadcrumbJsonLd } from "@/components/JsonLd";
import {
  getAllPropertyIds,
  getPropertyById,
  getSimilarProperties,
} from "@/data/properties";
import { getProperty } from "@/lib/api/properties";
import { pageKeywords, siteConfig } from "@/lib/site";
import { richTextToPlain } from "@/lib/richText";

// API listings change often; avoid static 500s from stale image host rules at build time.
export const dynamic = "force-dynamic";
export const dynamicParams = true;

export async function generateStaticParams() {
  return getAllPropertyIds().map((id) => ({ id }));
}

async function resolveProperty(id) {
  const staticProperty = getPropertyById(id);
  if (staticProperty) return { property: staticProperty, fromApi: false };

  try {
    const property = await getProperty(id);
    if (!property?.id) return { property: null, fromApi: true };
    return { property, fromApi: true };
  } catch {
    return { property: null, fromApi: true };
  }
}

function buildMeta(property) {
  try {
    const plainDescription = richTextToPlain(property.description);
    const title = `${property.title || "Property"} — ${property.location || "Delhi NCR"}`;
    const description = `${property.beds ?? "—"} bed, ${property.baths ?? "—"} bath ${
      property.propertyType?.toLowerCase() ?? "home"
    } for rent in ${property.location || "Delhi NCR"}. ₹${property.price ?? "—"}/month.${
      plainDescription ? ` ${plainDescription.slice(0, 140)}` : ""
    }`;
    const images = Array.isArray(property.images)
      ? property.images.filter(Boolean)
      : property.image
        ? [property.image]
        : [];

    return {
      title,
      description,
      keywords: pageKeywords(
        `${property.title || "Home"} for rent`,
        `${property.floorPlan || `${property.beds || ""} BHK`} rent ${property.city || ""}`,
        `apartment ${property.city || ""}`,
        property.location,
        `rent in ${property.city || ""}`,
        "verified rental Delhi NCR"
      ),
      alternates: {
        canonical: `/listings/${property.id}`,
      },
      openGraph: {
        title: `${title} | ${siteConfig.name}`,
        description,
        url: `/listings/${property.id}`,
        type: "website",
        images: images[0]
          ? [{ url: images[0], width: 1200, height: 630, alt: title }]
          : [{ url: siteConfig.ogImage, width: 1200, height: 630, alt: title }],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: images[0] ? [images[0]] : [siteConfig.ogImage],
      },
    };
  } catch {
    return {
      title: "Property listing",
      description: `View this rental on ${siteConfig.name}.`,
    };
  }
}

export async function generateMetadata({ params }) {
  try {
    const { id } = await params;
    const { property } = await resolveProperty(id);

    if (!property) {
      return {
        title: "Property not found",
        description: `This listing could not be found on ${siteConfig.name}. Browse verified rentals in Delhi and Faridabad.`,
        robots: { index: false, follow: true },
      };
    }

    return buildMeta(property);
  } catch {
    return {
      title: "Property listing",
      description: `View rentals on ${siteConfig.name}.`,
    };
  }
}

export default async function PropertyDetailRoute({ params }) {
  try {
    const { id } = await params;
    const { property, fromApi } = await resolveProperty(id);

    if (property && !fromApi) {
      const similarProperties = getSimilarProperties(id, 3);

      return (
        <>
          <PropertyDetailJsonLd property={property} />
          <BreadcrumbJsonLd
            items={[
              { name: "Home", href: "/home" },
              { name: "Properties", href: "/listings" },
              { name: property.title, href: `/listings/${property.id}` },
            ]}
          />
          <main id="main-content">
            <ListingDetailPage
              property={property}
              similarProperties={similarProperties}
            />
          </main>
          <Footer />
        </>
      );
    }

    // API listings: client resolver (+ JSON-LD when SSR fetch succeeded)
    return (
      <>
        {property && <PropertyDetailJsonLd property={property} />}
        {property && (
          <BreadcrumbJsonLd
            items={[
              { name: "Home", href: "/home" },
              { name: "Properties", href: "/listings" },
              { name: property.title || "Property", href: `/listings/${property.id}` },
            ]}
          />
        )}
        <main id="main-content">
          <ListingDetailResolver id={id} initialProperty={property} />
        </main>
        <Footer />
      </>
    );
  } catch {
    const { id } = await params;
    return (
      <>
        <main id="main-content">
          <ListingDetailResolver id={id} initialProperty={null} />
        </main>
        <Footer />
      </>
    );
  }
}
