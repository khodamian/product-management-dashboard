
import {
    describe,
    it,
    expect,
    beforeEach,
} from 'vitest';

import { mockCategories } from '../../mock/categories';
import { mockProducts } from '../../mock/products';
import { mockProductImages } from '../../mock/productImages';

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

// Store the initial mock data
const initialProducts = structuredClone(mockProducts);
const initialProductImages = structuredClone(mockProductImages);

// Restore mock data before each test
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

// Valid product payload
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
    describe('General search', () => {
        it('should return the products list successfully', async () => {
            const result = await getProducts();

            expect(result.success).toBe(true);
            expect(result.data).toHaveLength(10);
            expect(result.meta.total).toBe(mockProducts.length);
        });

        it('should search products by name', async () => {
            const product = mockProducts[0];

            const result = await getProducts({
                search: product.name,
                pageSize: mockProducts.length,
            });

            expect(result.data.length).toBeGreaterThan(0);
            expect(
                result.data.every((item) =>
                    item.name.toLowerCase().includes(
                        product.name.toLowerCase(),
                    ),
                ),
            ).toBe(true);
        });

        it('should search products by code', async () => {
            const product = mockProducts[0];

            const result = await getProducts({
                search: product.code,
                pageSize: mockProducts.length,
            });

            expect(result.data.length).toBeGreaterThan(0);
            expect(
                result.data.every((item) =>
                    item.code.toLowerCase().includes(
                        product.code.toLowerCase(),
                    ),
                ),
            ).toBe(true);
        });

        it('should search products by description', async () => {
            const product = mockProducts.find(
                (item) => item.description,
            );

            const result = await getProducts({
                search: product.description,
                pageSize: mockProducts.length,
            });

            expect(result.data.length).toBeGreaterThan(0);
        });

        it('should be case-insensitive when searching', async () => {
            const product = mockProducts[0];

            const result = await getProducts({
                search: product.name.toUpperCase(),
                pageSize: mockProducts.length,
            });

            expect(result.data.length).toBeGreaterThan(0);
        });

        it('should return an empty list when no product matches search', async () => {
            const result = await getProducts({
                search: 'non-existing-product',
            });

            expect(result.data).toHaveLength(0);
            expect(result.meta.total).toBe(0);
        });

        it('should ignore leading and trailing spaces in search', async () => {
            const product = mockProducts[0];

            const result = await getProducts({
                search: `  ${product.name}  `,
                pageSize: mockProducts.length,
            });

            expect(result.data.length).toBeGreaterThan(0);
        });

        it('should reject a non-string search value', async () => {
            await expect(
                getProducts({ search: 123 }),
            ).rejects.toMatchObject({
                code: 'INVALID_SEARCH',
            });
        });

        it('should return the primary image URL for each product', async () => {
            const result = await getProducts({
                pageSize: mockProducts.length,
            });

            expect(
                result.data.every(
                    (product) =>
                        Object.prototype.hasOwnProperty.call(
                            product,
                            'primaryImage',
                        ),
                ),
            ).toBe(true);

            result.data.forEach((product) => {
                const primaryImage = mockProductImages.find(
                    (image) =>
                        image.productId === product.id &&
                        image.isPrimary === true,
                );

                expect(product.primaryImage).toBe(
                    primaryImage?.imageUrl ?? null,
                );
            });
        });

        it('should return null when a product has no primary image', async () => {
            const productId = mockProducts[0].id;

            mockProductImages.forEach((image) => {
                if (image.productId === productId) {
                    image.isPrimary = false;
                }
            });

            const result = await getProducts({
                filterBy: 'id',
                filterOperator: 'equals',
                filterValue: productId,
            });

            expect(result.data).toHaveLength(1);
            expect(result.data[0].primaryImage).toBeNull();
        });

        it('should not return the full images array in the products list', async () => {
            const result = await getProducts({
                pageSize: mockProducts.length,
            });

            result.data.forEach((product) => {
                expect(product).not.toHaveProperty('images');
                expect(product).toHaveProperty('primaryImage');
            });
        });
    });

    describe('Text filters', () => {
        it('should filter products by name using contains', async () => {
            const product = mockProducts[0];

            const result = await getProducts({
                filterBy: 'name',
                filterOperator: 'contains',
                filterValue: product.name.slice(0, 3),
                pageSize: mockProducts.length,
            });

            expect(result.data.length).toBeGreaterThan(0);
            expect(
                result.data.every((item) =>
                    item.name
                        .toLowerCase()
                        .includes(product.name.slice(0, 3).toLowerCase()),
                ),
            ).toBe(true);
        });

        it('should filter products by name using equals', async () => {
            const product = mockProducts[0];

            const result = await getProducts({
                filterBy: 'name',
                filterOperator: 'equals',
                filterValue: product.name,
                pageSize: mockProducts.length,
            });

            expect(result.data).toHaveLength(1);
            expect(result.data[0].name).toBe(product.name);
        });

        it('should perform case-insensitive exact matching for name', async () => {
            const product = mockProducts[0];

            const result = await getProducts({
                filterBy: 'name',
                filterOperator: 'equals',
                filterValue: product.name.toUpperCase(),
                pageSize: mockProducts.length,
            });

            expect(result.data).toHaveLength(1);
        });

        it('should filter products by code using contains', async () => {
            const product = mockProducts[0];

            const result = await getProducts({
                filterBy: 'code',
                filterOperator: 'contains',
                filterValue: product.code.slice(0, 3),
                pageSize: mockProducts.length,
            });

            expect(result.data.length).toBeGreaterThan(0);
        });

        it('should filter products by description using contains', async () => {
            const product = mockProducts.find(
                (item) => item.description,
            );

            const result = await getProducts({
                filterBy: 'description',
                filterOperator: 'contains',
                filterValue: product.description.slice(0, 5),
                pageSize: mockProducts.length,
            });

            expect(result.data.length).toBeGreaterThan(0);
        });
    });

    describe('ID filter', () => {
        it('should filter products by ID using equals', async () => {
            const product = mockProducts[0];

            const result = await getProducts({
                filterBy: 'id',
                filterOperator: 'equals',
                filterValue: product.id,
                pageSize: mockProducts.length,
            });

            expect(result.data).toHaveLength(1);
            expect(result.data[0].id).toBe(product.id);
        });

        it('should reject an invalid ID filter value', async () => {
            await expect(
                getProducts({
                    filterBy: 'id',
                    filterOperator: 'equals',
                    filterValue: 'invalid',
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_FILTER_VALUE',
            });
        });

        it('should reject greaterThan operator for ID', async () => {
            await expect(
                getProducts({
                    filterBy: 'id',
                    filterOperator: 'greaterThan',
                    filterValue: 1,
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_FILTER_OPERATOR',
            });
        });
    });

    describe('Price filter', () => {
        it('should filter products by price using equals', async () => {
            const product = mockProducts[0];

            const result = await getProducts({
                filterBy: 'price',
                filterOperator: 'equals',
                filterValue: product.price,
                pageSize: mockProducts.length,
            });

            expect(
                result.data.every(
                    (item) => item.price === product.price,
                ),
            ).toBe(true);
        });

        it('should filter products by price using greaterThan', async () => {
            const minPrice = Math.min(
                ...mockProducts.map((item) => item.price),
            );

            const result = await getProducts({
                filterBy: 'price',
                filterOperator: 'greaterThan',
                filterValue: minPrice,
                pageSize: mockProducts.length,
            });

            expect(result.data.length).toBeGreaterThan(0);
            expect(
                result.data.every((item) => item.price > minPrice),
            ).toBe(true);
        });

        it('should filter products by price using lessThan', async () => {
            const maxPrice = Math.max(
                ...mockProducts.map((item) => item.price),
            );

            const result = await getProducts({
                filterBy: 'price',
                filterOperator: 'lessThan',
                filterValue: maxPrice,
                pageSize: mockProducts.length,
            });

            expect(result.data.length).toBeGreaterThan(0);
            expect(
                result.data.every((item) => item.price < maxPrice),
            ).toBe(true);
        });

        it('should reject contains operator for price', async () => {
            await expect(
                getProducts({
                    filterBy: 'price',
                    filterOperator: 'contains',
                    filterValue: 100,
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_FILTER_OPERATOR',
            });
        });

        it('should reject a negative price filter value', async () => {
            await expect(
                getProducts({
                    filterBy: 'price',
                    filterOperator: 'equals',
                    filterValue: -100,
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_FILTER_VALUE',
            });
        });

        it('should reject a non-numeric price filter value', async () => {
            await expect(
                getProducts({
                    filterBy: 'price',
                    filterOperator: 'equals',
                    filterValue: 'invalid',
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_FILTER_VALUE',
            });
        });
    });

    describe('Stock quantity filter', () => {
        it('should filter products by stockQuantity using equals', async () => {
            const product = mockProducts[0];

            const result = await getProducts({
                filterBy: 'stockQuantity',
                filterOperator: 'equals',
                filterValue: product.stockQuantity,
                pageSize: mockProducts.length,
            });

            expect(
                result.data.every(
                    (item) =>
                        item.stockQuantity === product.stockQuantity,
                ),
            ).toBe(true);
        });

        it('should filter products by stockQuantity using greaterThan', async () => {
            const minStock = Math.min(
                ...mockProducts.map((item) => item.stockQuantity),
            );

            const result = await getProducts({
                filterBy: 'stockQuantity',
                filterOperator: 'greaterThan',
                filterValue: minStock,
                pageSize: mockProducts.length,
            });

            expect(result.data.length).toBeGreaterThan(0);
            expect(
                result.data.every(
                    (item) => item.stockQuantity > minStock,
                ),
            ).toBe(true);
        });

        it('should filter products by stockQuantity using lessThan', async () => {
            const maxStock = Math.max(
                ...mockProducts.map((item) => item.stockQuantity),
            );

            const result = await getProducts({
                filterBy: 'stockQuantity',
                filterOperator: 'lessThan',
                filterValue: maxStock,
                pageSize: mockProducts.length,
            });

            expect(result.data.length).toBeGreaterThan(0);
            expect(
                result.data.every(
                    (item) => item.stockQuantity < maxStock,
                ),
            ).toBe(true);
        });

        it('should reject a negative stock quantity filter value', async () => {
            await expect(
                getProducts({
                    filterBy: 'stockQuantity',
                    filterOperator: 'equals',
                    filterValue: -1,
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_FILTER_VALUE',
            });
        });
    });

    describe('In-stock filter', () => {
        it('should return products that are in stock', async () => {
            const result = await getProducts({
                filterBy: 'inStock',
                filterOperator: 'equals',
                filterValue: 'true',
                pageSize: mockProducts.length,
            });

            expect(
                result.data.every(
                    (item) => item.stockQuantity > 0,
                ),
            ).toBe(true);
        });

        it('should return products that are out of stock', async () => {
            const result = await getProducts({
                filterBy: 'inStock',
                filterOperator: 'equals',
                filterValue: 'false',
                pageSize: mockProducts.length,
            });

            expect(
                result.data.every(
                    (item) => item.stockQuantity === 0,
                ),
            ).toBe(true);
        });

        it('should accept Persian in-stock value', async () => {
            const result = await getProducts({
                filterBy: 'inStock',
                filterOperator: 'equals',
                filterValue: 'موجود',
                pageSize: mockProducts.length,
            });

            expect(
                result.data.every(
                    (item) => item.stockQuantity > 0,
                ),
            ).toBe(true);
        });

        it('should accept Persian out-of-stock value', async () => {
            const result = await getProducts({
                filterBy: 'inStock',
                filterOperator: 'equals',
                filterValue: 'ناموجود',
                pageSize: mockProducts.length,
            });

            expect(
                result.data.every(
                    (item) => item.stockQuantity === 0,
                ),
            ).toBe(true);
        });

        it('should reject an invalid inStock filter value', async () => {
            await expect(
                getProducts({
                    filterBy: 'inStock',
                    filterOperator: 'equals',
                    filterValue: 'unknown',
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_FILTER_VALUE',
            });
        });

        it('should reject greaterThan operator for inStock', async () => {
            await expect(
                getProducts({
                    filterBy: 'inStock',
                    filterOperator: 'greaterThan',
                    filterValue: true,
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_FILTER_OPERATOR',
            });
        });
    });

    describe('Category filter', () => {
        it('should filter products by category using equals', async () => {
            const category = mockCategories.find((item) =>
                mockProducts.some(
                    (product) => product.categoryId === item.id,
                ),
            );

            const result = await getProducts({
                filterBy: 'category',
                filterOperator: 'equals',
                filterValue: category.name,
                pageSize: mockProducts.length,
            });

            expect(result.data.length).toBeGreaterThan(0);
            expect(
                result.data.every(
                    (product) => product.categoryId === category.id,
                ),
            ).toBe(true);
        });

        it('should filter products by category using contains', async () => {
            const category = mockCategories.find((item) =>
                mockProducts.some(
                    (product) => product.categoryId === item.id,
                ),
            );

            const result = await getProducts({
                filterBy: 'category',
                filterOperator: 'contains',
                filterValue: category.name.slice(0, 3),
                pageSize: mockProducts.length,
            });

            expect(result.data.length).toBeGreaterThan(0);
            expect(
                result.data.every(
                    (product) => product.categoryId === category.id,
                ),
            ).toBe(true);
        });

        it('should return an empty list for a non-existing category', async () => {
            const result = await getProducts({
                filterBy: 'category',
                filterOperator: 'equals',
                filterValue: 'Non-existing category',
            });

            expect(result.data).toHaveLength(0);
        });
    });

    describe('Date filters', () => {
        it('should filter products by createdAt using greaterThan', async () => {
            const timestamps = mockProducts.map(
                (item) => Date.parse(item.createdAt),
            );

            const filterValue = new Date(
                Math.min(...timestamps) - 24 * 60 * 60 * 1000,
            ).toISOString();

            const result = await getProducts({
                filterBy: 'createdAt',
                filterOperator: 'greaterThan',
                filterValue,
                pageSize: mockProducts.length,
            });

            expect(result.data).toHaveLength(mockProducts.length);
            expect(
                result.data.every(
                    (item) =>
                        Date.parse(item.createdAt) >
                        Date.parse(filterValue),
                ),
            ).toBe(true);
        });

        it('should filter products by createdAt using lessThan', async () => {
            const timestamps = mockProducts.map(
                (item) => Date.parse(item.createdAt),
            );

            const filterValue = new Date(
                Math.max(...timestamps) + 24 * 60 * 60 * 1000,
            ).toISOString();

            const result = await getProducts({
                filterBy: 'createdAt',
                filterOperator: 'lessThan',
                filterValue,
                pageSize: mockProducts.length,
            });

            expect(result.data).toHaveLength(mockProducts.length);
            expect(
                result.data.every(
                    (item) =>
                        Date.parse(item.createdAt) <
                        Date.parse(filterValue),
                ),
            ).toBe(true);
        });

        it('should reject an invalid date filter value', async () => {
            await expect(
                getProducts({
                    filterBy: 'createdAt',
                    filterOperator: 'greaterThan',
                    filterValue: 'invalid-date',
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_FILTER_VALUE',
            });
        });

        it('should reject contains operator for date filters', async () => {
            await expect(
                getProducts({
                    filterBy: 'updatedAt',
                    filterOperator: 'contains',
                    filterValue: '2026',
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_FILTER_OPERATOR',
            });
        });
    });

    describe('Filter validation', () => {
        it('should reject an invalid filter field', async () => {
            await expect(
                getProducts({
                    filterBy: 'invalidField',
                    filterValue: 'test',
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_FILTER_FIELD',
            });
        });

        it('should reject an invalid filter operator', async () => {
            await expect(
                getProducts({
                    filterBy: 'name',
                    filterOperator: 'startsWith',
                    filterValue: 'test',
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_FILTER_OPERATOR',
            });
        });

        it('should reject an empty filter value', async () => {
            await expect(
                getProducts({
                    filterBy: 'name',
                    filterValue: '',
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_FILTER_VALUE',
            });
        });
    });

    describe('Combined search and filter', () => {
        it('should apply search and filter simultaneously', async () => {
            const product = mockProducts.find(
                (item) => item.stockQuantity > 0,
            );

            const result = await getProducts({
                search: product.name,
                filterBy: 'stockQuantity',
                filterOperator: 'greaterThan',
                filterValue: 0,
                pageSize: mockProducts.length,
            });

            expect(result.data.length).toBeGreaterThan(0);
            expect(
                result.data.every(
                    (item) =>
                        item.stockQuantity > 0 &&
                        item.name
                            .toLowerCase()
                            .includes(product.name.toLowerCase()),
                ),
            ).toBe(true);
        });
    });

    describe('Sorting', () => {
        it('should sort products by name in ascending order', async () => {
            const result = await getProducts({
                sortBy: 'name',
                sortOrder: 'asc',
                pageSize: mockProducts.length,
            });

            const products = result.data;

            for (let i = 1; i < products.length; i++) {
                expect(
                    products[i - 1].name <= products[i].name,
                ).toBe(true);
            }
        });

        it('should sort products by price in descending order', async () => {
            const result = await getProducts({
                sortBy: 'price',
                sortOrder: 'desc',
                pageSize: mockProducts.length,
            });

            const prices = result.data.map((item) => item.price);

            expect(prices).toEqual(
                [...prices].sort((a, b) => b - a),
            );
        });

        it('should reject an invalid sort field', async () => {
            await expect(
                getProducts({
                    sortBy: 'invalidField',
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_SORT_FIELD',
            });
        });

        it('should reject an invalid sort order', async () => {
            await expect(
                getProducts({
                    sortOrder: 'invalid',
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_SORT_ORDER',
            });
        });
    });

    describe('Pagination', () => {
        it('should return the first page of products', async () => {
            const result = await getProducts({
                page: 1,
                pageSize: 5,
            });

            expect(result.data).toHaveLength(5);
            expect(result.meta.page).toBe(1);
            expect(result.meta.pageSize).toBe(5);
        });

        it('should return the second page of products', async () => {
            const result = await getProducts({
                page: 2,
                pageSize: 5,
            });

            expect(result.data).toHaveLength(5);
            expect(result.meta.page).toBe(2);
        });

        it('should return an empty list for an out-of-range page', async () => {
            const result = await getProducts({
                page: 100,
                pageSize: 5,
            });

            expect(result.data).toHaveLength(0);
        });
    });
});

// ==================================================
// Get Product By ID
// ==================================================

describe('getProductById', () => {
    it('should return the product with its images and primary image', async () => {
        const result = await getProductById(1);

        expect(result.success).toBe(true);
        expect(result.data.id).toBe(1);
        expect(result.data.name).toBe('MacBook Pro 14');
        expect(result.data.images).toHaveLength(2);

        const primaryImage = mockProductImages.find(
            (image) =>
                image.productId === 1 &&
                image.isPrimary === true,
        );

        expect(result.data.primaryImage).toBe(
            primaryImage?.imageUrl ?? null,
        );
    });

    it('should return null when the product has no primary image', async () => {
        mockProductImages.forEach((image) => {
            if (image.productId === 1) {
                image.isPrimary = false;
            }
        });

        const result = await getProductById(1);

        expect(result.data.primaryImage).toBeNull();
        expect(result.data.images).toHaveLength(2);
    });

    it('should reject an invalid product ID', async () => {
        await expect(
            getProductById(0),
        ).rejects.toMatchObject({
            code: 'INVALID_PRODUCT_ID',
        });
    });

    it('should reject when the product does not exist', async () => {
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
    it('should return products belonging to the specified category', async () => {
        const result = await getProductsByCategoryId(1);

        expect(result.success).toBe(true);
        expect(result.data).toHaveLength(3);

        expect(
            result.data.every(
                (product) => product.categoryId === 1,
            ),
        ).toBe(true);
    });

    it('should apply search and pagination options', async () => {
        const result = await getProductsByCategoryId(1, {
            search: 'MacBook',
            page: 1,
            pageSize: 5,
        });

        expect(result.data).toHaveLength(1);
        expect(result.data[0].name).toBe('MacBook Pro 14');
    });

    it('should ignore categoryId provided in options', async () => {
        const result = await getProductsByCategoryId(1, {
            categoryId: 2,
        });

        expect(
            result.data.every(
                (product) => product.categoryId === 1,
            ),
        ).toBe(true);
    });

    it('should reject an invalid category ID', async () => {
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
    it('should create a new product successfully', async () => {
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

    it('should return the created product with images and primaryImage', async () => {
        const result = await createProduct(
            validProductPayload,
            validActorId,
        );

        expect(result.success).toBe(true);
        expect(result.data).toHaveProperty('images');
        expect(result.data.images).toEqual([]);
        expect(result.data).toHaveProperty('primaryImage');
        expect(result.data.primaryImage).toBeNull();
    });

    it('should generate the product ID automatically', async () => {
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

    it('should set all four audit fields when creating a product', async () => {
        const result = await createProduct(
            validProductPayload,
            validActorId,
        );

        expect(result.data.createdBy).toBe(validActorId);
        expect(result.data.updatedBy).toBe(validActorId);
        expect(result.data.createdAt).toBeTruthy();
        expect(result.data.updatedAt).toBe(result.data.createdAt);
    });

    it('should set an empty description when description is omitted', async () => {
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

    it('should reject an empty product name', async () => {
        await expect(
            createProduct(
                { ...validProductPayload, name: '   ' },
                validActorId,
            ),
        ).rejects.toMatchObject({
            code: 'INVALID_PRODUCT_NAME',
        });
    });

    it('should reject an empty product code', async () => {
        await expect(
            createProduct(
                { ...validProductPayload, code: '' },
                validActorId,
            ),
        ).rejects.toMatchObject({
            code: 'INVALID_PRODUCT_CODE',
        });
    });

    it('should reject a duplicate product name', async () => {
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

    it('should reject a duplicate name with different letter casing', async () => {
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

    it('should reject a duplicate product code', async () => {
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

    it('should reject a non-existing category', async () => {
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

    it('should reject an invalid price', async () => {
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

    it('should reject a negative stock quantity', async () => {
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

    it('should reject an invalid actor ID', async () => {
        await expect(
            createProduct(
                validProductPayload,
                999999,
            ),
        ).rejects.toMatchObject({
            code: 'USER_NOT_FOUND',
        });
    });

    it('should not create a product when validation fails', async () => {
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
    it('should update product information', async () => {
        const result = await updateProduct(
            1,
            { name: 'Updated MacBook' },
            validActorId,
        );

        expect(result.success).toBe(true);
        expect(result.data.name).toBe('Updated MacBook');
    });

    it('should return the updated product with images and primaryImage', async () => {
        const result = await updateProduct(
            1,
            { name: 'Updated MacBook' },
            validActorId,
        );

        expect(result.success).toBe(true);
        expect(result.data.name).toBe('Updated MacBook');
        expect(result.data).toHaveProperty('images');
        expect(result.data).toHaveProperty('primaryImage');

        const primaryImage = mockProductImages.find(
            (image) =>
                image.productId === 1 &&
                image.isPrimary === true,
        );

        expect(result.data.primaryImage).toBe(
            primaryImage?.imageUrl ?? null,
        );
    });

    it('should update only the provided fields', async () => {
        const originalProduct = structuredClone(mockProducts[0]);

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

    it('should preserve createdAt and createdBy when updating', async () => {
        const originalProduct = structuredClone(mockProducts[0]);

        const result = await updateProduct(
            1,
            { price: 200000000 },
            validActorId,
        );

        expect(result.data.createdAt).toBe(originalProduct.createdAt);
        expect(result.data.createdBy).toBe(originalProduct.createdBy);
    });

    it('should update updatedBy after an actual update', async () => {
        const result = await updateProduct(
            1,
            { price: 200000000 },
            2,
        );

        expect(result.data.updatedBy).toBe(2);
    });

    it('should update updatedAt after an actual update', async () => {
        const originalUpdatedAt = mockProducts[0].updatedAt;

        const result = await updateProduct(
            1,
            { price: 200000000 },
            validActorId,
        );

        expect(result.data.updatedAt).not.toBe(originalUpdatedAt);

        expect(
            Number.isNaN(Date.parse(result.data.updatedAt)),
        ).toBe(false);
    });

    it('should not update audit fields when no actual change occurs', async () => {
        const originalProduct = structuredClone(mockProducts[0]);

        const result = await updateProduct(
            1,
            { name: originalProduct.name },
        );

        expect(result.success).toBe(true);
        expect(result.data.name).toBe(originalProduct.name);
        expect(result.data.updatedAt).toBe(originalProduct.updatedAt);
        expect(result.data.updatedBy).toBe(originalProduct.updatedBy);
    });

    it('should not validate actorId when no actual change occurs', async () => {
        const originalProduct = structuredClone(mockProducts[0]);

        const result = await updateProduct(
            1,
            { price: originalProduct.price },
            999999,
        );

        expect(result.success).toBe(true);
        expect(result.data.updatedBy).toBe(originalProduct.updatedBy);
    });

    it('should reject a duplicate name belonging to another product', async () => {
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

    it('should reject a duplicate code belonging to another product', async () => {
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

    it('should reject an invalid payload', async () => {
        await expect(
            updateProduct(1, null, validActorId),
        ).rejects.toMatchObject({
            code: 'INVALID_PRODUCT_PAYLOAD',
        });
    });

    it('should reject an invalid product ID', async () => {
        await expect(
            updateProduct(0, { price: 1000 }, validActorId),
        ).rejects.toMatchObject({
            code: 'INVALID_PRODUCT_ID',
        });
    });

    it('should reject when the product does not exist', async () => {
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

    it('should not update product information when actorId is invalid', async () => {
        const originalProduct = structuredClone(mockProducts[0]);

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

    it('should not update product information when validation fails', async () => {
        const originalProduct = structuredClone(mockProducts[0]);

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
    it('should delete the product', async () => {
        const result = await deleteProduct(1);

        expect(result.success).toBe(true);

        expect(
            mockProducts.some(
                (product) => product.id === 1,
            ),
        ).toBe(false);
    });

    it('should delete all images associated with the product', async () => {
        await deleteProduct(1);

        expect(
            mockProductImages.some(
                (image) => image.productId === 1,
            ),
        ).toBe(false);
    });

    it('should return the deleted product information', async () => {
        const result = await deleteProduct(1);

        expect(result.data.id).toBe(1);
        expect(result.data.name).toBe('MacBook Pro 14');
    });

    it('should reject an invalid product ID', async () => {
        await expect(
            deleteProduct(0),
        ).rejects.toMatchObject({
            code: 'INVALID_PRODUCT_ID',
        });
    });

    it('should reject when the product does not exist', async () => {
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
    it('should add a new image to the product', async () => {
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

    it('should generate the image ID automatically', async () => {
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

    it('should set the first image as primary', async () => {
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

    it('should add subsequent images as non-primary', async () => {
        const result = await addProductImage(
            1,
            {
                imageUrl: '/images/products/third-image.jpg',
            },
            validActorId,
        );

        expect(result.data.isPrimary).toBe(false);
    });

    it('should reject a duplicate image', async () => {
        const originalImages = structuredClone(mockProductImages);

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

    it('should reject more than five images for a product', async () => {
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

    it('should reject an empty image URL', async () => {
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

    it('should reject an invalid image payload', async () => {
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

    it('should reject when the product does not exist', async () => {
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

    it('should reject an invalid actor ID', async () => {
        const originalImages = structuredClone(mockProductImages);
        const originalProduct = structuredClone(mockProducts[0]);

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

    it('should update product audit fields after adding an image', async () => {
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
    it('should delete the image', async () => {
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

    it('should return the deleted image information', async () => {
        const result = await deleteProductImage(
            2,
            validActorId,
        );

        expect(result.data.id).toBe(2);
        expect(result.data.productId).toBe(1);
    });

    it('should promote the first remaining image after deleting the primary image', async () => {
        await deleteProductImage(1, validActorId);

        const remainingImages = mockProductImages.filter(
            (image) => image.productId === 1,
        );

        expect(remainingImages).toHaveLength(1);
        expect(remainingImages[0].id).toBe(2);
        expect(remainingImages[0].isPrimary).toBe(true);
    });

    it('should preserve the primary image after deleting a non-primary image', async () => {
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

    it('should update product audit fields after deleting an image', async () => {
        await deleteProductImage(2, 2);

        expect(mockProducts[0].updatedBy).toBe(2);
        expect(mockProducts[0].updatedAt).not.toBe(
            initialProducts[0].updatedAt,
        );
    });

    it('should reject an invalid image ID', async () => {
        await expect(
            deleteProductImage(0, validActorId),
        ).rejects.toMatchObject({
            code: 'INVALID_PRODUCT_IMAGE_ID',
        });
    });

    it('should reject when the image does not exist', async () => {
        await expect(
            deleteProductImage(999999, validActorId),
        ).rejects.toMatchObject({
            code: 'PRODUCT_IMAGE_NOT_FOUND',
        });
    });

    it('should not delete the image when actorId is invalid', async () => {
        const originalImages = structuredClone(mockProductImages);
        const originalProduct = structuredClone(mockProducts[0]);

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
    it('should set the selected image as primary', async () => {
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

    it('should unset the previous primary image', async () => {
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

    it('should only change the primary image of the relevant product', async () => {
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

    it('should not update audit fields when the selected image is already primary', async () => {
        const originalProduct = structuredClone(mockProducts[0]);

        const result = await setPrimaryProductImage(
            1,
            999999,
        );

        expect(result.success).toBe(true);
        expect(mockProducts[0]).toEqual(originalProduct);
    });

    it('should update product audit fields after changing the primary image', async () => {
        await setPrimaryProductImage(2, 2);

        expect(mockProducts[0].updatedBy).toBe(2);
        expect(mockProducts[0].updatedAt).not.toBe(
            initialProducts[0].updatedAt,
        );
    });

    it('should reject an invalid image ID', async () => {
        await expect(
            setPrimaryProductImage(0, validActorId),
        ).rejects.toMatchObject({
            code: 'INVALID_PRODUCT_IMAGE_ID',
        });
    });

    it('should reject when the image does not exist', async () => {
        await expect(
            setPrimaryProductImage(999999, validActorId),
        ).rejects.toMatchObject({
            code: 'PRODUCT_IMAGE_NOT_FOUND',
        });
    });

    it('should reject an invalid actor ID when the primary image changes', async () => {
        const originalImages = structuredClone(mockProductImages);
        const originalProduct = structuredClone(mockProducts[0]);

        await expect(
            setPrimaryProductImage(2, 999999),
        ).rejects.toMatchObject({
            code: 'USER_NOT_FOUND',
        });

        expect(mockProductImages).toEqual(originalImages);
        expect(mockProducts[0]).toEqual(originalProduct);
    });
});
