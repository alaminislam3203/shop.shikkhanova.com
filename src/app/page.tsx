import ProductCatalog from "@/components/ProductCatalog";

export default function HomePage() {
  return (
    <main id="home" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Hero / Heading */}
      <section className="my-6 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-12 text-center text-white shadow-sm sm:my-8">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Explore our products
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-blue-100 sm:text-base">
          Find something you love — quality electronics, everyday accessories,
          and comfortable clothing with instant discounts.
        </p>
      </section>

      {/* Product Catalog */}
      <ProductCatalog />

      {/* About Section */}
      <section
        id="about"
        className="mt-16 rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-sm sm:p-8"
      >
        <h2 className="text-2xl font-bold text-gray-900">Why shop with Shikkhanova Shop?</h2>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-gray-600 sm:text-base">
          Shikkhanova Shop brings curated everyday essentials with transparent pricing,
          real-time stock availability, and automatic tiered discounts on every
          order.
        </p>
      </section>
    </main>
  );
}
