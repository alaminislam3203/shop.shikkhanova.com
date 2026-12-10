import { Product } from "@/types/product";

export const products: Product[] = [
  {
    id: 1,
    name: "Wireless Headphones",
    category: "Electronics",
    price: 2500,
    stock: 10,
    description: "Crisp stereo sound with 30-hour battery life and active noise isolation.",
    image: "/products/wireless-headphones.svg",
  },
  {
    id: 2,
    name: "Classic Backpack",
    category: "Accessories",
    price: 1500,
    stock: 5,
    description: "Water-resistant everyday backpack with padded laptop compartment.",
    image: "/products/classic-backpack.svg",
  },
  {
    id: 3,
    name: "Cotton T-Shirt",
    category: "Clothing",
    price: 650,
    stock: 20,
    description: "100% combed breathable cotton tee with a comfortable regular fit.",
    image: "/products/cotton-tshirt.svg",
  },
  {
    id: 4,
    name: "Smart Watch",
    category: "Electronics",
    price: 3200,
    stock: 0,
    description: "AMOLED fitness tracker with heart-rate monitor and smart notifications.",
    image: "/products/smart-watch.svg",
  },
  {
    id: 5,
    name: "Running Shoes",
    category: "Clothing",
    price: 2200,
    stock: 8,
    description: "Lightweight cushioned running shoes built for daily road training.",
    image: "/products/running-shoes.svg",
  },
  {
    id: 6,
    name: "Classic Sunglasses",
    category: "Accessories",
    price: 850,
    stock: 0,
    description: "UV400 polarized lenses in a timeless lightweight matte frame.",
    image: "/products/classic-sunglasses.svg",
  },
];

export function getDiscountPercent(price: number): number {
  if (price >= 2000) return 15;
  if (price >= 1000) return 10;
  return 5;
}

export function getDiscountedPrice(price: number): number {
  const discount = getDiscountPercent(price);
  return Math.round(price - (price * discount) / 100);
}
