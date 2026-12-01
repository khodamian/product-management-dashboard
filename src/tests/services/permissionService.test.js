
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

    it('باید فهرست مجوزها را با موفقیت برگرداند', async () => {

        const result = await getPermissions();

        expect(result.success).toBe(true);
        expect(Array.isArray(result.data)).toBe(true);
        expect(result.data.length).toBeGreaterThan(0);

    });

    it('باید مجوزها را بر اساس resource فیلتر کند', async () => {

        const result = await getPermissions({
            resource: 'dashboard',
        });

        expect(result.success).toBe(true);

        expect(
            result.data.every(
                (permission) => permission.resource === 'dashboard',
            ),
        ).toBe(true);

    });

    it('باید تعداد نتایج صفحه را محدود کند', async () => {

        const result = await getPermissions({
            page: 1,
            pageSize: 2,
        });

        expect(result.data.length).toBeLessThanOrEqual(2);
        expect(result.meta.page).toBe(1);
        expect(result.meta.pageSize).toBe(2);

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
