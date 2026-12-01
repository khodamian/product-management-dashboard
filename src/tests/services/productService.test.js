
import {
    describe,
    it,
    expect,
    beforeEach,
} from 'vitest';

import { mockProducts } from '../../mock/products';
import { mockProductImages } from '../../mock/productImages';
// import { mockCategories } from '../../mock/categories';
// import { mockUsers } from '../../mock/users';

import {
    getProducts,
    getProductById,
    getProductsByCategoryId,
    createProduct,
    updateProduct,
    deleteProduct,
    addProductImage,
    deleteProductImage,
    setPrimaryProductImage,
} from '../../services/productService';

// ذخیره نسخه اولیه داده‌ها
const initialProducts = structuredClone(mockProducts);
const initialProductImages = structuredClone(mockProductImages);

// بازگرداندن داده‌ها به وضعیت اولیه قبل از هر تست
beforeEach(() => {
    mockProducts.splice(
        0,
        mockProducts.length,
        ...structuredClone(initialProducts),
    );

    mockProductImages.splice(
        0,
        mockProductImages.length,
        ...structuredClone(initialProductImages),
    );
});

// اطلاعات معتبر برای ایجاد محصول
const validProductPayload = {
    name: 'Test Product',
    code: 'TEST-001',
    description: 'Test Description',
    categoryId: 1,
    price: 1000000,
    stockQuantity: 10,
};

const validActorId = 1;

// ==================================================
// Get Products
// ==================================================

