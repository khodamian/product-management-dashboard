
import { describe, it, expect, beforeEach } from 'vitest';

import {
    getRoles,
    getRoleById,
    getRolesByUserId,
    getRolesByPermissionId,
    createRole,
    updateRole,
    deleteRole,
} from '../../services/roleService';

import { mockRoles } from '../../mock/roles';
import { mockUsers } from '../../mock/users';
import { mockPermissions } from '../../mock/permissions';
import { availableRoleIcons } from '../../constants/roleIcons';

// --------------------------------------------------
// Initial Mock Data
// --------------------------------------------------

const initialRoles = structuredClone(mockRoles);
const initialUsers = structuredClone(mockUsers);
const initialPermissions = structuredClone(mockPermissions);

// --------------------------------------------------
// Reset Mock Data Before Each Test
// --------------------------------------------------

beforeEach(() => {
    mockRoles.splice(
        0,
        mockRoles.length,
        ...structuredClone(initialRoles),
    );

    mockUsers.splice(
        0,
        mockUsers.length,
        ...structuredClone(initialUsers),
    );

    mockPermissions.splice(
        0,
        mockPermissions.length,
        ...structuredClone(initialPermissions),
    );
});

// --------------------------------------------------
// Get Roles
// --------------------------------------------------

describe('getRoles', () => {

    it('باید فهرست نقش‌ها را با موفقیت برگرداند', async () => {

        const result = await getRoles();

        expect(result.success).toBe(true);

        expect(result.data).toHaveLength(
            Math.min(mockRoles.length, 10),
        );

        expect(result.meta.total).toBe(mockRoles.length);
        expect(result.meta.page).toBe(1);
        expect(result.meta.pageSize).toBe(10);

    });

    it('باید نقش‌ها را بر اساس نام یا توضیحات جست‌وجو کند', async () => {

        const searchValue = mockRoles[0].name;

        const result = await getRoles({
            search: searchValue,
        });

        expect(result.data.length).toBeGreaterThan(0);

        expect(
            result.data.every(
                (role) =>
                    role.name.toLowerCase().includes(
                        searchValue.toLowerCase(),
                    ) ||
                    role.description.toLowerCase().includes(
                        searchValue.toLowerCase(),
                    ),
            ),
        ).toBe(true);

    });

    it('باید در صورت نامعتبر بودن عبارت جست‌وجو خطا بدهد', async () => {

        await expect(
            getRoles({ search: 123 }),
        ).rejects.toMatchObject({
            code: 'INVALID_SEARCH',
        });

    });

    it('باید نقش‌ها را بر اساس فیلد انتخاب‌شده فیلتر کند', async () => {

        const role = mockRoles[0];

        const result = await getRoles({
            filterBy: 'name',
            filterValue: role.name,
        });

        expect(result.data.length).toBeGreaterThan(0);

        expect(
            result.data.every((item) =>
                item.name.toLowerCase().includes(
                    role.name.toLowerCase(),
                ),
            ),
        ).toBe(true);

    });

    it('باید فیلتر کردن بر اساس شناسه نقش را پشتیبانی کند', async () => {

        const role = mockRoles[0];

        const result = await getRoles({
            filterBy: 'id',
            filterValue: role.id,
        });

        expect(result.data).toHaveLength(1);
        expect(result.data[0].id).toBe(role.id);

    });

    it('باید در صورت نامعتبر بودن فیلد فیلتر خطا بدهد', async () => {

        await expect(
            getRoles({
                filterBy: 'invalidField',
                filterValue: 'test',
            }),
        ).rejects.toMatchObject({
            code: 'INVALID_FILTER_FIELD',
        });

    });

    it('باید نقش‌ها را بر اساس وضعیت فعال یا غیرفعال فیلتر کند', async () => {

        const result = await getRoles({
            isActive: true,
        });

        expect(
            result.data.every((role) => role.isActive === true),
        ).toBe(true);

    });

    it('باید نقش‌ها را بر اساس کاربر فیلتر کند', async () => {

        const user = mockUsers[0];

        const result = await getRoles({
            userId: user.id,
        });

        expect(
            result.data.every((role) =>
                role.userIds.includes(user.id),
            ),
        ).toBe(true);

    });

    it('باید برای شناسه کاربر ناموجود خطا بدهد', async () => {

        await expect(
            getRoles({ userId: 999999 }),
        ).rejects.toMatchObject({
            code: 'USER_NOT_FOUND',
        });

    });

    it('باید نقش‌ها را بر اساس مجوز فیلتر کند', async () => {

        const permission = mockPermissions[0];

        const result = await getRoles({
            permissionId: permission.id,
        });

        expect(
            result.data.every((role) =>
                role.permissionIds.includes(permission.id),
            ),
        ).toBe(true);

    });

    it('باید برای شناسه مجوز ناموجود خطا بدهد', async () => {

        await expect(
            getRoles({ permissionId: 999999 }),
        ).rejects.toMatchObject({
            code: 'PERMISSION_NOT_FOUND',
        });

    });

    it('باید نقش‌ها را بر اساس نام مرتب کند', async () => {

        const result = await getRoles({
            sortBy: 'name',
            sortOrder: 'asc',
        });

        const sortedNames = result.data.map((role) => role.name);

        expect(sortedNames).toEqual(
            [...sortedNames].sort((a, b) => a.localeCompare(b)),
        );

    });

    it('باید در صورت نامعتبر بودن فیلد مرتب‌سازی خطا بدهد', async () => {

        await expect(
            getRoles({ sortBy: 'invalidField' }),
        ).rejects.toMatchObject({
            code: 'INVALID_SORT_FIELD',
        });

    });

    it('باید صفحه‌بندی را به درستی انجام دهد', async () => {

        const result = await getRoles({
            page: 1,
            pageSize: 2,
        });

        expect(result.data).toHaveLength(
            Math.min(2, mockRoles.length),
        );

        expect(result.meta.page).toBe(1);
        expect(result.meta.pageSize).toBe(2);

        expect(result.meta.totalPages).toBe(
            Math.ceil(mockRoles.length / 2),
        );

    });

});

