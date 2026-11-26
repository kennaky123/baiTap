const products = [
  {
    id: 1,
    name: 'iPhone 15',
    price: 22990000,
    category: 'electronics',
    stock: 15,
    description: 'Điện thoại Apple iPhone 15 128GB chính hãng',
    createdAt: '2026-01-10T08:00:00.000Z',
  },
  {
    id: 2,
    name: 'Áo thun Cotton Basic',
    price: 250000,
    category: 'fashion',
    stock: 50,
    description: 'Áo thun nam nữ chất liệu 100% cotton thoáng mát',
    createdAt: '2026-01-12T09:30:00.000Z',
  },
  {
    id: 3,
    name: 'Cà phê Arabica Đà Lạt',
    price: 180000,
    category: 'food',
    stock: 30,
    description: 'Cà phê rang mộc nguyên chất 500g',
    createdAt: '2026-01-15T10:15:00.000Z',
  },
];

let nextId = products.length + 1;

export const findAll = () => [...products];

export const findById = (id) => products.find((item) => item.id === id) ?? null;

export const create = (data) => {
  const newProduct = {
    id: nextId++,
    ...data,
    createdAt: new Date().toISOString(),
  };
  products.push(newProduct);
  return newProduct;
};

export const update = (id, data) => {
  const index = products.findIndex((item) => item.id === id);
  if (index === -1) return null;

  products[index] = {
    ...products[index],
    ...data,
  };
  return products[index];
};

export const remove = (id) => {
  const index = products.findIndex((item) => item.id === id);
  if (index === -1) return null;

  const [deleted] = products.splice(index, 1);
  return deleted;
};