describe('getProducts', () => {
    it('باید فهرست محصولات را دریافت کند', async () => {
        const result = await getProducts();

        expect(result.success).toBe(true);
        expect(result.data).toHaveLength(10);
        expect(result.meta.total).toBe(mockProducts.length);
        expect(result.meta.page).toBe(1);
        expect(result.meta.pageSize).toBe(10);
        expect(result.data[0]).toHaveProperty('images');
    });

    it('باید اطلاعات صفحه‌بندی را برگرداند', async () => {
        const result = await getProducts({
            page: 1,
            pageSize: 5,
        });

        expect(result.data).toHaveLength(5);
        expect(result.meta).toMatchObject({
            total: 12,
            page: 1,
            pageSize: 5,
            totalPages: 3,
        });
    });

    it('باید صفحه دوم را به‌درستی دریافت کند', async () => {
        const result = await getProducts({
            page: 2,
            pageSize: 5,
        });

        expect(result.data).toHaveLength(5);
        expect(result.meta.page).toBe(2);
    });

    it('باید محصول را بر اساس نام جست‌وجو کند', async () => {
        const result = await getProducts({
            search: 'MacBook',
        });

        expect(result.data).toHaveLength(1);
        expect(result.data[0].name).toBe('MacBook Pro 14');
    });

    it('باید جست‌وجو را بدون حساسیت به حروف بزرگ و کوچک انجام دهد', async () => {
        const result = await getProducts({
            search: 'macbook',
        });

        expect(result.data).toHaveLength(1);
    });

    it('باید محصول را بر اساس کد جست‌وجو کند', async () => {
        const result = await getProducts({
            search: 'LAP-001',
        });

        expect(result.data).toHaveLength(1);
        expect(result.data[0].code).toBe('LAP-001');
    });

    it('باید محصول را بر اساس توضیحات جست‌وجو کند', async () => {
        const result = await getProducts({
            search: 'اپل',
        });

        expect(result.data.length).toBeGreaterThan(0);
    });

    it('باید جست‌وجوی نامعتبر را رد کند', async () => {
        await expect(
            getProducts({ search: 123 }),
        ).rejects.toMatchObject({
            code: 'INVALID_SEARCH',
        });
    });

    it('باید محصولات را بر اساس دسته‌بندی فیلتر کند', async () => {
        const result = await getProducts({
            categoryId: 1,
        });

        expect(result.data.length).toBe(3);

        expect(
            result.data.every(
                (product) => product.categoryId === 1,
            ),
        ).toBe(true);
    });

    it('باید دسته‌بندی ناموجود را رد کند', async () => {
        await expect(
            getProducts({ categoryId: 999999 }),
        ).rejects.toMatchObject({
            code: 'CATEGORY_NOT_FOUND',
        });
    });

    it('باید حداقل قیمت را اعمال کند', async () => {
        const result = await getProducts({
            minPrice: 100000000,
        });

        expect(
            result.data.every(
                (product) => product.price >= 100000000,
            ),
        ).toBe(true);
    });

    it('باید حداکثر قیمت را اعمال کند', async () => {
        const result = await getProducts({
            maxPrice: 10000000,
        });

        expect(
            result.data.every(
                (product) => product.price <= 10000000,
            ),
        ).toBe(true);
    });

    it('باید بازه قیمت نامعتبر را رد کند', async () => {
        await expect(
            getProducts({
                minPrice: 10000000,
                maxPrice: 5000000,
            }),
        ).rejects.toMatchObject({
            code: 'INVALID_PRICE_RANGE',
        });
    });

    it('باید محصولات دارای موجودی را فیلتر کند', async () => {
        mockProducts[0].stockQuantity = 0;

        const result = await getProducts({
            inStock: true,
        });

        expect(
            result.data.every(
                (product) => product.stockQuantity > 0,
            ),
        ).toBe(true);
    });

    it('باید محصولات بدون موجودی را فیلتر کند', async () => {
        mockProducts[0].stockQuantity = 0;

        const result = await getProducts({
            inStock: false,
        });

        expect(result.data).toHaveLength(1);
        expect(result.data[0].stockQuantity).toBe(0);
    });

    it('باید فیلتر موجودی نامعتبر را رد کند', async () => {
        await expect(
            getProducts({ inStock: 'true' }),
        ).rejects.toMatchObject({
            code: 'INVALID_STOCK_FILTER',
        });
    });

    it('باید محصولات را به‌صورت صعودی مرتب کند', async () => {
        const result = await getProducts({
            sortBy: 'price',
            sortOrder: 'asc',
            pageSize: 20,
        });

        const prices = result.data.map(
            (product) => product.price,
        );

        expect(prices).toEqual(
            [...prices].sort((a, b) => a - b),
        );
    });

    it('باید محصولات را به‌صورت نزولی مرتب کند', async () => {
        const result = await getProducts({
            sortBy: 'price',
            sortOrder: 'desc',
            pageSize: 20,
        });

        const prices = result.data.map(
            (product) => product.price,
        );

        expect(prices).toEqual(
            [...prices].sort((a, b) => b - a),
        );
    });

    it('باید در صورت دریافت sortBy نامعتبر، بدون مرتب‌سازی اختصاصی ادامه دهد', async () => {
        const result = await getProducts({
            sortBy: 'invalidField',
            pageSize: 20,
        });

        expect(result.success).toBe(true);
        expect(result.data).toHaveLength(12);
    });

    it('نباید اطلاعات Mock را هنگام دریافت محصولات تغییر دهد', async () => {
        const productsBefore = structuredClone(mockProducts);
        const imagesBefore = structuredClone(mockProductImages);

        await getProducts();

        expect(mockProducts).toEqual(productsBefore);
        expect(mockProductImages).toEqual(imagesBefore);
    });
});

// ==================================================
// Get Product By ID
// ==================================================

describe('getProductById', () => {
    it('باید محصول را با شناسه دریافت کند', async () => {
        const result = await getProductById(1);

        expect(result.success).toBe(true);
        expect(result.data.id).toBe(1);
        expect(result.data.name).toBe('MacBook Pro 14');
        expect(result.data.images).toHaveLength(2);
    });

    it('باید شناسه نامعتبر را رد کند', async () => {
        await expect(
            getProductById(0),
        ).rejects.toMatchObject({
            code: 'INVALID_PRODUCT_ID',
        });
    });

    it('باید محصول ناموجود را رد کند', async () => {
        await expect(
            getProductById(999999),
        ).rejects.toMatchObject({
            code: 'PRODUCT_NOT_FOUND',
        });
    });
});