// --------------------------------------------------
// Get Role By ID
// --------------------------------------------------

describe('getRoleById', () => {

    it('باید نقش را با شناسه معتبر برگرداند', async () => {

        const role = mockRoles[0];

        const result = await getRoleById(role.id);

        expect(result.success).toBe(true);
        expect(result.data.id).toBe(role.id);
        expect(result.data.name).toBe(role.name);

    });

    it('باید برای شناسه نامعتبر خطا بدهد', async () => {

        await expect(
            getRoleById(-1),
        ).rejects.toMatchObject({
            code: 'INVALID_ROLE_ID',
        });

    });

    it('باید برای نقش ناموجود خطا بدهد', async () => {

        await expect(
            getRoleById(999999),
        ).rejects.toMatchObject({
            code: 'ROLE_NOT_FOUND',
        });

    });

});

// --------------------------------------------------
// Get Roles By User ID
// --------------------------------------------------

describe('getRolesByUserId', () => {

    it('باید نقش‌های مرتبط با کاربر را برگرداند', async () => {

        const user = mockUsers[0];

        const result = await getRolesByUserId(user.id);

        expect(result.success).toBe(true);

        expect(
            result.data.every((role) =>
                role.userIds.includes(user.id),
            ),
        ).toBe(true);

    });

    it('باید برای کاربر ناموجود خطا بدهد', async () => {

        await expect(
            getRolesByUserId(999999),
        ).rejects.toMatchObject({
            code: 'USER_NOT_FOUND',
        });

    });

    it('باید برای شناسه نامعتبر کاربر خطا بدهد', async () => {

        await expect(
            getRolesByUserId(0),
        ).rejects.toMatchObject({
            code: 'INVALID_USER_ID',
        });

    });

});

