export type ProductCategory = "Electronics" | "Accessories" | "Clothing";

export interface Product {
  id: number;
  name: string;
  category: ProductCategory;
  price: number;
  stock: number;
  description: string;
  image: string;
}