// ==================================================
// Get Products By Category ID
// ==================================================

describe('getProductsByCategoryId', () => {
    it('باید محصولات دسته‌بندی مشخص را دریافت کند', async () => {
        const result = await getProductsByCategoryId(1);

        expect(result.success).toBe(true);
        expect(result.data).toHaveLength(3);

        expect(
            result.data.every(
                (product) => product.categoryId === 1,
            ),
        ).toBe(true);
    });

    it('باید گزینه‌های جست‌وجو و صفحه‌بندی را اعمال کند', async () => {
        const result = await getProductsByCategoryId(1, {
            search: 'MacBook',
            page: 1,
            pageSize: 5,
        });

        expect(result.data).toHaveLength(1);
        expect(result.data[0].name).toBe('MacBook Pro 14');
    });

    it('باید categoryId ارسالی در options را نادیده بگیرد', async () => {
        const result = await getProductsByCategoryId(1, {
            categoryId: 2,
        });

        expect(
            result.data.every(
                (product) => product.categoryId === 1,
            ),
        ).toBe(true);
    });

    it('باید دسته‌بندی نامعتبر را رد کند', async () => {
        await expect(
            getProductsByCategoryId(0),
        ).rejects.toMatchObject({
            code: 'INVALID_CATEGORY_ID',
        });
    });
});

// ==================================================
// Create Product
// ==================================================