// --------------------------------------------------
// Get Roles By Permission ID
// --------------------------------------------------

describe('getRolesByPermissionId', () => {

    it('باید نقش‌های مرتبط با مجوز را برگرداند', async () => {

        const permission = mockPermissions[0];

        const result = await getRolesByPermissionId(permission.id);

        expect(result.success).toBe(true);

        expect(
            result.data.every((role) =>
                role.permissionIds.includes(permission.id),
            ),
        ).toBe(true);

    });

    it('باید برای مجوز ناموجود خطا بدهد', async () => {

        await expect(
            getRolesByPermissionId(999999),
        ).rejects.toMatchObject({
            code: 'PERMISSION_NOT_FOUND',
        });

    });

    it('باید برای شناسه نامعتبر مجوز خطا بدهد', async () => {

        await expect(
            getRolesByPermissionId(0),
        ).rejects.toMatchObject({
            code: 'INVALID_PERMISSION_ID',
        });

    });

});

// --------------------------------------------------
// Create Role
// --------------------------------------------------

describe('createRole', () => {

    it('باید نقش جدید را با موفقیت ایجاد کند', async () => {

        const result = await createRole(
            {
                name: 'Test Role',
                description: 'Test Description',
            },
            1,
        );

        expect(result.success).toBe(true);
        expect(result.data.name).toBe('Test Role');
        expect(result.data.description).toBe('Test Description');
        expect(result.data.isActive).toBe(true);
        expect(mockRoles).toContainEqual(result.data);

    });

    it('باید شناسه جدید را به صورت خودکار ایجاد کند', async () => {

        const expectedId =
            Math.max(0, ...mockRoles.map((role) => role.id)) + 1;

        const result = await createRole(
            {
                name: 'New Test Role',
            },
            1,
        );

        expect(result.data.id).toBe(expectedId);

    });

    it('باید تمام اطلاعات Audit را هنگام ایجاد نقش ثبت کند', async () => {

        const result = await createRole(
            {
                name: 'Audit Test Role',
            },
            1,
        );

        expect(result.success).toBe(true);

        expect(result.data.createdBy).toBe(1);
        expect(result.data.updatedBy).toBe(1);

        expect(
            Number.isNaN(new Date(result.data.createdAt).getTime()),
        ).toBe(false);

        expect(
            Number.isNaN(new Date(result.data.updatedAt).getTime()),
        ).toBe(false);

        expect(result.data.updatedAt).toBe(
            result.data.createdAt,
        );

    });

    it('نباید نقش بدون actorId ایجاد کند', async () => {

        await expect(
            createRole({
                name: 'Missing Actor Role',
            }),
        ).rejects.toMatchObject({
            code: 'INVALID_ACTOR_ID',
        });

    });

    it('نباید نقش با actorId نامعتبر ایجاد کند و داده‌ها را تغییر دهد', async () => {

        const rolesBeforeCreate = structuredClone(mockRoles);
        const usersBeforeCreate = structuredClone(mockUsers);
        const permissionsBeforeCreate = structuredClone(mockPermissions);

        await expect(
            createRole(
                {
                    name: 'Invalid Actor Role',
                },
                9999,
            ),
        ).rejects.toMatchObject({
            code: 'ACTOR_NOT_FOUND',
        });

        expect(mockRoles).toEqual(rolesBeforeCreate);
        expect(mockUsers).toEqual(usersBeforeCreate);
        expect(mockPermissions).toEqual(permissionsBeforeCreate);

    });

    it.each([null, 0])(
        'نباید نقش با actorId برابر %s ایجاد کند',
        async (actorId) => {

            await expect(
                createRole(
                    {
                        name: 'Invalid Actor Role',
                    },
                    actorId,
                ),
            ).rejects.toMatchObject({
                code: 'INVALID_ACTOR_ID',
            });

        },
    );

    it('باید نام نقش را الزامی بداند', async () => {

        await expect(
            createRole(
                {},
                1,
            ),
        ).rejects.toMatchObject({
            code: 'INVALID_ROLE_NAME',
        });

    });

    it('باید نام خالی یا فاصله را رد کند', async () => {

        await expect(
            createRole(
                { name: '   ' },
                1,
            ),
        ).rejects.toMatchObject({
            code: 'INVALID_ROLE_NAME',
        });

    });

    it('باید نام تکراری را رد کند', async () => {

        await expect(
            createRole(
                {
                    name: mockRoles[0].name,
                },
                1,
            ),
        ).rejects.toMatchObject({
            code: 'DUPLICATE_ROLE_NAME',
        });

    });

    it('باید نام تکراری با حروف بزرگ و کوچک متفاوت را رد کند', async () => {

        await expect(
            createRole(
                {
                    name: mockRoles[0].name.toUpperCase(),
                },
                1,
            ),
        ).rejects.toMatchObject({
            code: 'DUPLICATE_ROLE_NAME',
        });

    });

    it('باید آیکن نامعتبر را رد کند', async () => {

        await expect(
            createRole(
                {
                    name: 'Icon Test Role',
                    iconName: 'InvalidIcon',
                },
                1,
            ),
        ).rejects.toMatchObject({
            code: 'INVALID_ROLE_ICON',
        });

    });

    it('باید وضعیت نامعتبر نقش را رد کند', async () => {

        await expect(
            createRole(
                {
                    name: 'Status Test Role',
                    isActive: 'true',
                },
                1,
            ),
        ).rejects.toMatchObject({
            code: 'INVALID_ROLE_STATUS',
        });

    });

    it('باید نوع نامعتبر userIds را رد کند', async () => {

        await expect(
            createRole(
                {
                    name: 'User IDs Test',
                    userIds: '1',
                },
                1,
            ),
        ).rejects.toMatchObject({
            code: 'INVALID_USER_IDS',
        });

    });

    it('باید نوع نامعتبر permissionIds را رد کند', async () => {

        await expect(
            createRole(
                {
                    name: 'Permission IDs Test',
                    permissionIds: '1',
                },
                1,
            ),
        ).rejects.toMatchObject({
            code: 'INVALID_PERMISSION_IDS',
        });

    });

    it('باید شناسه نامعتبر کاربر را رد کند', async () => {

        await expect(
            createRole(
                {
                    name: 'Invalid User Test',
                    userIds: [0],
                },
                1,
            ),
        ).rejects.toMatchObject({
            code: 'INVALID_USER_IDS',
        });

    });

    it('باید کاربر ناموجود را رد کند', async () => {

        await expect(
            createRole(
                {
                    name: 'Missing User Test',
                    userIds: [999999],
                },
                1,
            ),
        ).rejects.toMatchObject({
            code: 'USER_NOT_FOUND',
        });

    });

    it('باید کاربر غیرفعال را رد کند', async () => {

        const inactiveUser = mockUsers.find(
            (user) => user.isActive !== true,
        );

        if (!inactiveUser) {
            return;
        }

        await expect(
            createRole(
                {
                    name: 'Inactive User Test',
                    userIds: [inactiveUser.id],
                },
                1,
            ),
        ).rejects.toMatchObject({
            code: 'INACTIVE_USER',
        });

    });

    it('باید مجوز ناموجود را رد کند', async () => {

        await expect(
            createRole(
                {
                    name: 'Missing Permission Test',
                    permissionIds: [999999],
                },
                1,
            ),
        ).rejects.toMatchObject({
            code: 'PERMISSION_NOT_FOUND',
        });

    });

    it('باید ارتباط نقش جدید را با کاربران و مجوزها همگام‌سازی کند', async () => {

        const activeUser = mockUsers.find(
            (user) => user.isActive === true,
        );

        const permission = mockPermissions[0];

        const result = await createRole(
            {
                name: 'Relationship Test Role',
                iconName: availableRoleIcons[0],
                userIds: [activeUser.id],
                permissionIds: [permission.id],
            },
            1,
        );

        const newRole = result.data;

        expect(newRole.userIds).toContain(activeUser.id);
        expect(newRole.permissionIds).toContain(permission.id);

        expect(activeUser.roleIds).toContain(newRole.id);
        expect(permission.roleIds).toContain(newRole.id);

        // بررسی Audit موجودیت‌های متأثر
        expect(activeUser.updatedBy).toBe(1);
        expect(activeUser.updatedAt).toBeDefined();

        expect(permission.updatedBy).toBe(1);
        expect(permission.updatedAt).toBeDefined();

        // بررسی Audit نقش جدید
        expect(newRole.createdBy).toBe(1);
        expect(newRole.updatedBy).toBe(1);

    });

    it('باید شناسه‌های تکراری کاربران و مجوزها را حذف کند', async () => {

        const activeUser = mockUsers.find(
            (user) => user.isActive === true,
        );

        const permission = mockPermissions[0];

        const result = await createRole(
            {
                name: 'Duplicate IDs Test',
                userIds: [activeUser.id, activeUser.id],
                permissionIds: [permission.id, permission.id],
            },
            1,
        );

        expect(result.data.userIds).toEqual([activeUser.id]);
        expect(result.data.permissionIds).toEqual([permission.id]);

    });

});

