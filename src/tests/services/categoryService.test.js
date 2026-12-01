
import { beforeEach, describe, expect, it } from 'vitest';

import { mockCategories } from '../../mock/categories';
import { mockProducts } from '../../mock/products';
import { mockUsers } from '../../mock/users';

import {
    getCategories,
    getCategoryById,
    createCategory,
    updateCategory,
    deleteCategory,
} from '../../services/categoryService';

// Preserve initial mock data
const initialCategories = structuredClone(mockCategories);
const initialProducts = structuredClone(mockProducts);
const initialUsers = structuredClone(mockUsers);

// Restore mock data before each test
beforeEach(() => {
    mockCategories.splice(
        0,
        mockCategories.length,
        ...structuredClone(initialCategories),
    );

    mockProducts.splice(
        0,
        mockProducts.length,
        ...structuredClone(initialProducts),
    );

    mockUsers.splice(
        0,
        mockUsers.length,
        ...structuredClone(initialUsers),
    );
});

describe('categoryService', () => {
    // Get Categories
    describe('getCategories', () => {
        it('should return all categories with productCount', async () => {
            const response = await getCategories();

            expect(response.success).toBe(true);
            expect(response.data).toHaveLength(mockCategories.length);

            response.data.forEach((category) => {
                expect(category).toHaveProperty('productCount');

                expect(category.productCount).toBe(
                    mockProducts.filter(
                        (product) => product.categoryId === category.id,
                    ).length,
                );
            });
        });

        it('should return categories with default pagination', async () => {
            const response = await getCategories();

            expect(response.data).toHaveLength(6);

            expect(response.meta).toEqual({
                total: 6,
                page: 1,
                pageSize: 10,
                totalPages: 1,
            });
        });

        it('should search categories by name', async () => {
            const category = mockCategories[0];

            const response = await getCategories({
                search: category.name,
            });

            expect(response.data.length).toBeGreaterThan(0);

            expect(
                response.data.every((item) =>
                    item.name.toLowerCase().includes(
                        category.name.toLowerCase(),
                    ),
                ),
            ).toBe(true);
        });

        it('should search categories by description', async () => {
            const category = mockCategories.find(
                (item) => item.description,
            );

            const response = await getCategories({
                search: category.description,
            });

            expect(response.data.length).toBeGreaterThan(0);

            expect(
                response.data.some(
                    (item) => item.id === category.id,
                ),
            ).toBe(true);
        });

        it('should return an empty array when no category matches the search', async () => {
            const response = await getCategories({
                search: 'non-existing-category',
            });

            expect(response.data).toEqual([]);

            expect(response.meta.total).toBe(0);
        });

        it('should paginate categories correctly', async () => {
            const response = await getCategories({
                page: 2,
                pageSize: 2,
            });

            expect(response.data).toHaveLength(2);

            expect(response.meta).toEqual({
                total: 6,
                page: 2,
                pageSize: 2,
                totalPages: 3,
            });
        });

        it('should sort categories by name in ascending order', async () => {
            const response = await getCategories({
                sortBy: 'name',
                sortOrder: 'asc',
            });

            const names = response.data.map(
                (category) => category.name,
            );

            expect(names).toEqual(
                [...names].sort((a, b) => a.localeCompare(b)),
            );
        });

        it('should sort categories by productCount in descending order', async () => {
            const response = await getCategories({
                sortBy: 'productCount',
                sortOrder: 'desc',
            });

            const counts = response.data.map(
                (category) => category.productCount,
            );

            expect(counts).toEqual(
                [...counts].sort((a, b) => b - a),
            );
        });
    });

    // Get Category By ID
    describe('getCategoryById', () => {
        it('should return a category by ID with productCount', async () => {
            const category = mockCategories[0];

            const response = await getCategoryById(category.id);

            expect(response.success).toBe(true);

            expect(response.data.id).toBe(category.id);

            expect(response.data.productCount).toBe(
                mockProducts.filter(
                    (product) => product.categoryId === category.id,
                ).length,
            );
        });

        it('should throw INVALID_CATEGORY_ID for an invalid ID', async () => {
            await expect(
                getCategoryById('invalid'),
            ).rejects.toMatchObject({
                code: 'INVALID_CATEGORY_ID',
            });
        });

        it('should throw CATEGORY_NOT_FOUND for a non-existing category', async () => {
            await expect(
                getCategoryById(99999),
            ).rejects.toMatchObject({
                code: 'CATEGORY_NOT_FOUND',
            });
        });
    });

    // Create Category
    describe('createCategory', () => {
        it('should create a category successfully', async () => {
            const payload = {
                name: 'New Category',
                description: 'New category description',
            };

            const response = await createCategory(payload, 1);

            expect(response.success).toBe(true);

            expect(response.data.name).toBe(payload.name);
            expect(response.data.description).toBe(payload.description);

            expect(response.data.productCount).toBe(0);

            expect(response.data.id).toBeGreaterThan(0);

            expect(response.data.createdAt).toBeDefined();
            expect(response.data.updatedAt).toBeDefined();

            expect(response.data.createdBy).toBe(1);
            expect(response.data.updatedBy).toBe(1);

            expect(mockCategories).toHaveLength(
                initialCategories.length + 1,
            );
        });

        it('should trim category name and description', async () => {
            const response = await createCategory(
                {
                    name: '  New Category  ',
                    description: '  Category description  ',
                },
                1,
            );

            expect(response.data.name).toBe('New Category');

            expect(response.data.description).toBe(
                'Category description',
            );
        });

        it('should create a category with an empty description by default', async () => {
            const response = await createCategory(
                {
                    name: 'New Category',
                },
                1,
            );

            expect(response.data.description).toBe('');
        });

        it('should throw INVALID_CATEGORY_PAYLOAD for an invalid payload', async () => {
            await expect(
                createCategory(null, 1),
            ).rejects.toMatchObject({
                code: 'INVALID_CATEGORY_PAYLOAD',
            });

            await expect(
                createCategory([], 1),
            ).rejects.toMatchObject({
                code: 'INVALID_CATEGORY_PAYLOAD',
            });
        });

        it('should throw INVALID_CATEGORY_NAME for an empty name', async () => {
            await expect(
                createCategory(
                    {
                        name: '   ',
                    },
                    1,
                ),
            ).rejects.toMatchObject({
                code: 'INVALID_CATEGORY_NAME',
            });
        });

        it('should throw DUPLICATE_CATEGORY_NAME for an existing name', async () => {
            await expect(
                createCategory(
                    {
                        name: mockCategories[0].name.toUpperCase(),
                    },
                    1,
                ),
            ).rejects.toMatchObject({
                code: 'DUPLICATE_CATEGORY_NAME',
            });
        });

        it('should throw INVALID_CATEGORY_DESCRIPTION for a non-string description', async () => {
            await expect(
                createCategory(
                    {
                        name: 'New Category',
                        description: 123,
                    },
                    1,
                ),
            ).rejects.toMatchObject({
                code: 'INVALID_CATEGORY_DESCRIPTION',
            });
        });

        it('should throw USER_NOT_FOUND for a non-existing actor', async () => {
            await expect(
                createCategory(
                    {
                        name: 'New Category',
                    },
                    99999,
                ),
            ).rejects.toMatchObject({
                code: 'USER_NOT_FOUND',
            });

            expect(mockCategories).toHaveLength(
                initialCategories.length,
            );
        });
    });

    // Update Category
    describe('updateCategory', () => {
        it('should update category name successfully', async () => {
            const category = mockCategories[0];
            const previousCreatedAt = category.createdAt;
            const previousCreatedBy = category.createdBy;

            const response = await updateCategory(
                category.id,
                {
                    name: 'Updated Category',
                },
                2,
            );

            expect(response.success).toBe(true);

            expect(response.data.name).toBe('Updated Category');

            expect(response.data.createdAt).toBe(
                previousCreatedAt,
            );

            expect(response.data.createdBy).toBe(
                previousCreatedBy,
            );

            expect(response.data.updatedBy).toBe(2);

            expect(response.data.updatedAt).not.toBe(
                category.createdAt,
            );
        });

        it('should update category description successfully', async () => {
            const category = mockCategories[0];

            const response = await updateCategory(
                category.id,
                {
                    description: 'Updated description',
                },
                2,
            );

            expect(response.data.description).toBe(
                'Updated description',
            );

            expect(response.data.updatedBy).toBe(2);
        });

        it('should trim updated name and description', async () => {
            const category = mockCategories[0];

            const response = await updateCategory(
                category.id,
                {
                    name: '  Updated Category  ',
                    description: '  Updated description  ',
                },
                2,
            );

            expect(response.data.name).toBe('Updated Category');

            expect(response.data.description).toBe(
                'Updated description',
            );
        });

        it('should return success without changing audit fields when no changes are provided', async () => {
            const category = mockCategories[0];

            const previousUpdatedAt = category.updatedAt;
            const previousUpdatedBy = category.updatedBy;

            const response = await updateCategory(
                category.id,
                {},
                2,
            );

            expect(response.success).toBe(true);

            expect(response.data.updatedAt).toBe(
                previousUpdatedAt,
            );

            expect(response.data.updatedBy).toBe(
                previousUpdatedBy,
            );
        });

        it('should not validate actorId when there are no actual changes', async () => {
            const category = mockCategories[0];

            const response = await updateCategory(
                category.id,
                {
                    name: category.name,
                },
                99999,
            );

            expect(response.success).toBe(true);

            expect(response.data.name).toBe(category.name);
        });

        it('should throw INVALID_CATEGORY_ID for an invalid ID', async () => {
            await expect(
                updateCategory('invalid', { name: 'Updated' }, 1),
            ).rejects.toMatchObject({
                code: 'INVALID_CATEGORY_ID',
            });
        });

        it('should throw CATEGORY_NOT_FOUND for a non-existing category', async () => {
            await expect(
                updateCategory(99999, { name: 'Updated' }, 1),
            ).rejects.toMatchObject({
                code: 'CATEGORY_NOT_FOUND',
            });
        });

        it('should throw DUPLICATE_CATEGORY_NAME when updating to an existing name', async () => {
            const category = mockCategories[0];
            const anotherCategory = mockCategories[1];

            await expect(
                updateCategory(
                    category.id,
                    {
                        name: anotherCategory.name,
                    },
                    1,
                ),
            ).rejects.toMatchObject({
                code: 'DUPLICATE_CATEGORY_NAME',
            });
        });

        it('should throw USER_NOT_FOUND when actor does not exist during an actual update', async () => {
            const category = mockCategories[0];

            const previousName = category.name;

            await expect(
                updateCategory(
                    category.id,
                    {
                        name: 'Updated Category',
                    },
                    99999,
                ),
            ).rejects.toMatchObject({
                code: 'USER_NOT_FOUND',
            });

            expect(category.name).toBe(previousName);
        });
    });

    // Delete Category
    describe('deleteCategory', () => {
        it('should throw CATEGORY_HAS_PRODUCTS when category has products', async () => {
            const category = mockCategories[0];

            await expect(
                deleteCategory(category.id),
            ).rejects.toMatchObject({
                code: 'CATEGORY_HAS_PRODUCTS',
            });

            expect(
                mockCategories.some(
                    (item) => item.id === category.id,
                ),
            ).toBe(true);
        });

        it('should not allow deleting a category even when its products have zero stock', async () => {
            const category = mockCategories[0];

            mockProducts
                .filter(
                    (product) => product.categoryId === category.id,
                )
                .forEach((product) => {
                    product.stockQuantity = 0;
                });

            await expect(
                deleteCategory(category.id),
            ).rejects.toMatchObject({
                code: 'CATEGORY_HAS_PRODUCTS',
            });

            expect(
                mockCategories.some(
                    (item) => item.id === category.id,
                ),
            ).toBe(true);
        });

        it('should delete a category successfully when it has no products', async () => {
            const category = mockCategories.find(
                (item) => item.id === 6,
            );

            // Move its products to another category
            mockProducts
                .filter(
                    (product) => product.categoryId === category.id,
                )
                .forEach((product) => {
                    product.categoryId = 5;
                });

            const response = await deleteCategory(category.id);

            expect(response.success).toBe(true);

            expect(response.data.id).toBe(category.id);

            expect(response.data.productCount).toBe(0);

            expect(
                mockCategories.some(
                    (item) => item.id === category.id,
                ),
            ).toBe(false);
        });

        it('should throw INVALID_CATEGORY_ID for an invalid ID', async () => {
            await expect(
                deleteCategory('invalid'),
            ).rejects.toMatchObject({
                code: 'INVALID_CATEGORY_ID',
            });
        });

        it('should throw CATEGORY_NOT_FOUND for a non-existing category', async () => {
            await expect(
                deleteCategory(99999),
            ).rejects.toMatchObject({
                code: 'CATEGORY_NOT_FOUND',
            });
        });
    });
});