describe('createProduct', () => {
    it('باید محصول جدید را با موفقیت ایجاد کند', async () => {
        const result = await createProduct(
            validProductPayload,
            validActorId,
        );

        expect(result.success).toBe(true);
        expect(result.data.name).toBe('Test Product');
        expect(result.data.code).toBe('TEST-001');
        expect(mockProducts).toContainEqual(
            expect.objectContaining({
                id: result.data.id,
                name: 'Test Product',
            }),
        );
    });

    it('باید شناسه محصول را به‌صورت خودکار تولید کند', async () => {
        const expectedId =
            Math.max(
                ...mockProducts.map((product) => product.id),
            ) + 1;

        const result = await createProduct(
            validProductPayload,
            validActorId,
        );

        expect(result.data.id).toBe(expectedId);
    });

    it('باید چهار فیلد Audit را هنگام ایجاد تنظیم کند', async () => {
        const result = await createProduct(
            validProductPayload,
            validActorId,
        );

        expect(result.data.createdBy).toBe(validActorId);
        expect(result.data.updatedBy).toBe(validActorId);

        expect(result.data.createdAt).toBeTruthy();
        expect(result.data.updatedAt).toBe(
            result.data.createdAt,
        );
    });

    it('باید توضیحات خالی را در صورت ارسال‌نشدن تنظیم کند', async () => {
        const payload = {
            ...validProductPayload,
        };

        delete payload.description;

        const result = await createProduct(
            payload,
            validActorId,
        );

        expect(result.data.description).toBe('');
    });

    it('باید نام خالی را رد کند', async () => {
        await expect(
            createProduct(
                { ...validProductPayload, name: '   ' },
                validActorId,
            ),
        ).rejects.toMatchObject({
            code: 'INVALID_PRODUCT_NAME',
        });
    });

    it('باید کد خالی را رد کند', async () => {
        await expect(
            createProduct(
                { ...validProductPayload, code: '' },
                validActorId,
            ),
        ).rejects.toMatchObject({
            code: 'INVALID_PRODUCT_CODE',
        });
    });

    it('باید نام تکراری را رد کند', async () => {
        await expect(
            createProduct(
                {
                    ...validProductPayload,
                    name: mockProducts[0].name,
                },
                validActorId,
            ),
        ).rejects.toMatchObject({
            code: 'DUPLICATE_PRODUCT_NAME',
        });
    });

    it('باید نام تکراری با حروف بزرگ و کوچک متفاوت را رد کند', async () => {
        await expect(
            createProduct(
                {
                    ...validProductPayload,
                    name: mockProducts[0].name.toUpperCase(),
                },
                validActorId,
            ),
        ).rejects.toMatchObject({
            code: 'DUPLICATE_PRODUCT_NAME',
        });
    });

    it('باید کد تکراری را رد کند', async () => {
        await expect(
            createProduct(
                {
                    ...validProductPayload,
                    code: mockProducts[0].code,
                },
                validActorId,
            ),
        ).rejects.toMatchObject({
            code: 'DUPLICATE_PRODUCT_CODE',
        });
    });

    it('باید دسته‌بندی ناموجود را رد کند', async () => {
        await expect(
            createProduct(
                {
                    ...validProductPayload,
                    categoryId: 999999,
                },
                validActorId,
            ),
        ).rejects.toMatchObject({
            code: 'CATEGORY_NOT_FOUND',
        });
    });

    it('باید قیمت نامعتبر را رد کند', async () => {
        await expect(
            createProduct(
                {
                    ...validProductPayload,
                    price: 0,
                },
                validActorId,
            ),
        ).rejects.toMatchObject({
            code: 'INVALID_PRODUCT_PRICE',
        });
    });

    it('باید موجودی منفی را رد کند', async () => {
        await expect(
            createProduct(
                {
                    ...validProductPayload,
                    stockQuantity: -1,
                },
                validActorId,
            ),
        ).rejects.toMatchObject({
            code: 'INVALID_STOCK_QUANTITY',
        });
    });

    it('باید actorId نامعتبر را رد کند', async () => {
        await expect(
            createProduct(
                validProductPayload,
                999999,
            ),
        ).rejects.toMatchObject({
            code: 'USER_NOT_FOUND',
        });
    });

    it('نباید در صورت خطا محصول جدیدی ایجاد کند', async () => {
        const productsBefore = structuredClone(mockProducts);

        await expect(
            createProduct(
                {
                    ...validProductPayload,
                    price: -100,
                },
                validActorId,
            ),
        ).rejects.toBeDefined();

        expect(mockProducts).toEqual(productsBefore);
    });
});

// ==================================================
// Update Product
// ==================================================