// --------------------------------------------------
// Update Role
// --------------------------------------------------

describe('updateRole', () => {

    it('باید اطلاعات نقش را با موفقیت ویرایش کند', async () => {

        const role = mockRoles[0];

        const result = await updateRole(
            role.id,
            {
                name: 'Updated Role Name',
                description: 'Updated Description',
            },
            1,
        );

        expect(result.success).toBe(true);
        expect(result.data.name).toBe('Updated Role Name');
        expect(result.data.description).toBe('Updated Description');

    });

    it('باید فقط فیلدهای ارسال‌شده را تغییر دهد', async () => {

        const role = mockRoles[0];

        const originalName = role.name;
        const originalIconName = role.iconName;
        const originalIsActive = role.isActive;

        const result = await updateRole(
            role.id,
            {
                description: 'Only Description Updated',
            },
            1,
        );

        expect(result.data.description).toBe(
            'Only Description Updated',
        );

        expect(result.data.name).toBe(originalName);
        expect(result.data.iconName).toBe(originalIconName);
        expect(result.data.isActive).toBe(originalIsActive);

    });

    it('باید اجازه حفظ نام فعلی نقش را بدهد', async () => {

        const role = mockRoles[0];

        const result = await updateRole(role.id, {
            name: role.name,
        });

        expect(result.data.name).toBe(role.name);

    });

    it('باید اطلاعات ایجاد را هنگام ویرایش حفظ کند', async () => {

        const role = mockRoles[0];

        const roleBeforeUpdate = structuredClone(role);

        const result = await updateRole(
            role.id,
            {
                description: 'Audit Preservation Test',
            },
            1,
        );

        expect(result.success).toBe(true);

        expect(result.data.createdBy).toBe(
            roleBeforeUpdate.createdBy,
        );

        expect(result.data.createdAt).toBe(
            roleBeforeUpdate.createdAt,
        );

        expect(result.data.updatedBy).toBe(1);

        expect(result.data.updatedAt).toBeDefined();

        expect(
            Number.isNaN(new Date(result.data.updatedAt).getTime()),
        ).toBe(false);

    });

    it('نباید در ویرایش بدون تغییر واقعی، اطلاعات Audit را تغییر دهد', async () => {

        const role = mockRoles[0];

        const roleBeforeUpdate = structuredClone(role);

        const result = await updateRole(role.id, {
            name: role.name,
        });

        expect(result.success).toBe(true);

        expect(result.data.updatedBy).toBe(
            roleBeforeUpdate.updatedBy,
        );

        expect(result.data.updatedAt).toBe(
            roleBeforeUpdate.updatedAt,
        );

    });

    it('باید نام تکراری نقش دیگر را رد کند', async () => {

        const role = mockRoles[0];
        const anotherRole = mockRoles[1];

        await expect(
            updateRole(
                role.id,
                {
                    name: anotherRole.name,
                },
                1,
            ),
        ).rejects.toMatchObject({
            code: 'DUPLICATE_ROLE_NAME',
        });

    });

    it('باید آیکن نامعتبر را رد کند', async () => {

        const role = mockRoles[0];

        await expect(
            updateRole(
                role.id,
                {
                    iconName: 'InvalidIcon',
                },
                1,
            ),
        ).rejects.toMatchObject({
            code: 'INVALID_ROLE_ICON',
        });

    });

    it('باید کاربر ناموجود را رد کند', async () => {

        const role = mockRoles[0];

        await expect(
            updateRole(
                role.id,
                {
                    userIds: [999999],
                },
                1,
            ),
        ).rejects.toMatchObject({
            code: 'USER_NOT_FOUND',
        });

    });

    it('باید کاربر غیرفعال را رد کند', async () => {

        const role = mockRoles[0];

        const inactiveUser = mockUsers.find(
            (user) => user.isActive !== true,
        );

        if (!inactiveUser) {
            return;
        }

        await expect(
            updateRole(
                role.id,
                {
                    userIds: [inactiveUser.id],
                },
                1,
            ),
        ).rejects.toMatchObject({
            code: 'INACTIVE_USER',
        });

    });

    it('باید مجوز ناموجود را رد کند', async () => {

        const role = mockRoles[0];

        await expect(
            updateRole(
                role.id,
                {
                    permissionIds: [999999],
                },
                1,
            ),
        ).rejects.toMatchObject({
            code: 'PERMISSION_NOT_FOUND',
        });

    });

    it('نباید در صورت نامعتبر بودن اطلاعات، تغییرات قبلی را اعمال کند', async () => {

        const role = mockRoles[0];

        const rolesBeforeUpdate = structuredClone(mockRoles);
        const usersBeforeUpdate = structuredClone(mockUsers);
        const permissionsBeforeUpdate = structuredClone(mockPermissions);

        await expect(
            updateRole(
                role.id,
                {
                    name: 'Changed Name',
                    permissionIds: [999999],
                },
                1,
            ),
        ).rejects.toMatchObject({
            code: 'PERMISSION_NOT_FOUND',
        });

        expect(mockRoles).toEqual(rolesBeforeUpdate);
        expect(mockUsers).toEqual(usersBeforeUpdate);
        expect(mockPermissions).toEqual(permissionsBeforeUpdate);

    });

    it('نباید نقش را بدون actorId ویرایش کند', async () => {

        await expect(
            updateRole(
                mockRoles[0].id,
                {
                    name: 'Updated Role Without Actor',
                },
            ),
        ).rejects.toMatchObject({
            code: 'INVALID_ACTOR_ID',
        });

    });

    it('نباید با actorId نامعتبر نقش را ویرایش کند و داده‌ها را تغییر دهد', async () => {

        const rolesBeforeUpdate = structuredClone(mockRoles);
        const usersBeforeUpdate = structuredClone(mockUsers);
        const permissionsBeforeUpdate = structuredClone(mockPermissions);

        await expect(
            updateRole(
                mockRoles[0].id,
                {
                    name: 'Updated Role With Invalid Actor',
                },
                9999,
            ),
        ).rejects.toMatchObject({
            code: 'ACTOR_NOT_FOUND',
        });

        expect(mockRoles).toEqual(rolesBeforeUpdate);
        expect(mockUsers).toEqual(usersBeforeUpdate);
        expect(mockPermissions).toEqual(permissionsBeforeUpdate);

    });

    it.each([null, 0])(
        'نباید نقش را با actorId برابر %s ویرایش کند',
        async (actorId) => {

            await expect(
                updateRole(
                    mockRoles[0].id,
                    {
                        name: 'Updated Role With Invalid Actor',
                    },
                    actorId,
                ),
            ).rejects.toMatchObject({
                code: 'INVALID_ACTOR_ID',
            });

        },
    );

    it('باید ارتباط کاربران را هنگام ویرایش همگام‌سازی کند', async () => {

        const role = mockRoles[0];

        const activeUser = mockUsers.find(
            (user) => user.isActive === true,
        );

        const usersBeforeUpdate = structuredClone(mockUsers);

        const result = await updateRole(
            role.id,
            {
                userIds: [activeUser.id],
            },
            1,
        );

        expect(result.data.userIds).toEqual([activeUser.id]);
        expect(activeUser.roleIds).toContain(role.id);

        // بررسی Audit کاربر متأثر
        expect(activeUser.updatedBy).toBe(1);
        expect(activeUser.updatedAt).toBeDefined();

        // بررسی حذف ارتباط از کاربران قبلی
        mockUsers.forEach((user) => {

            if (user.id !== activeUser.id) {
                expect(user.roleIds).not.toContain(role.id);
            }

        });

        // بررسی Audit کاربران بدون تغییر
        usersBeforeUpdate.forEach((oldUser) => {

            if (
                oldUser.id !== activeUser.id &&
                !oldUser.roleIds.includes(role.id)
            ) {
                const currentUser = mockUsers.find(
                    (user) => user.id === oldUser.id,
                );

                expect(currentUser.updatedBy).toBe(oldUser.updatedBy);
                expect(currentUser.updatedAt).toBe(oldUser.updatedAt);
            }

        });

    });

    it('باید ارتباط مجوزها را هنگام ویرایش همگام‌سازی کند', async () => {

        const role = mockRoles[0];

        const permission = mockPermissions[0];

        const permissionsBeforeUpdate = structuredClone(mockPermissions);

        const result = await updateRole(
            role.id,
            {
                permissionIds: [permission.id],
            },
            1,
        );

        expect(result.data.permissionIds).toEqual([permission.id]);
        expect(permission.roleIds).toContain(role.id);

        // بررسی Audit مجوز متأثر
        expect(permission.updatedBy).toBe(1);
        expect(permission.updatedAt).toBeDefined();

        // بررسی حذف ارتباط از مجوزهای قبلی
        mockPermissions.forEach((item) => {

            if (item.id !== permission.id) {
                expect(item.roleIds).not.toContain(role.id);
            }

        });

        // بررسی Audit مجوزهای بدون تغییر
        permissionsBeforeUpdate.forEach((oldPermission) => {

            if (
                oldPermission.id !== permission.id &&
                !oldPermission.roleIds.includes(role.id)
            ) {
                const currentPermission = mockPermissions.find(
                    (item) => item.id === oldPermission.id,
                );

                expect(currentPermission.updatedBy).toBe(
                    oldPermission.updatedBy,
                );

                expect(currentPermission.updatedAt).toBe(
                    oldPermission.updatedAt,
                );
            }

        });

    });

    it('باید اطلاعات حسابرسی را هنگام ویرایش به‌روزرسانی کند', async () => {

        const role = mockRoles[0];

        const result = await updateRole(
            role.id,
            {
                description: 'Audit Update',
            },
            1,
        );

        expect(result.data.updatedBy).toBe(1);
        expect(result.data.updatedAt).toBeDefined();

        expect(
            Number.isNaN(new Date(result.data.updatedAt).getTime()),
        ).toBe(false);

    });

    it('باید برای شناسه نامعتبر نقش خطا بدهد', async () => {

        await expect(
            updateRole(
                0,
                { name: 'Test' },
                1,
            ),
        ).rejects.toMatchObject({
            code: 'INVALID_ROLE_ID',
        });

    });

    it('باید برای نقش ناموجود خطا بدهد', async () => {

        await expect(
            updateRole(
                999999,
                { name: 'Test' },
                1,
            ),
        ).rejects.toMatchObject({
            code: 'ROLE_NOT_FOUND',
        });

    });

});

