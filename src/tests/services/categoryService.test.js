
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
        describe('General search', () => {
            it('should return the categories list successfully', async () => {
                const result = await getCategories();

                expect(result.success).toBe(true);
                expect(result.data).toHaveLength(mockCategories.length);
                expect(result.meta.total).toBe(mockCategories.length);
                expect(result.meta.page).toBe(1);
                expect(result.meta.pageSize).toBe(10);
            });

            it('should search categories by name', async () => {
                const category = mockCategories[0];

                const result = await getCategories({
                    search: category.name,
                });

                expect(result.data.length).toBeGreaterThan(0);
                expect(
                    result.data.every((item) =>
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

                const searchTerm = category.description.slice(0, 3);

                const result = await getCategories({
                    search: searchTerm,
                });

                expect(result.data.length).toBeGreaterThan(0);
                expect(
                    result.data.some((item) => item.id === category.id),
                ).toBe(true);
            });

            it('should be case-insensitive when searching', async () => {
                const category = mockCategories[0];

                const result = await getCategories({
                    search: category.name.toUpperCase(),
                });

                expect(
                    result.data.some((item) => item.id === category.id),
                ).toBe(true);
            });

            it('should return an empty list when no category matches search', async () => {
                const result = await getCategories({
                    search: 'non-existing-category',
                });

                expect(result.data).toEqual([]);
                expect(result.meta.total).toBe(0);
            });

            it('should ignore leading and trailing spaces in search', async () => {
                const category = mockCategories[0];

                const result = await getCategories({
                    search: `  ${category.name}  `,
                });

                expect(
                    result.data.some((item) => item.id === category.id),
                ).toBe(true);
            });

            it('should reject a non-string search value', async () => {
                await expect(
                    getCategories({ search: 123 }),
                ).rejects.toMatchObject({
                    code: 'INVALID_SEARCH',
                });
            });
        });

        describe('Text filters', () => {
            it('should filter categories by name using contains', async () => {
                const category = mockCategories[0];
                const filterValue = category.name.slice(0, 3);

                const result = await getCategories({
                    filterBy: 'name',
                    filterOperator: 'contains',
                    filterValue,
                    pageSize: mockCategories.length,
                });

                expect(
                    result.data.some((item) => item.id === category.id),
                ).toBe(true);

                expect(
                    result.data.every((item) =>
                        item.name.toLowerCase().includes(
                            filterValue.toLowerCase(),
                        ),
                    ),
                ).toBe(true);
            });

            it('should filter categories by name using equals', async () => {
                const category = mockCategories[0];

                const result = await getCategories({
                    filterBy: 'name',
                    filterOperator: 'equals',
                    filterValue: category.name,
                });

                expect(result.data).toHaveLength(1);
                expect(result.data[0].id).toBe(category.id);
            });

            it('should perform case-insensitive exact matching for name', async () => {
                const category = mockCategories[0];

                const result = await getCategories({
                    filterBy: 'name',
                    filterOperator: 'equals',
                    filterValue: category.name.toUpperCase(),
                });

                expect(result.data).toHaveLength(1);
                expect(result.data[0].id).toBe(category.id);
            });

            it('should filter categories by description using contains', async () => {
                const category = mockCategories.find(
                    (item) => item.description,
                );

                const filterValue = category.description.slice(0, 3);

                const result = await getCategories({
                    filterBy: 'description',
                    filterOperator: 'contains',
                    filterValue,
                    pageSize: mockCategories.length,
                });

                expect(
                    result.data.some((item) => item.id === category.id),
                ).toBe(true);
            });

            it('should filter categories by description using equals', async () => {
                const category = mockCategories.find(
                    (item) => item.description,
                );

                const result = await getCategories({
                    filterBy: 'description',
                    filterOperator: 'equals',
                    filterValue: category.description,
                });

                expect(
                    result.data.some((item) => item.id === category.id),
                ).toBe(true);
            });
        });

        describe('ID filter', () => {
            it('should filter categories by ID using equals', async () => {
                const category = mockCategories[0];

                const result = await getCategories({
                    filterBy: 'id',
                    filterOperator: 'equals',
                    filterValue: category.id,
                });

                expect(result.data).toHaveLength(1);
                expect(result.data[0].id).toBe(category.id);
            });

            it('should reject an invalid ID filter value', async () => {
                await expect(
                    getCategories({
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
                    getCategories({
                        filterBy: 'id',
                        filterOperator: 'greaterThan',
                        filterValue: 1,
                    }),
                ).rejects.toMatchObject({
                    code: 'INVALID_FILTER_OPERATOR',
                });
            });
        });

        describe('Product count filter', () => {
            it('should filter categories by productCount using equals', async () => {
                const result = await getCategories({
                    filterBy: 'productCount',
                    filterOperator: 'equals',
                    filterValue: 0,
                    pageSize: mockCategories.length,
                });

                expect(
                    result.data.every(
                        (category) => category.productCount === 0,
                    ),
                ).toBe(true);
            });

            it('should filter categories by productCount using greaterThan', async () => {
                const result = await getCategories({
                    filterBy: 'productCount',
                    filterOperator: 'greaterThan',
                    filterValue: 0,
                    pageSize: mockCategories.length,
                });

                expect(result.data.length).toBeGreaterThan(0);

                expect(
                    result.data.every(
                        (category) => category.productCount > 0,
                    ),
                ).toBe(true);
            });

            it('should filter categories by productCount using lessThan', async () => {
                const result = await getCategories({
                    filterBy: 'productCount',
                    filterOperator: 'lessThan',
                    filterValue: 100,
                    pageSize: mockCategories.length,
                });

                expect(
                    result.data.every(
                        (category) => category.productCount < 100,
                    ),
                ).toBe(true);
            });

            it('should reject contains operator for productCount', async () => {
                await expect(
                    getCategories({
                        filterBy: 'productCount',
                        filterOperator: 'contains',
                        filterValue: 1,
                    }),
                ).rejects.toMatchObject({
                    code: 'INVALID_FILTER_OPERATOR',
                });
            });

            it('should reject a negative productCount filter value', async () => {
                await expect(
                    getCategories({
                        filterBy: 'productCount',
                        filterOperator: 'equals',
                        filterValue: -1,
                    }),
                ).rejects.toMatchObject({
                    code: 'INVALID_FILTER_VALUE',
                });
            });

            it('should reject a non-numeric productCount filter value', async () => {
                await expect(
                    getCategories({
                        filterBy: 'productCount',
                        filterOperator: 'equals',
                        filterValue: 'invalid',
                    }),
                ).rejects.toMatchObject({
                    code: 'INVALID_FILTER_VALUE',
                });
            });
        });

        describe('Date filters', () => {
            it('should filter categories by createdAt using greaterThan', async () => {
                const latestTimestamp = Math.max(
                    ...mockCategories.map((category) =>
                        new Date(category.createdAt).getTime(),
                    ),
                );

                const filterValue = new Date(
                    latestTimestamp - 24 * 60 * 60 * 1000,
                ).toISOString();

                const result = await getCategories({
                    filterBy: 'createdAt',
                    filterOperator: 'greaterThan',
                    filterValue,
                    pageSize: mockCategories.length,
                });

                expect(result.data.length).toBeGreaterThan(0);

                expect(
                    result.data.every(
                        (category) =>
                            new Date(category.createdAt) >
                            new Date(filterValue),
                    ),
                ).toBe(true);
            });

            it('should filter categories by createdAt using lessThan', async () => {
                const latestTimestamp = Math.max(
                    ...mockCategories.map((category) =>
                        new Date(category.createdAt).getTime(),
                    ),
                );

                const filterValue = new Date(
                    latestTimestamp + 24 * 60 * 60 * 1000,
                ).toISOString();

                const result = await getCategories({
                    filterBy: 'createdAt',
                    filterOperator: 'lessThan',
                    filterValue,
                    pageSize: mockCategories.length,
                });

                expect(result.data).toHaveLength(mockCategories.length);

                expect(
                    result.data.every(
                        (category) =>
                            new Date(category.createdAt) <
                            new Date(filterValue),
                    ),
                ).toBe(true);
            });

            it('should filter categories by updatedAt using greaterThan', async () => {
                const latestTimestamp = Math.max(
                    ...mockCategories.map((category) =>
                        new Date(category.updatedAt).getTime(),
                    ),
                );

                const filterValue = new Date(
                    latestTimestamp - 24 * 60 * 60 * 1000,
                ).toISOString();

                const result = await getCategories({
                    filterBy: 'updatedAt',
                    filterOperator: 'greaterThan',
                    filterValue,
                    pageSize: mockCategories.length,
                });

                expect(result.data.length).toBeGreaterThan(0);

                expect(
                    result.data.every(
                        (category) =>
                            new Date(category.updatedAt) >
                            new Date(filterValue),
                    ),
                ).toBe(true);
            });

            it('should reject an invalid date filter value', async () => {
                await expect(
                    getCategories({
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
                    getCategories({
                        filterBy: 'createdAt',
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
                    getCategories({
                        filterBy: 'invalidField',
                        filterValue: 'test',
                    }),
                ).rejects.toMatchObject({
                    code: 'INVALID_FILTER_FIELD',
                });
            });

            it('should reject an invalid filter operator', async () => {
                await expect(
                    getCategories({
                        filterBy: 'name',
                        filterOperator: 'invalidOperator',
                        filterValue: 'test',
                    }),
                ).rejects.toMatchObject({
                    code: 'INVALID_FILTER_OPERATOR',
                });
            });

            it('should reject an empty filter value', async () => {
                await expect(
                    getCategories({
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
                const category = mockCategories.find(
                    (item) => item.description,
                );

                const result = await getCategories({
                    search: category.name,
                    filterBy: 'name',
                    filterOperator: 'equals',
                    filterValue: category.name,
                });

                expect(result.data).toHaveLength(1);
                expect(result.data[0].id).toBe(category.id);
            });
        });

        describe('Sorting', () => {
            it('should sort categories by name in ascending order', async () => {
                const result = await getCategories({
                    sortBy: 'name',
                    sortOrder: 'asc',
                    pageSize: mockCategories.length,
                });

                for (let i = 1; i < result.data.length; i++) {
                    expect(
                        result.data[i - 1].name <= result.data[i].name,
                    ).toBe(true);
                }
            });

            it('should sort categories by productCount in descending order', async () => {
                const result = await getCategories({
                    sortBy: 'productCount',
                    sortOrder: 'desc',
                    pageSize: mockCategories.length,
                });

                for (let i = 1; i < result.data.length; i++) {
                    expect(
                        result.data[i - 1].productCount >=
                        result.data[i].productCount,
                    ).toBe(true);
                }
            });

            it('should reject an invalid sort field', async () => {
                await expect(
                    getCategories({
                        sortBy: 'invalidField',
                    }),
                ).rejects.toMatchObject({
                    code: 'INVALID_SORT_FIELD',
                });
            });

            it('should reject an invalid sort order', async () => {
                await expect(
                    getCategories({
                        sortOrder: 'invalid',
                    }),
                ).rejects.toMatchObject({
                    code: 'INVALID_SORT_ORDER',
                });
            });
        });

        describe('Pagination', () => {
            it('should return the first page of categories', async () => {
                const result = await getCategories({
                    page: 1,
                    pageSize: 2,
                });

                expect(result.data).toHaveLength(2);
                expect(result.meta.page).toBe(1);
                expect(result.meta.pageSize).toBe(2);
            });

            it('should return the second page of categories', async () => {
                const result = await getCategories({
                    page: 2,
                    pageSize: 2,
                });

                expect(result.data).toHaveLength(2);
                expect(result.meta.page).toBe(2);
            });

            it('should return an empty list for an out-of-range page', async () => {
                const result = await getCategories({
                    page: 100,
                    pageSize: 2,
                });

                expect(result.data).toEqual([]);
            });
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