describe('updateProduct', () => {
    it('باید اطلاعات محصول را ویرایش کند', async () => {
        const result = await updateProduct(
            1,
            { name: 'Updated MacBook' },
            validActorId,
        );

        expect(result.success).toBe(true);
        expect(result.data.name).toBe('Updated MacBook');
    });

    it('باید فقط فیلدهای ارسال‌شده را تغییر دهد', async () => {
        const originalProduct = structuredClone(
            mockProducts[0],
        );

        const result = await updateProduct(
            1,
            { price: 200000000 },
            validActorId,
        );

        expect(result.data.price).toBe(200000000);
        expect(result.data.name).toBe(originalProduct.name);
        expect(result.data.code).toBe(originalProduct.code);
        expect(result.data.stockQuantity).toBe(
            originalProduct.stockQuantity,
        );
    });

    it('باید createdAt و createdBy را هنگام ویرایش حفظ کند', async () => {
        const originalProduct = structuredClone(
            mockProducts[0],
        );

        const result = await updateProduct(
            1,
            { price: 200000000 },
            validActorId,
        );

        expect(result.data.createdAt).toBe(
            originalProduct.createdAt,
        );

        expect(result.data.createdBy).toBe(
            originalProduct.createdBy,
        );
    });

    it('باید updatedBy را پس از ویرایش واقعی تغییر دهد', async () => {
        const result = await updateProduct(
            1,
            { price: 200000000 },
            2,
        );

        expect(result.data.updatedBy).toBe(2);
    });

    it('باید updatedAt را پس از ویرایش واقعی به‌روزرسانی کند', async () => {
        const originalUpdatedAt = mockProducts[0].updatedAt;

        const result = await updateProduct(
            1,
            { price: 200000000 },
            validActorId,
        );

        expect(result.data.updatedAt).not.toBe(
            originalUpdatedAt,
        );

        expect(
            Number.isNaN(
                Date.parse(result.data.updatedAt),
            ),
        ).toBe(false);
    });

    it('نباید Audit را در صورت نبود تغییر واقعی به‌روزرسانی کند', async () => {
        const originalProduct = structuredClone(
            mockProducts[0],
        );

        const result = await updateProduct(
            1,
            { name: originalProduct.name },
        );

        expect(result.success).toBe(true);
        expect(result.data.name).toBe(originalProduct.name);

        expect(result.data.updatedAt).toBe(
            originalProduct.updatedAt,
        );

        expect(result.data.updatedBy).toBe(
            originalProduct.updatedBy,
        );
    });

    it('نباید برای ویرایش بدون تغییر واقعی actorId را اعتبارسنجی کند', async () => {
        const originalProduct = structuredClone(
            mockProducts[0],
        );

        const result = await updateProduct(
            1,
            { price: originalProduct.price },
            999999,
        );

        expect(result.success).toBe(true);
        expect(result.data.updatedBy).toBe(
            originalProduct.updatedBy,
        );
    });

    it('باید نام تکراری محصول دیگر را رد کند', async () => {
        await expect(
            updateProduct(
                1,
                { name: mockProducts[1].name },
                validActorId,
            ),
        ).rejects.toMatchObject({
            code: 'DUPLICATE_PRODUCT_NAME',
        });
    });

    it('باید کد تکراری محصول دیگر را رد کند', async () => {
        await expect(
            updateProduct(
                1,
                { code: mockProducts[1].code },
                validActorId,
            ),
        ).rejects.toMatchObject({
            code: 'DUPLICATE_PRODUCT_CODE',
        });
    });

    it('باید payload نامعتبر را رد کند', async () => {
        await expect(
            updateProduct(1, null, validActorId),
        ).rejects.toMatchObject({
            code: 'INVALID_PRODUCT_PAYLOAD',
        });
    });

    it('باید شناسه نامعتبر را رد کند', async () => {
        await expect(
            updateProduct(0, { price: 1000 }, validActorId),
        ).rejects.toMatchObject({
            code: 'INVALID_PRODUCT_ID',
        });
    });

    it('باید محصول ناموجود را رد کند', async () => {
        await expect(
            updateProduct(
                999999,
                { price: 1000 },
                validActorId,
            ),
        ).rejects.toMatchObject({
            code: 'PRODUCT_NOT_FOUND',
        });
    });

    it('نباید در صورت نامعتبر بودن actorId اطلاعات محصول را تغییر دهد', async () => {
        const originalProduct = structuredClone(
            mockProducts[0],
        );

        await expect(
            updateProduct(
                1,
                { price: 200000000 },
                999999,
            ),
        ).rejects.toMatchObject({
            code: 'USER_NOT_FOUND',
        });

        expect(mockProducts[0]).toEqual(originalProduct);
    });

    it('نباید در صورت خطای اعتبارسنجی اطلاعات محصول را تغییر دهد', async () => {
        const originalProduct = structuredClone(
            mockProducts[0],
        );

        await expect(
            updateProduct(
                1,
                {
                    name: 'New Product Name',
                    price: -100,
                },
                validActorId,
            ),
        ).rejects.toMatchObject({
            code: 'INVALID_PRODUCT_PRICE',
        });

        expect(mockProducts[0]).toEqual(originalProduct);
    });
});

