import { z } from 'zod';

const CATEGORIES = ['electronics', 'fashion', 'food', 'book'];

const strictObjectError = {
  error: (iss) =>
    iss.code === 'unrecognized_keys'
      ? 'Trường không hợp lệ'
      : 'Dữ liệu phải là đối tượng JSON',
};

export const createProductSchema = z.strictObject(
  {
    name: z
      .string({
        error: (iss) =>
          iss.input === undefined
            ? 'Tên sản phẩm là bắt buộc'
            : 'Tên sản phẩm phải là chuỗi',
      })
      .trim()
      .min(3, { error: 'Tên sản phẩm phải từ 3 đến 100 ký tự' })
      .max(100, { error: 'Tên sản phẩm phải từ 3 đến 100 ký tự' }),
    price: z
      .number({ error: 'Giá phải là số' })
      .int({ error: 'Giá phải là số nguyên dương' })
      .positive({ error: 'Giá phải là số nguyên dương' })
      .max(1_000_000_000, { error: 'Giá không được vượt quá 1.000.000.000' }),
    category: z.enum(CATEGORIES, {
      error: 'Danh mục phải là electronics, fashion, food hoặc book',
    }),
    stock: z
      .number({ error: 'Tồn kho phải là số' })
      .int({ error: 'Tồn kho phải là số nguyên không âm' })
      .min(0, { error: 'Tồn kho phải là số nguyên không âm' }),
    description: z
      .string({ error: 'Mô tả phải là chuỗi' })
      .trim()
      .max(500, { error: 'Mô tả tối đa 500 ký tự' })
      .optional(),
  },
  strictObjectError
);

export const updateProductSchema = createProductSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    error: 'Cần gửi ít nhất một trường để cập nhật',
  });

export const productIdSchema = z.object({
  id: z.coerce
    .number({ error: 'id phải là số nguyên dương' })
    .int({ error: 'id phải là số nguyên dương' })
    .positive({ error: 'id phải là số nguyên dương' }),
});

export const listProductQuerySchema = z
  .object({
    page: z.coerce
      .number({ error: 'page phải là số nguyên từ 1 trở lên' })
      .int({ error: 'page phải là số nguyên từ 1 trở lên' })
      .min(1, { error: 'page phải là số nguyên từ 1 trở lên' })
      .default(1),
    limit: z.coerce
      .number({ error: 'limit phải là số nguyên từ 1 đến 50' })
      .int({ error: 'limit phải là số nguyên từ 1 đến 50' })
      .min(1, { error: 'limit phải là số nguyên từ 1 đến 50' })
      .max(50, { error: 'limit phải là số nguyên từ 1 đến 50' })
      .default(10),
    search: z
      .string({ error: 'search phải là chuỗi' })
      .trim()
      .max(50, { error: 'search tối đa 50 ký tự' })
      .optional(),
    category: z
      .enum(CATEGORIES, {
        error: 'Danh mục phải là electronics, fashion, food hoặc book',
      })
      .optional(),
    minPrice: z.coerce
      .number({ error: 'minPrice phải là số không âm' })
      .min(0, { error: 'minPrice phải là số không âm' })
      .optional(),
    maxPrice: z.coerce
      .number({ error: 'maxPrice phải là số không âm' })
      .min(0, { error: 'maxPrice phải là số không âm' })
      .optional(),
  })
  .refine(
    (data) =>
      data.minPrice === undefined ||
      data.maxPrice === undefined ||
      data.minPrice <= data.maxPrice,
    {
      error: 'minPrice không được lớn hơn maxPrice',
      path: ['minPrice'],
    }
  );
