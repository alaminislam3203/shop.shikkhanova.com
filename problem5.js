const products = [
  {
    id: 1,
    name: 'Wireless Headphones',
    category: 'Electronics',
    price: 2500,
    stock: 10,
  },
  {
    id: 2,
    name: 'Classic Backpack',
    category: 'Accessories',
    price: 1500,
    stock: 5,
  },
  {
    id: 3,
    name: 'Cotton T-Shirt',
    category: 'Clothing',
    price: 650,
    stock: 20,
  },
  {
    id: 4,
    name: 'Smart Watch',
    category: 'Electronics',
    price: 3200,
    stock: 0,
  },
  { id: 5, name: 'Running Shoes', category: 'Clothing', price: 2200, stock: 8 },
  {
    id: 6,
    name: 'Classic Sunglasses',
    category: 'Accessories',
    price: 850,
    stock: 0,
  },
];

// 05. Find the most expensive product (10 marks)

let mostExpensiveProduct = products[0];

for (let i = 1; i < products.length; i++) {
  if (products[i].price > mostExpensiveProduct.price) {
    mostExpensiveProduct = products[i];
  }
}
console.log(
  'Most Expensive Product:',
  mostExpensiveProduct.name,
  `(${mostExpensiveProduct.price} BDT)`,
);