// ==================================================
// Delete Product
// ==================================================

describe('deleteProduct', () => {
    it('باید محصول را حذف کند', async () => {
        const result = await deleteProduct(1);

        expect(result.success).toBe(true);

        expect(
            mockProducts.some(
                (product) => product.id === 1,
            ),
        ).toBe(false);
    });

    it('باید تمام تصاویر مرتبط با محصول را حذف کند', async () => {
        await deleteProduct(1);

        expect(
            mockProductImages.some(
                (image) => image.productId === 1,
            ),
        ).toBe(false);
    });

    it('باید اطلاعات محصول حذف‌شده را برگرداند', async () => {
        const result = await deleteProduct(1);

        expect(result.data.id).toBe(1);
        expect(result.data.name).toBe('MacBook Pro 14');
    });

    it('باید شناسه نامعتبر را رد کند', async () => {
        await expect(
            deleteProduct(0),
        ).rejects.toMatchObject({
            code: 'INVALID_PRODUCT_ID',
        });
    });

    it('باید محصول ناموجود را رد کند', async () => {
        await expect(
            deleteProduct(999999),
        ).rejects.toMatchObject({
            code: 'PRODUCT_NOT_FOUND',
        });
    });
});

// ==================================================
// Add Product Image
// ==================================================

describe('addProductImage', () => {
    it('باید تصویر جدید را به محصول اضافه کند', async () => {
        const result = await addProductImage(
            1,
            {
                imageUrl: '/images/products/test-image.jpg',
            },
            validActorId,
        );

        expect(result.success).toBe(true);
        expect(result.data.productId).toBe(1);

        expect(result.data.imageUrl).toBe(
            '/images/products/test-image.jpg',
        );
    });

    it('باید شناسه تصویر را به‌صورت خودکار تولید کند', async () => {
        const expectedId =
            Math.max(
                ...mockProductImages.map((image) => image.id),
            ) + 1;

        const result = await addProductImage(
            1,
            {
                imageUrl: '/images/products/new-image.jpg',
            },
            validActorId,
        );

        expect(result.data.id).toBe(expectedId);
    });

    it('باید تصویر جدید را در صورت اولین تصویر بودن، اصلی کند', async () => {
        const productResult = await createProduct(
            {
                ...validProductPayload,
                name: 'Image Test Product',
                code: 'IMG-001',
            },
            validActorId,
        );

        const result = await addProductImage(
            productResult.data.id,
            {
                imageUrl: '/images/products/first-image.jpg',
            },
            validActorId,
        );

        expect(result.data.isPrimary).toBe(true);
    });

    it('باید تصاویر بعدی را غیر اصلی ثبت کند', async () => {
        const result = await addProductImage(
            1,
            {
                imageUrl: '/images/products/third-image.jpg',
            },
            validActorId,
        );

        expect(result.data.isPrimary).toBe(false);
    });

    it('نباید تصویر تکراری را ثبت کند', async () => {
        const originalImages = structuredClone(
            mockProductImages,
        );

        await expect(
            addProductImage(
                1,
                {
                    imageUrl: mockProductImages[0].imageUrl,
                },
                validActorId,
            ),
        ).rejects.toMatchObject({
            code: 'DUPLICATE_PRODUCT_IMAGE',
        });

        expect(mockProductImages).toEqual(originalImages);
    });

    it('نباید بیش از پنج تصویر برای محصول ثبت کند', async () => {
        await addProductImage(
            1,
            { imageUrl: '/images/products/third.jpg' },
            validActorId,
        );

        await addProductImage(
            1,
            { imageUrl: '/images/products/fourth.jpg' },
            validActorId,
        );

        await addProductImage(
            1,
            { imageUrl: '/images/products/fifth.jpg' },
            validActorId,
        );

        await expect(
            addProductImage(
                1,
                { imageUrl: '/images/products/sixth.jpg' },
                validActorId,
            ),
        ).rejects.toMatchObject({
            code: 'PRODUCT_IMAGE_LIMIT_EXCEEDED',
        });
    });

    it('باید آدرس تصویر خالی را رد کند', async () => {
        await expect(
            addProductImage(
                1,
                { imageUrl: '' },
                validActorId,
            ),
        ).rejects.toMatchObject({
            code: 'INVALID_PRODUCT_IMAGE_URL',
        });
    });

    it('باید payload نامعتبر تصویر را رد کند', async () => {
        await expect(
            addProductImage(
                1,
                null,
                validActorId,
            ),
        ).rejects.toMatchObject({
            code: 'INVALID_PRODUCT_IMAGE_PAYLOAD',
        });
    });

    it('باید محصول ناموجود را رد کند', async () => {
        await expect(
            addProductImage(
                999999,
                {
                    imageUrl: '/images/products/test.jpg',
                },
                validActorId,
            ),
        ).rejects.toMatchObject({
            code: 'PRODUCT_NOT_FOUND',
        });
    });

    it('باید actorId نامعتبر را رد کند', async () => {
        const originalImages = structuredClone(
            mockProductImages,
        );

        const originalProduct = structuredClone(
            mockProducts[0],
        );

        await expect(
            addProductImage(
                1,
                {
                    imageUrl: '/images/products/test.jpg',
                },
                999999,
            ),
        ).rejects.toMatchObject({
            code: 'USER_NOT_FOUND',
        });

        expect(mockProductImages).toEqual(originalImages);
        expect(mockProducts[0]).toEqual(originalProduct);
    });

    it('باید Audit محصول را پس از افزودن تصویر به‌روزرسانی کند', async () => {
        await addProductImage(
            1,
            {
                imageUrl: '/images/products/audit-test.jpg',
            },
            2,
        );

        expect(mockProducts[0].updatedBy).toBe(2);
        expect(mockProducts[0].updatedAt).not.toBe(
            initialProducts[0].updatedAt,
        );
    });
});