// --------------------------------------------------
// Delete Role
// --------------------------------------------------

describe('deleteRole', () => {

    it('باید نقش را با موفقیت حذف کند', async () => {

        const role = mockRoles[0];

        const result = await deleteRole(role.id, 1);

        expect(result.success).toBe(true);

        expect(
            mockRoles.some((item) => item.id === role.id),
        ).toBe(false);

    });

    it('باید ارتباط نقش حذف‌شده را از کاربران پاک و Audit آن‌ها را به‌روزرسانی کند', async () => {

        const role = mockRoles[0];

        const affectedUserIds = [...role.userIds];

        await deleteRole(role.id, 1);

        // بررسی حذف ارتباط
        mockUsers.forEach((user) => {
            expect(user.roleIds).not.toContain(role.id);
        });

        // بررسی Audit کاربران متأثر
        affectedUserIds.forEach((userId) => {

            const user = mockUsers.find(
                (item) => item.id === userId,
            );

            expect(user.updatedBy).toBe(1);
            expect(user.updatedAt).toBeDefined();

        });

    });

    it('باید ارتباط نقش حذف‌شده را از مجوزها پاک و Audit آن‌ها را به‌روزرسانی کند', async () => {

        const role = mockRoles[0];

        const affectedPermissionIds = [...role.permissionIds];

        await deleteRole(role.id, 1);

        // بررسی حذف ارتباط
        mockPermissions.forEach((permission) => {
            expect(permission.roleIds).not.toContain(role.id);
        });

        // بررسی Audit مجوزهای متأثر
        affectedPermissionIds.forEach((permissionId) => {

            const permission = mockPermissions.find(
                (item) => item.id === permissionId,
            );

            expect(permission.updatedBy).toBe(1);
            expect(permission.updatedAt).toBeDefined();

        });

    });

    it('نباید نقش را بدون actorId حذف کند', async () => {

        await expect(
            deleteRole(mockRoles[0].id),
        ).rejects.toMatchObject({
            code: 'INVALID_ACTOR_ID',
        });

    });

    it('نباید با actorId نامعتبر نقش را حذف کند و داده‌ها را تغییر دهد', async () => {

        const rolesBeforeDelete = structuredClone(mockRoles);
        const usersBeforeDelete = structuredClone(mockUsers);
        const permissionsBeforeDelete = structuredClone(mockPermissions);

        await expect(
            deleteRole(mockRoles[0].id, 9999),
        ).rejects.toMatchObject({
            code: 'ACTOR_NOT_FOUND',
        });

        expect(mockRoles).toEqual(rolesBeforeDelete);
        expect(mockUsers).toEqual(usersBeforeDelete);
        expect(mockPermissions).toEqual(permissionsBeforeDelete);

    });

    it.each([null, 0])(
        'نباید نقش را با actorId برابر %s حذف کند',
        async (actorId) => {

            await expect(
                deleteRole(mockRoles[0].id, actorId),
            ).rejects.toMatchObject({
                code: 'INVALID_ACTOR_ID',
            });

        },
    );

    it('باید برای شناسه نامعتبر خطا بدهد', async () => {

        await expect(
            deleteRole(0, 1),
        ).rejects.toMatchObject({
            code: 'INVALID_ROLE_ID',
        });

    });

    it('باید برای نقش ناموجود خطا بدهد', async () => {

        await expect(
            deleteRole(999999, 1),
        ).rejects.toMatchObject({
            code: 'ROLE_NOT_FOUND',
        });

    });

});
