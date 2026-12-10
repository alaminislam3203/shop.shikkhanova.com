"use client";

import { useMemo, useState } from "react";
import { Search, ShoppingCart } from "lucide-react";
import {
  getDiscountedPrice,
  getDiscountPercent,
  products,
} from "@/data/products";
import { ProductCategory } from "@/types/product";
import { useCart } from "@/context/CartContext";

type CategoryFilter = "All" | ProductCategory;
type SortOption = "default" | "low" | "high";

export default function ProductCatalog() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>("All");
  const [sortOrder, setSortOrder] = useState<SortOption>("default");
  const { addToCart } = useCart();

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = products.filter((product) => {
      const matchesSearch =
        product.name.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query);
      const matchesCategory =
        selectedCategory === "All" || product.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });

    if (sortOrder === "low") {
      return [...filtered].sort((a, b) => a.price - b.price);
    }
    if (sortOrder === "high") {
      return [...filtered].sort((a, b) => b.price - a.price);
    }
    return filtered;
  }, [searchQuery, selectedCategory, sortOrder]);

  return (
    <section id="products" className="scroll-mt-24">
      {/* Search & Filters */}
      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search products..."
            aria-label="Search products"
            className="w-full rounded-lg border border-gray-300 bg-white py-3 pr-4 pl-10 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value as CategoryFilter)}
          aria-label="Filter by category"
          className="rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
        >
          <option value="All">All categories</option>
          <option value="Electronics">Electronics</option>
          <option value="Accessories">Accessories</option>
          <option value="Clothing">Clothing</option>
        </select>

        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value as SortOption)}
          aria-label="Sort by price"
          className="rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
        >
          <option value="default">Sort by price</option>
          <option value="low">Low to High</option>
          <option value="high">High to Low</option>
        </select>
      </div>

      {/* Product Count */}
      <p className="mb-5 text-sm font-semibold text-gray-700">
        {filteredProducts.length}{" "}
        {filteredProducts.length === 1 ? "product" : "products"} found
      </p>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white py-14 text-center">
          <p className="text-base font-medium text-gray-600">
            No products matched your search.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setSelectedCategory("All");
              setSortOrder("default");
            }}
            className="mt-3 text-sm font-semibold text-blue-600 hover:underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => {
            const discountPercent = getDiscountPercent(product.price);
            const discountedPrice = getDiscountedPrice(product.price);
            const inStock = product.stock > 0;

            return (
              <article
                key={product.id}
                className="flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="relative h-52 w-full bg-gray-50">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute top-3 left-3 rounded-full bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white">
                    {discountPercent}% OFF
                  </span>
                  <span
                    className={`absolute top-3 right-3 rounded-full px-2.5 py-1 text-xs font-semibold ${
                      inStock
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-rose-100 text-rose-700"
                    }`}
                  >
                    {inStock ? `In Stock (${product.stock})` : "Out of Stock"}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <span className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                    {product.category}
                  </span>
                  <h3 className="mt-1.5 text-lg font-bold text-gray-900">
                    {product.name}
                  </h3>
                  <p className="mt-1.5 flex-1 text-sm text-gray-600">
                    {product.description}
                  </p>

                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="text-xl font-bold text-blue-600">
                      ৳{discountedPrice.toLocaleString()}
                    </span>
                    <span className="text-sm text-gray-400 line-through">
                      ৳{product.price.toLocaleString()}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={!inStock}
                    onClick={addToCart}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500"
                  >
                    <ShoppingCart className="h-4 w-4" />
                    <span>{inStock ? "Add to Cart" : "Out of Stock"}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