// ==================================================
// Delete Product Image
// ==================================================

describe('deleteProductImage', () => {
    it('باید تصویر را حذف کند', async () => {
        const result = await deleteProductImage(
            2,
            validActorId,
        );

        expect(result.success).toBe(true);

        expect(
            mockProductImages.some(
                (image) => image.id === 2,
            ),
        ).toBe(false);
    });

    it('باید اطلاعات تصویر حذف‌شده را برگرداند', async () => {
        const result = await deleteProductImage(
            2,
            validActorId,
        );

        expect(result.data.id).toBe(2);
        expect(result.data.productId).toBe(1);
    });

    it('باید پس از حذف تصویر اصلی، اولین تصویر باقی‌مانده را اصلی کند', async () => {
        await deleteProductImage(1, validActorId);

        const remainingImages = mockProductImages.filter(
            (image) => image.productId === 1,
        );

        expect(remainingImages).toHaveLength(1);
        expect(remainingImages[0].id).toBe(2);
        expect(remainingImages[0].isPrimary).toBe(true);
    });

    it('باید پس از حذف تصویر غیر اصلی، تصویر اصلی را حفظ کند', async () => {
        await deleteProductImage(2, validActorId);

        const remainingImages = mockProductImages.filter(
            (image) => image.productId === 1,
        );

        expect(
            remainingImages.find(
                (image) => image.isPrimary,
            )?.id,
        ).toBe(1);
    });

    it('باید Audit محصول را پس از حذف تصویر به‌روزرسانی کند', async () => {
        await deleteProductImage(2, 2);

        expect(mockProducts[0].updatedBy).toBe(2);
        expect(mockProducts[0].updatedAt).not.toBe(
            initialProducts[0].updatedAt,
        );
    });

    it('باید شناسه نامعتبر تصویر را رد کند', async () => {
        await expect(
            deleteProductImage(0, validActorId),
        ).rejects.toMatchObject({
            code: 'INVALID_PRODUCT_IMAGE_ID',
        });
    });

    it('باید تصویر ناموجود را رد کند', async () => {
        await expect(
            deleteProductImage(999999, validActorId),
        ).rejects.toMatchObject({
            code: 'PRODUCT_IMAGE_NOT_FOUND',
        });
    });

    it('نباید در صورت actorId نامعتبر تصویر را حذف کند', async () => {
        const originalImages = structuredClone(
            mockProductImages,
        );

        const originalProduct = structuredClone(
            mockProducts[0],
        );

        await expect(
            deleteProductImage(2, 999999),
        ).rejects.toMatchObject({
            code: 'USER_NOT_FOUND',
        });

        expect(mockProductImages).toEqual(originalImages);
        expect(mockProducts[0]).toEqual(originalProduct);
    });
});

