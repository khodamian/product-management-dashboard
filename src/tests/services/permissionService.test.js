
import { describe, it, expect, beforeEach } from 'vitest';

import { mockPermissions } from '../../mock/permissions';
import { mockRoles } from '../../mock/roles';

import {
    getPermissions,
    getPermissionById,
    getPermissionsByRoleId,
    createPermission,
    updatePermission,
    deletePermission,
} from '../../services/permissionService';

// ذخیره نسخه اولیه داده‌ها
const initialPermissions = structuredClone(mockPermissions);
const initialRoles = structuredClone(mockRoles);

// بازگرداندن داده‌ها به وضعیت اولیه
beforeEach(() => {
    mockPermissions.splice(
        0,
        mockPermissions.length,
        ...structuredClone(initialPermissions),
    );

    mockRoles.splice(
        0,
        mockRoles.length,
        ...structuredClone(initialRoles),
    );
});


describe('getPermissions', () => {
    it('should return the permissions list successfully', async () => {
        const result = await getPermissions();

        expect(result.success).toBe(true);
        expect(result.data).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    id: expect.any(Number),
                    name: expect.any(String),
                }),
            ]),
        );
        expect(result.meta.total).toBe(mockPermissions.length);
    });

    it('should return permissions with default pagination', async () => {
        const result = await getPermissions();

        expect(result.meta.page).toBe(1);
        expect(result.meta.pageSize).toBe(10);
        expect(result.data).toHaveLength(
            Math.min(10, mockPermissions.length),
        );
    });

    it('should search permissions by name', async () => {
        const permission = mockPermissions[0];

        const result = await getPermissions({
            search: permission.name,
        });

        expect(
            result.data.some((item) => item.id === permission.id),
        ).toBe(true);
    });

    it('should search permissions by resource', async () => {
        const permission = mockPermissions[0];

        const result = await getPermissions({
            search: permission.resource,
        });

        expect(
            result.data.some((item) => item.id === permission.id),
        ).toBe(true);
    });

    it('should search permissions by action', async () => {
        const permission = mockPermissions[0];

        const result = await getPermissions({
            search: permission.action,
        });

        expect(
            result.data.some((item) => item.id === permission.id),
        ).toBe(true);
    });

    it('should search permissions by description', async () => {
        const permission = mockPermissions.find(
            (item) => item.description?.trim(),
        );

        if (!permission) return;

        const result = await getPermissions({
            search: permission.description,
        });

        expect(
            result.data.some((item) => item.id === permission.id),
        ).toBe(true);
    });

    it('should search permissions case-insensitively', async () => {
        const permission = mockPermissions[0];

        const result = await getPermissions({
            search: permission.name.toUpperCase(),
        });

        expect(
            result.data.some((item) => item.id === permission.id),
        ).toBe(true);
    });

    it('should return an empty list when search has no match', async () => {
        const result = await getPermissions({
            search: 'non-existing-permission',
        });

        expect(result.data).toEqual([]);
        expect(result.meta.total).toBe(0);
    });

    it('should filter permissions by name using contains', async () => {
        const permission = mockPermissions[0];

        const result = await getPermissions({
            filterBy: 'name',
            filterOperator: 'contains',
            filterValue: permission.name.slice(0, 3),
        });

        expect(
            result.data.some((item) => item.id === permission.id),
        ).toBe(true);
    });

    it('should filter permissions by name using equals', async () => {
        const permission = mockPermissions[0];

        const result = await getPermissions({
            filterBy: 'name',
            filterOperator: 'equals',
            filterValue: permission.name,
        });

        expect(result.data).toHaveLength(1);
        expect(result.data[0].id).toBe(permission.id);
    });

    it('should filter permissions by name using case-insensitive equals', async () => {
        const permission = mockPermissions[0];

        const result = await getPermissions({
            filterBy: 'name',
            filterOperator: 'equals',
            filterValue: permission.name.toUpperCase(),
        });

        expect(result.data).toHaveLength(1);
        expect(result.data[0].id).toBe(permission.id);
    });

    it('should filter permissions by resource using contains', async () => {
        const permission = mockPermissions[0];

        const result = await getPermissions({
            filterBy: 'resource',
            filterOperator: 'contains',
            filterValue: permission.resource.slice(0, 2),
        });

        expect(
            result.data.some((item) => item.id === permission.id),
        ).toBe(true);
    });

    it('should filter permissions by action using equals', async () => {
        const permission = mockPermissions[0];

        const result = await getPermissions({
            filterBy: 'action',
            filterOperator: 'equals',
            filterValue: permission.action,
        });

        expect(
            result.data.every(
                (item) => item.action.toLowerCase() ===
                    permission.action.toLowerCase(),
            ),
        ).toBe(true);
    });

    it('should filter permissions by description using contains', async () => {
        const permission = mockPermissions.find(
            (item) => item.description?.trim(),
        );

        if (!permission) return;

        const result = await getPermissions({
            filterBy: 'description',
            filterOperator: 'contains',
            filterValue: permission.description.slice(0, 3),
        });

        expect(
            result.data.some((item) => item.id === permission.id),
        ).toBe(true);
    });

    it('should filter permissions by id using equals', async () => {
        const permission = mockPermissions[0];

        const result = await getPermissions({
            filterBy: 'id',
            filterOperator: 'equals',
            filterValue: String(permission.id),
        });

        expect(result.data).toHaveLength(1);
        expect(result.data[0].id).toBe(permission.id);
    });

    it('should filter permissions by role name using contains', async () => {
        const permission = mockPermissions.find(
            (item) => item.roleIds?.length > 0,
        );

        if (!permission) return;

        const role = mockRoles.find(
            (item) => permission.roleIds.includes(item.id),
        );

        if (!role) return;

        const result = await getPermissions({
            filterBy: 'role',
            filterOperator: 'contains',
            filterValue: role.name.slice(0, 3),
        });

        expect(
            result.data.some((item) => item.id === permission.id),
        ).toBe(true);
    });

    it('should filter permissions by role name using equals', async () => {
        const permission = mockPermissions.find(
            (item) => item.roleIds?.length > 0,
        );

        if (!permission) return;

        const role = mockRoles.find(
            (item) => permission.roleIds.includes(item.id),
        );

        if (!role) return;

        const result = await getPermissions({
            filterBy: 'role',
            filterOperator: 'equals',
            filterValue: role.name,
        });

        expect(
            result.data.some((item) => item.id === permission.id),
        ).toBe(true);
    });

    it('should filter permissions by createdAt using equals', async () => {
        const permission = mockPermissions[0];

        const result = await getPermissions({
            filterBy: 'createdAt',
            filterOperator: 'equals',
            filterValue: permission.createdAt,
        });

        expect(
            result.data.some((item) => item.id === permission.id),
        ).toBe(true);
    });

    it('should filter permissions by createdAt using greaterThan', async () => {
        const timestamps = mockPermissions.map(
            (item) => Date.parse(item.createdAt),
        );

        const filterValue = new Date(
            Math.min(...timestamps) - 24 * 60 * 60 * 1000,
        ).toISOString();

        const result = await getPermissions({
            filterBy: 'createdAt',
            filterOperator: 'greaterThan',
            filterValue,
            pageSize: mockPermissions.length,
        });

        expect(result.data).toHaveLength(mockPermissions.length);

        expect(
            result.data.every(
                (item) => Date.parse(item.createdAt) > Date.parse(filterValue),
            ),
        ).toBe(true);
    });

    it('should filter permissions by createdAt using lessThan', async () => {
        const timestamps = mockPermissions.map(
            (item) => Date.parse(item.createdAt),
        );

        const filterValue = new Date(
            Math.max(...timestamps) + 24 * 60 * 60 * 1000,
        ).toISOString();

        const result = await getPermissions({
            filterBy: 'createdAt',
            filterOperator: 'lessThan',
            filterValue,
            pageSize: mockPermissions.length,
        });

        expect(result.data).toHaveLength(mockPermissions.length);

        expect(
            result.data.every(
                (item) => Date.parse(item.createdAt) < Date.parse(filterValue),
            ),
        ).toBe(true);
    });

    it('should filter permissions by updatedAt using greaterThan', async () => {
        const timestamps = mockPermissions.map(
            (item) => Date.parse(item.updatedAt),
        );

        const filterValue = new Date(
            Math.min(...timestamps) - 24 * 60 * 60 * 1000,
        ).toISOString();

        const result = await getPermissions({
            filterBy: 'updatedAt',
            filterOperator: 'greaterThan',
            filterValue,
            pageSize: mockPermissions.length,
        });

        expect(result.data).toHaveLength(mockPermissions.length);

        expect(
            result.data.every(
                (item) => Date.parse(item.updatedAt) > Date.parse(filterValue),
            ),
        ).toBe(true);
    });

    it('should reject an unsupported filter field', async () => {
        await expect(
            getPermissions({
                filterBy: 'unknownField',
                filterValue: 'test',
            }),
        ).rejects.toMatchObject({
            code: 'INVALID_FILTER_FIELD',
        });
    });

    it('should reject an unsupported filter operator', async () => {
        await expect(
            getPermissions({
                filterBy: 'name',
                filterOperator: 'startsWith',
                filterValue: 'test',
            }),
        ).rejects.toMatchObject({
            code: 'INVALID_FILTER_OPERATOR',
        });
    });

    it('should reject contains operator for id', async () => {
        await expect(
            getPermissions({
                filterBy: 'id',
                filterOperator: 'contains',
                filterValue: '1',
            }),
        ).rejects.toMatchObject({
            code: 'INVALID_FILTER_OPERATOR',
        });
    });

    it('should reject greaterThan operator for role', async () => {
        await expect(
            getPermissions({
                filterBy: 'role',
                filterOperator: 'greaterThan',
                filterValue: 'admin',
            }),
        ).rejects.toMatchObject({
            code: 'INVALID_FILTER_OPERATOR',
        });
    });

    it('should reject contains operator for createdAt', async () => {
        await expect(
            getPermissions({
                filterBy: 'createdAt',
                filterOperator: 'contains',
                filterValue: '2026',
            }),
        ).rejects.toMatchObject({
            code: 'INVALID_FILTER_OPERATOR',
        });
    });

    it('should reject invalid id filter value', async () => {
        await expect(
            getPermissions({
                filterBy: 'id',
                filterOperator: 'equals',
                filterValue: 'invalid',
            }),
        ).rejects.toMatchObject({
            code: 'INVALID_FILTER_VALUE',
        });
    });

    it('should reject invalid date filter value', async () => {
        await expect(
            getPermissions({
                filterBy: 'createdAt',
                filterOperator: 'equals',
                filterValue: 'invalid-date',
            }),
        ).rejects.toMatchObject({
            code: 'INVALID_FILTER_VALUE',
        });
    });

    it('should combine search and field filter', async () => {
        const permission = mockPermissions[0];

        const result = await getPermissions({
            search: permission.name,
            filterBy: 'name',
            filterOperator: 'equals',
            filterValue: permission.name,
        });

        expect(result.data).toHaveLength(1);
        expect(result.data[0].id).toBe(permission.id);
    });

    it('should sort permissions by name ascending', async () => {
        const result = await getPermissions({
            sortBy: 'name',
            sortOrder: 'asc',
            pageSize: 100,
        });

        const expected = [...result.data].sort((a, b) =>
            a.name.localeCompare(b.name),
        );

        expect(result.data.map((item) => item.id)).toEqual(
            expected.map((item) => item.id),
        );
    });

    it('should sort permissions by name descending', async () => {
        const result = await getPermissions({
            sortBy: 'name',
            sortOrder: 'desc',
            pageSize: 100,
        });

        const expected = [...result.data].sort((a, b) =>
            b.name.localeCompare(a.name),
        );

        expect(result.data.map((item) => item.id)).toEqual(
            expected.map((item) => item.id),
        );
    });

    it('should reject an unsupported sort field', async () => {
        await expect(
            getPermissions({
                sortBy: 'unknownField',
            }),
        ).rejects.toMatchObject({
            code: 'INVALID_SORT_FIELD',
        });
    });

    it('should reject an unsupported sort order', async () => {
        await expect(
            getPermissions({
                sortOrder: 'random',
            }),
        ).rejects.toMatchObject({
            code: 'INVALID_SORT_ORDER',
        });
    });

    it('should paginate permissions correctly', async () => {
        const result = await getPermissions({
            page: 2,
            pageSize: 3,
        });

        expect(result.meta.page).toBe(2);
        expect(result.meta.pageSize).toBe(3);
        expect(result.data).toHaveLength(
            Math.min(3, Math.max(0, mockPermissions.length - 3)),
        );
    });

    it('should return an empty list when page is out of range', async () => {
        const result = await getPermissions({
            page: 100,
            pageSize: 10,
        });

        expect(result.data).toEqual([]);
    });
});