// ==================================================
// Set Primary Product Image
// ==================================================

describe('setPrimaryProductImage', () => {
    it('باید تصویر انتخاب‌شده را تصویر اصلی کند', async () => {
        const result = await setPrimaryProductImage(
            2,
            validActorId,
        );

        expect(result.success).toBe(true);

        const productImages = mockProductImages.filter(
            (image) => image.productId === 1,
        );

        expect(
            productImages.find(
                (image) => image.id === 2,
            ).isPrimary,
        ).toBe(true);
    });

    it('باید تصویر اصلی قبلی را غیر اصلی کند', async () => {
        await setPrimaryProductImage(2, validActorId);

        const productImages = mockProductImages.filter(
            (image) => image.productId === 1,
        );

        expect(
            productImages.find(
                (image) => image.id === 1,
            ).isPrimary,
        ).toBe(false);
    });

    it('باید فقط تصویر اصلی محصول مربوطه را تغییر دهد', async () => {
        const productTwoImages = mockProductImages
            .filter((image) => image.productId === 2)
            .map((image) => structuredClone(image));

        await setPrimaryProductImage(2, validActorId);

        expect(
            mockProductImages.filter(
                (image) => image.productId === 2,
            ),
        ).toEqual(productTwoImages);
    });

    it('نباید Audit را در صورت انتخاب مجدد تصویر اصلی تغییر دهد', async () => {
        const originalProduct = structuredClone(
            mockProducts[0],
        );

        const result = await setPrimaryProductImage(
            1,
            999999,
        );

        expect(result.success).toBe(true);
        expect(mockProducts[0]).toEqual(originalProduct);
    });

    it('باید Audit محصول را پس از تغییر تصویر اصلی به‌روزرسانی کند', async () => {
        await setPrimaryProductImage(2, 2);

        expect(mockProducts[0].updatedBy).toBe(2);
        expect(mockProducts[0].updatedAt).not.toBe(
            initialProducts[0].updatedAt,
        );
    });

    it('باید شناسه نامعتبر تصویر را رد کند', async () => {
        await expect(
            setPrimaryProductImage(0, validActorId),
        ).rejects.toMatchObject({
            code: 'INVALID_PRODUCT_IMAGE_ID',
        });
    });

    it('باید تصویر ناموجود را رد کند', async () => {
        await expect(
            setPrimaryProductImage(999999, validActorId),
        ).rejects.toMatchObject({
            code: 'PRODUCT_IMAGE_NOT_FOUND',
        });
    });

    it('باید actorId نامعتبر را در تغییر واقعی رد کند', async () => {
        const originalImages = structuredClone(
            mockProductImages,
        );

        const originalProduct = structuredClone(
            mockProducts[0],
        );

        await expect(
            setPrimaryProductImage(2, 999999),
        ).rejects.toMatchObject({
            code: 'USER_NOT_FOUND',
        });

        expect(mockProductImages).toEqual(originalImages);
        expect(mockProducts[0]).toEqual(originalProduct);
    });
});