describe('getPermissionById', () => {

    it('باید مجوز دارای شناسه ۱ را پیدا کند', async () => {

        const result = await getPermissionById(1);

        expect(result.success).toBe(true);
        expect(result.data.id).toBe(1);

    });

    it('باید برای شناسه ناموجود خطا ایجاد کند', async () => {

        await expect(
            getPermissionById(9999),
        ).rejects.toMatchObject({
            code: 'PERMISSION_NOT_FOUND',
        });

    });

});

describe('createPermission', () => {

    it('باید مجوز جدید را با اطلاعات Audit ایجاد کند', async () => {

        const result = await createPermission({
            name: 'Test Permission',
            resource: 'test-resource',
            action: 'view',
            description: 'مجوز آزمایشی',
            roleIds: [1],
            actorId: 1,
        });

        expect(result.success).toBe(true);

        const createdPermission = mockPermissions.find(
            (permission) => permission.name === 'Test Permission',
        );

        expect(createdPermission).toBeDefined();

        // بررسی اطلاعات ایجاد و ویرایش
        expect(createdPermission.createdBy).toBe(1);
        expect(createdPermission.updatedBy).toBe(1);

        // بررسی معتبر بودن تاریخ‌های Audit
        expect(
            Number.isNaN(new Date(createdPermission.createdAt).getTime()),
        ).toBe(false);

        expect(
            Number.isNaN(new Date(createdPermission.updatedAt).getTime()),
        ).toBe(false);

        expect(createdPermission.updatedAt).toBe(
            createdPermission.createdAt,
        );

        // بررسی ارتباط مجوز و نقش
        expect(createdPermission.roleIds).toContain(1);

        const role = mockRoles.find(
            (role) => role.id === 1,
        );

        expect(role.permissionIds).toContain(createdPermission.id);

        // بررسی به‌روزرسانی Audit نقش متأثر
        expect(role.updatedBy).toBe(1);
        expect(role.updatedAt).toBeDefined();

    });

    it('نباید مجوز بدون actorId ایجاد کند', async () => {

        await expect(
            createPermission({
                name: 'Missing Actor Permission',
                resource: 'test-resource',
                action: 'view',
                description: 'تست نبودن عامل',
                roleIds: [],
            }),
        ).rejects.toMatchObject({
            code: 'INVALID_ACTOR_ID',
        });

    });

    it('نباید مجوز با actorId نامعتبر ایجاد کند و داده‌ها را تغییر دهد', async () => {

        const permissionsBeforeCreate = structuredClone(mockPermissions);
        const rolesBeforeCreate = structuredClone(mockRoles);

        await expect(
            createPermission({
                name: 'Invalid Actor Permission',
                resource: 'test-resource',
                action: 'view',
                description: 'تست عامل نامعتبر',
                roleIds: [1],
                actorId: 9999,
            }),
        ).rejects.toMatchObject({
            code: 'ACTOR_NOT_FOUND',
        });

        expect(mockPermissions).toEqual(permissionsBeforeCreate);
        expect(mockRoles).toEqual(rolesBeforeCreate);

    });

    it.each([null, 0])(
        'نباید مجوز با actorId برابر %s ایجاد کند',
        async (actorId) => {

            await expect(
                createPermission({
                    name: 'Invalid Actor Permission',
                    resource: 'test-resource',
                    action: 'view',
                    description: 'تست عامل نامعتبر',
                    roleIds: [],
                    actorId,
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_ACTOR_ID',
            });

        },
    );

    it('نباید مجوز با resource و action تکراری ایجاد کند', async () => {

        await expect(
            createPermission({
                name: 'Duplicate Permission',
                resource: 'dashboard',
                action: 'view',
                description: 'مجوز تکراری',
                roleIds: [],
                actorId: 1,
            }),
        ).rejects.toMatchObject({
            code: 'DUPLICATE_PERMISSION',
        });

    });

    it('نباید مجوز را با شناسه نقش نامعتبر ایجاد کند', async () => {

        await expect(
            createPermission({
                name: 'Invalid Role Permission',
                resource: 'test-resource',
                action: 'view',
                description: 'تست نقش نامعتبر',
                roleIds: [9999],
                actorId: 1,
            }),
        ).rejects.toMatchObject({
            code: 'ROLE_NOT_FOUND',
        });

    });

});

describe('updatePermission', () => {

    it('باید اطلاعات مجوز را ویرایش و Audit را به‌روزرسانی کند', async () => {

        const permissionBeforeUpdate = structuredClone(
            mockPermissions.find((item) => item.id === 1),
        );

        const result = await updatePermission(1, {
            name: 'Updated Permission',
            actorId: 1,
        });

        expect(result.success).toBe(true);

        const permission = mockPermissions.find(
            (item) => item.id === 1,
        );

        expect(permission.name).toBe('Updated Permission');

        // اطلاعات ایجاد نباید تغییر کنند
        expect(permission.createdBy).toBe(
            permissionBeforeUpdate.createdBy,
        );

        expect(permission.createdAt).toBe(
            permissionBeforeUpdate.createdAt,
        );

        // اطلاعات آخرین ویرایش باید به‌روزرسانی شوند
        expect(permission.updatedBy).toBe(1);
        expect(permission.updatedAt).toBeDefined();

        expect(
            Number.isNaN(new Date(permission.updatedAt).getTime()),
        ).toBe(false);

    });

    it('باید هنگام ویرایش roleIds، ارتباط مجوز و نقش‌ها را همگام‌سازی کند', async () => {

        const permissionBeforeUpdate = structuredClone(
            mockPermissions.find((item) => item.id === 1),
        );

        const rolesBeforeUpdate = structuredClone(mockRoles);

        const affectedRoleIds = new Set([
            ...permissionBeforeUpdate.roleIds,
            2,
        ]);

        const result = await updatePermission(1, {
            roleIds: [2],
            actorId: 1,
        });

        expect(result.success).toBe(true);

        const permission = mockPermissions.find(
            (item) => item.id === 1,
        );

        const oldRole = mockRoles.find(
            (role) => role.id === 1,
        );

        const newRole = mockRoles.find(
            (role) => role.id === 2,
        );

        // بررسی تغییر roleIds در Permission
        expect(permission.roleIds).toEqual([2]);

        // بررسی حذف Permission از نقش قبلی
        expect(oldRole.permissionIds).not.toContain(1);

        // بررسی اضافه شدن Permission به نقش جدید
        expect(newRole.permissionIds).toContain(1);

        // بررسی به‌روزرسانی Audit نقش‌های متأثر
        expect(oldRole.updatedBy).toBe(1);
        expect(oldRole.updatedAt).toBeDefined();

        expect(newRole.updatedBy).toBe(1);
        expect(newRole.updatedAt).toBeDefined();

        // نقش‌هایی که ارتباطشان با مجوز تغییر نکرده است
        const unaffectedRoles = rolesBeforeUpdate.filter(
            (role) => !affectedRoleIds.has(role.id),
        );

        unaffectedRoles.forEach((oldRole) => {

            const currentRole = mockRoles.find(
                (role) => role.id === oldRole.id,
            );

            expect(currentRole.updatedBy).toBe(oldRole.updatedBy);
            expect(currentRole.updatedAt).toBe(oldRole.updatedAt);

        });

    });

    it('نباید برای ویرایش بدون تغییر واقعی، اطلاعات Audit را تغییر دهد', async () => {

        const permissionBeforeUpdate = structuredClone(
            mockPermissions.find((item) => item.id === 1),
        );

        const result = await updatePermission(1, {
            name: permissionBeforeUpdate.name,
        });

        expect(result.success).toBe(true);

        const permission = mockPermissions.find(
            (item) => item.id === 1,
        );

        expect(permission.updatedBy).toBe(
            permissionBeforeUpdate.updatedBy,
        );

        expect(permission.updatedAt).toBe(
            permissionBeforeUpdate.updatedAt,
        );

    });

    it('نباید مجوز را بدون actorId ویرایش کند', async () => {

        await expect(
            updatePermission(1, {
                name: 'Updated Permission',
            }),
        ).rejects.toMatchObject({
            code: 'INVALID_ACTOR_ID',
        });

    });

    it('نباید با actorId نامعتبر مجوز را ویرایش کند و داده‌ها را تغییر دهد', async () => {

        const permissionsBeforeUpdate = structuredClone(mockPermissions);
        const rolesBeforeUpdate = structuredClone(mockRoles);

        await expect(
            updatePermission(1, {
                name: 'Updated Permission',
                actorId: 9999,
            }),
        ).rejects.toMatchObject({
            code: 'ACTOR_NOT_FOUND',
        });

        expect(mockPermissions).toEqual(permissionsBeforeUpdate);
        expect(mockRoles).toEqual(rolesBeforeUpdate);

    });

    it('نباید مجوز با شناسه ناموجود را ویرایش کند', async () => {

        await expect(
            updatePermission(9999, {
                name: 'Updated Permission',
                actorId: 1,
            }),
        ).rejects.toMatchObject({
            code: 'PERMISSION_NOT_FOUND',
        });

    });

});

describe('deletePermission', () => {

    it('باید مجوز را حذف و Audit نقش‌های متأثر را به‌روزرسانی کند', async () => {

        const result = await deletePermission(1, 1);

        expect(result.success).toBe(true);

        expect(
            mockPermissions.some(
                (permission) => permission.id === 1,
            ),
        ).toBe(false);

        expect(
            mockRoles.every(
                (role) => !role.permissionIds.includes(1),
            ),
        ).toBe(true);

        // نقش‌هایی که ارتباطشان با مجوز حذف‌شده تغییر کرده است
        const affectedRoles = initialRoles.filter(
            (role) => role.permissionIds.includes(1),
        );

        affectedRoles.forEach((initialRole) => {

            const role = mockRoles.find(
                (item) => item.id === initialRole.id,
            );

            expect(role.updatedBy).toBe(1);
            expect(role.updatedAt).toBeDefined();

        });

    });

    it('نباید مجوز را بدون actorId حذف کند', async () => {

        await expect(
            deletePermission(1),
        ).rejects.toMatchObject({
            code: 'INVALID_ACTOR_ID',
        });

    });

    it('نباید با actorId نامعتبر مجوز را حذف کند و داده‌ها را تغییر دهد', async () => {

        const permissionsBeforeDelete = structuredClone(mockPermissions);
        const rolesBeforeDelete = structuredClone(mockRoles);

        await expect(
            deletePermission(1, 9999),
        ).rejects.toMatchObject({
            code: 'ACTOR_NOT_FOUND',
        });

        expect(mockPermissions).toEqual(permissionsBeforeDelete);
        expect(mockRoles).toEqual(rolesBeforeDelete);

    });

    it('نباید مجوز با شناسه ناموجود را حذف کند', async () => {

        await expect(
            deletePermission(9999, 1),
        ).rejects.toMatchObject({
            code: 'PERMISSION_NOT_FOUND',
        });

    });

});

describe('getPermissionsByRoleId', () => {

    it('باید مجوزهای متعلق به نقش را برگرداند', async () => {

        const result = await getPermissionsByRoleId(1);

        expect(result.success).toBe(true);

        expect(
            result.data.every(
                (permission) => permission.roleIds.includes(1),
            ),
        ).toBe(true);

    });

});
