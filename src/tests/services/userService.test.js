
import { beforeEach, describe, expect, it } from 'vitest';

import {
    getUsers,
    getUserById,
    createUser,
    updateUser,
    updateUserStatus,
    deleteUser,
} from '../../services/userService';

import { mockUsers } from '../../mock/users';
import { mockRoles } from '../../mock/roles';


// Preserve original mock data
const originalUsers = structuredClone(mockUsers);
const originalRoles = structuredClone(mockRoles);


// Restore mock data before each test
const restoreMockData = (target, original) => {
    target.splice(
        0,
        target.length,
        ...structuredClone(original),
    );
};


// Get valid test fixtures
const getActor = () => mockUsers[0];

const getTargetUser = () => mockUsers[1] ?? mockUsers[0];

const getExistingRole = () => mockRoles[0];


// Common test payload
const createValidUserPayload = (overrides = {}) => ({
    firstName: 'Test',
    lastName: 'User',
    username: '__vitest_new_user__',
    initialPassword: 'TestPassword123',
    email: '',
    phoneNumber: '',
    roleIds: [],
    isActive: true,
    actorId: getActor().id,
    ...overrides,
});


// User Service Tests

describe('userService', () => {
    beforeEach(() => {
        restoreMockData(mockUsers, originalUsers);
        restoreMockData(mockRoles, originalRoles);
    });


    // Get Users

    describe('getUsers', () => {
        it('should return the users list successfully', async () => {
            const result = await getUsers();

            expect(result.success).toBe(true);
            expect(result.data).toBeInstanceOf(Array);
            expect(result.meta).toBeDefined();
            expect(result.message).toBe('فهرست کاربران دریافت شد.');
        });

        it('should not expose passwordHash', async () => {
            const result = await getUsers();

            result.data.forEach((user) => {
                expect(user).not.toHaveProperty('passwordHash');
            });
        });

        it('should search users by username', async () => {
            const user = mockUsers[0];

            const result = await getUsers({
                search: user.username,
            });

            expect(result.data.length).toBeGreaterThan(0);

            expect(
                result.data.some(
                    (item) => item.id === user.id,
                ),
            ).toBe(true);
        });

        it('should search users without case sensitivity', async () => {
            const user = mockUsers[0];

            const result = await getUsers({
                search: user.username.toUpperCase(),
            });

            expect(
                result.data.some(
                    (item) => item.id === user.id,
                ),
            ).toBe(true);
        });

        it('should filter users by active status', async () => {
            const result = await getUsers({
                isActive: true,
            });

            expect(
                result.data.every(
                    (user) => user.isActive === true,
                ),
            ).toBe(true);
        });

        it('should filter users by inactive status', async () => {
            const result = await getUsers({
                isActive: false,
            });

            expect(
                result.data.every(
                    (user) => user.isActive === false,
                ),
            ).toBe(true);
        });

        it('should filter users by role ID', async () => {
            const role = getExistingRole();

            const result = await getUsers({
                roleId: role.id,
            });

            expect(
                result.data.every(
                    (user) => user.roleIds.includes(role.id),
                ),
            ).toBe(true);
        });

        it('should reject an invalid role ID filter', async () => {
            await expect(
                getUsers({
                    roleId: -1,
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_ROLE_ID',
            });
        });

        it('should reject an invalid search value', async () => {
            await expect(
                getUsers({
                    search: 123,
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_SEARCH',
            });
        });

        it('should reject an invalid sort field', async () => {
            await expect(
                getUsers({
                    sortBy: 'invalidField',
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_SORT_FIELD',
            });
        });

        it('should sort users by username in ascending order', async () => {
            const result = await getUsers({
                sortBy: 'username',
                sortOrder: 'asc',
            });

            const usernames = result.data.map(
                (user) => user.username,
            );

            expect(usernames).toEqual(
                [...usernames].sort((a, b) =>
                    a.localeCompare(b),
                ),
            );
        });

        it('should sort users by username in descending order', async () => {
            const result = await getUsers({
                sortBy: 'username',
                sortOrder: 'desc',
            });

            const usernames = result.data.map(
                (user) => user.username,
            );

            expect(usernames).toEqual(
                [...usernames].sort((a, b) =>
                    b.localeCompare(a),
                ),
            );
        });

        it('should return paginated users', async () => {
            const result = await getUsers({
                page: 1,
                pageSize: 2,
            });

            expect(result.data).toHaveLength(
                Math.min(2, result.meta.total),
            );

            expect(result.meta.page).toBe(1);
            expect(result.meta.pageSize).toBe(2);
        });

        it('should normalize invalid pagination values', async () => {
            const result = await getUsers({
                page: -1,
                pageSize: 0,
            });

            expect(result.meta.page).toBe(1);
            expect(result.meta.pageSize).toBe(10);
        });
    });


    // Get User By ID

    describe('getUserById', () => {
        it('should return a user by ID', async () => {
            const user = getActor();

            const result = await getUserById(user.id);

            expect(result.success).toBe(true);
            expect(result.data.id).toBe(user.id);
            expect(result.data).not.toHaveProperty('passwordHash');
        });

        it('should accept a numeric string ID', async () => {
            const user = getActor();

            const result = await getUserById(
                String(user.id),
            );

            expect(result.data.id).toBe(user.id);
        });

        it('should reject an invalid user ID', async () => {
            await expect(
                getUserById(-1),
            ).rejects.toMatchObject({
                code: 'INVALID_USER_ID',
            });
        });

        it('should reject a non-numeric user ID', async () => {
            await expect(
                getUserById('invalid'),
            ).rejects.toMatchObject({
                code: 'INVALID_USER_ID',
            });
        });

        it('should reject a non-existing user ID', async () => {
            const result = Math.max(
                0,
                ...mockUsers.map((user) => user.id),
            ) + 100;

            await expect(
                getUserById(result),
            ).rejects.toMatchObject({
                code: 'USER_NOT_FOUND',
            });
        });
    });


    // Create User

    describe('createUser', () => {
        it('should create a new user successfully', async () => {
            const result = await createUser(
                createValidUserPayload(),
            );

            expect(result.success).toBe(true);
            expect(result.data.username).toBe(
                '__vitest_new_user__',
            );

            expect(result.data.firstName).toBe('Test');
            expect(result.data.lastName).toBe('User');
            expect(result.data.isActive).toBe(true);

            expect(result.data).not.toHaveProperty(
                'passwordHash',
            );

            expect(mockUsers).toHaveLength(
                originalUsers.length + 1,
            );
        });

        it('should normalize username to lowercase', async () => {
            const result = await createUser(
                createValidUserPayload({
                    username: '__VITEST_NEW_USER__',
                }),
            );

            expect(result.data.username).toBe(
                '__vitest_new_user__',
            );
        });

        it('should normalize email', async () => {
            const result = await createUser(
                createValidUserPayload({
                    email: '  TEST@EXAMPLE.COM  ',
                }),
            );

            expect(result.data.email).toBe(
                'test@example.com',
            );
        });

        it('should normalize Iranian phone number', async () => {
            const result = await createUser(
                createValidUserPayload({
                    phoneNumber: '+989123456789',
                }),
            );

            expect(result.data.phoneNumber).toBe(
                '09123456789',
            );
        });

        it('should normalize Persian phone number digits', async () => {
            const result = await createUser(
                createValidUserPayload({
                    phoneNumber: '۰۹۱۲۳۴۵۶۷۸۹',
                }),
            );

            expect(result.data.phoneNumber).toBe(
                '09123456789',
            );
        });

        it('should assign roles to a newly created active user', async () => {
            const role = getExistingRole();

            const result = await createUser(
                createValidUserPayload({
                    roleIds: [role.id],
                }),
            );

            expect(result.data.roleIds).toContain(role.id);

            expect(role.userIds).toContain(
                result.data.id,
            );
        });

        it('should reject an inactive user with assigned roles', async () => {
            const role = getExistingRole();

            await expect(
                createUser(
                    createValidUserPayload({
                        isActive: false,
                        roleIds: [role.id],
                    }),
                ),
            ).rejects.toMatchObject({
                code: 'INACTIVE_USER_ROLE_ASSIGNMENT',
            });

            expect(mockUsers).toHaveLength(
                originalUsers.length,
            );
        });

        it('should reject an invalid payload', async () => {
            await expect(
                createUser(null),
            ).rejects.toMatchObject({
                code: 'INVALID_PAYLOAD',
            });
        });

        it('should reject missing required fields', async () => {
            await expect(
                createUser({
                    actorId: getActor().id,
                }),
            ).rejects.toMatchObject({
                code: 'REQUIRED_FIELDS',
            });
        });

        it('should reject an invalid account status', async () => {
            await expect(
                createUser(
                    createValidUserPayload({
                        isActive: 'yes',
                    }),
                ),
            ).rejects.toMatchObject({
                code: 'INVALID_USER_STATUS',
            });
        });

        it('should reject an invalid email', async () => {
            await expect(
                createUser(
                    createValidUserPayload({
                        email: 'invalid-email',
                    }),
                ),
            ).rejects.toMatchObject({
                code: 'INVALID_EMAIL',
            });
        });

        it('should reject an invalid phone number', async () => {
            await expect(
                createUser(
                    createValidUserPayload({
                        phoneNumber: '12345',
                    }),
                ),
            ).rejects.toMatchObject({
                code: 'INVALID_PHONE_NUMBER',
            });
        });

        it('should reject a duplicate username', async () => {
            await expect(
                createUser(
                    createValidUserPayload({
                        username: mockUsers[0].username,
                    }),
                ),
            ).rejects.toMatchObject({
                code: 'DUPLICATE_USERNAME',
            });
        });

        it('should reject a duplicate email', async () => {
            const existingEmail = mockUsers.find(
                (user) => user.email,
            )?.email;

            if (!existingEmail) return;

            await expect(
                createUser(
                    createValidUserPayload({
                        email: existingEmail,
                    }),
                ),
            ).rejects.toMatchObject({
                code: 'DUPLICATE_EMAIL',
            });
        });

        it('should reject an invalid role ID', async () => {
            await expect(
                createUser(
                    createValidUserPayload({
                        roleIds: [-1],
                    }),
                ),
            ).rejects.toMatchObject({
                code: 'INVALID_ROLE_ID',
            });
        });

        it('should reject a non-existing role ID', async () => {
            await expect(
                createUser(
                    createValidUserPayload({
                        roleIds: [999999],
                    }),
                ),
            ).rejects.toMatchObject({
                code: 'ROLE_NOT_FOUND',
            });
        });

        it('should reject an invalid actor ID', async () => {
            await expect(
                createUser(
                    createValidUserPayload({
                        actorId: -1,
                    }),
                ),
            ).rejects.toMatchObject({
                code: 'INVALID_USER_ID',
            });
        });
    });


    // Update User

    describe('updateUser', () => {
        it('should update user information successfully', async () => {
            const user = getTargetUser();

            const result = await updateUser(user.id, {
                firstName: 'Updated',
                actorId: getActor().id,
            });

            expect(result.success).toBe(true);
            expect(result.data.firstName).toBe('Updated');
        });

        it('should normalize updated username', async () => {
            const user = getTargetUser();

            const result = await updateUser(user.id, {
                username: '__UPDATED_USER__',
                actorId: getActor().id,
            });

            expect(result.data.username).toBe(
                '__updated_user__',
            );
        });

        it('should update email and phone number', async () => {
            const user = getTargetUser();

            const result = await updateUser(user.id, {
                email: 'UPDATED@EXAMPLE.COM',
                phoneNumber: '+989123456789',
                actorId: getActor().id,
            });

            expect(result.data.email).toBe(
                'updated@example.com',
            );

            expect(result.data.phoneNumber).toBe(
                '09123456789',
            );
        });

        it('should update account status', async () => {
            const user = getTargetUser();

            const result = await updateUser(user.id, {
                isActive: false,
                actorId: getActor().id,
            });

            expect(result.data.isActive).toBe(false);
        });

        it('should update password change status', async () => {
            const user = getTargetUser();

            const result = await updateUser(user.id, {
                mustChangePassword: false,
                actorId: getActor().id,
            });

            expect(result.data.mustChangePassword).toBe(false);
        });

        it('should not validate actor ID when there are no actual changes', async () => {
            const user = getTargetUser();

            const originalUpdatedAt = user.updatedAt;
            const originalUpdatedBy = user.updatedBy;

            const result = await updateUser(user.id, {
                firstName: user.firstName,
                actorId: -1,
            });

            expect(result.success).toBe(true);
            expect(user.updatedAt).toBe(originalUpdatedAt);
            expect(user.updatedBy).toBe(originalUpdatedBy);
        });

        it('should not change audit fields when there are no changes', async () => {
            const user = getTargetUser();

            const originalUpdatedAt = user.updatedAt;
            const originalUpdatedBy = user.updatedBy;

            await updateUser(user.id, {});

            expect(user.updatedAt).toBe(originalUpdatedAt);
            expect(user.updatedBy).toBe(originalUpdatedBy);
        });

        it('should update audit fields after an actual update', async () => {
            const user = getTargetUser();
            const actor = getActor();

            await updateUser(user.id, {
                firstName: 'AuditUpdated',
                actorId: actor.id,
            });

            expect(user.updatedBy).toBe(actor.id);
            expect(user.updatedAt).not.toBe(
                originalUsers.find(
                    (item) => item.id === user.id,
                )?.updatedAt,
            );
        });

        it('should assign a new role to an active user', async () => {
            const user = getTargetUser();
            const role = getExistingRole();

            user.isActive = true;
            user.roleIds = user.roleIds.filter(
                (id) => id !== role.id,
            );

            role.userIds = role.userIds.filter(
                (id) => id !== user.id,
            );

            const result = await updateUser(user.id, {
                roleIds: [role.id],
                actorId: getActor().id,
            });

            expect(result.data.roleIds).toContain(role.id);
            expect(role.userIds).toContain(user.id);
        });

        it('should remove a role from a user', async () => {
            const user = getTargetUser();
            const role = getExistingRole();

            user.roleIds = [role.id];

            if (!role.userIds.includes(user.id)) {
                role.userIds.push(user.id);
            }

            const result = await updateUser(user.id, {
                roleIds: [],
                actorId: getActor().id,
            });

            expect(result.data.roleIds).not.toContain(role.id);
            expect(role.userIds).not.toContain(user.id);
        });

        it('should reject assigning a new role to an inactive user', async () => {
            const user = getTargetUser();
            const role = getExistingRole();

            user.isActive = false;
            user.roleIds = [];

            role.userIds = role.userIds.filter(
                (id) => id !== user.id,
            );

            await expect(
                updateUser(user.id, {
                    roleIds: [role.id],
                    actorId: getActor().id,
                }),
            ).rejects.toMatchObject({
                code: 'INACTIVE_USER_ROLE_ASSIGNMENT',
            });
        });

        it('should allow deactivating a user who already has roles', async () => {
            const user = getTargetUser();

            const result = await updateUser(user.id, {
                isActive: false,
                actorId: getActor().id,
            });

            expect(result.data.isActive).toBe(false);
            expect(result.data.roleIds).toEqual(user.roleIds);
        });

        it('should reject an invalid user ID', async () => {
            await expect(
                updateUser(-1, {
                    firstName: 'Updated',
                    actorId: getActor().id,
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_USER_ID',
            });
        });

        it('should reject a non-existing user', async () => {
            await expect(
                updateUser(999999, {
                    firstName: 'Updated',
                    actorId: getActor().id,
                }),
            ).rejects.toMatchObject({
                code: 'USER_NOT_FOUND',
            });
        });

        it('should reject an invalid payload', async () => {
            await expect(
                updateUser(getTargetUser().id, null),
            ).rejects.toMatchObject({
                code: 'INVALID_PAYLOAD',
            });
        });

        it('should reject an empty first name', async () => {
            await expect(
                updateUser(getTargetUser().id, {
                    firstName: ' ',
                    actorId: getActor().id,
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_FIRST_NAME',
            });
        });

        it('should reject an empty last name', async () => {
            await expect(
                updateUser(getTargetUser().id, {
                    lastName: ' ',
                    actorId: getActor().id,
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_LAST_NAME',
            });
        });

        it('should reject an invalid username', async () => {
            await expect(
                updateUser(getTargetUser().id, {
                    username: ' ',
                    actorId: getActor().id,
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_USERNAME',
            });
        });

        it('should reject an invalid email', async () => {
            await expect(
                updateUser(getTargetUser().id, {
                    email: 'invalid-email',
                    actorId: getActor().id,
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_EMAIL',
            });
        });

        it('should reject an invalid phone number', async () => {
            await expect(
                updateUser(getTargetUser().id, {
                    phoneNumber: '123',
                    actorId: getActor().id,
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_PHONE_NUMBER',
            });
        });

        it('should reject an invalid account status', async () => {
            await expect(
                updateUser(getTargetUser().id, {
                    isActive: 'yes',
                    actorId: getActor().id,
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_USER_STATUS',
            });
        });

        it('should reject an invalid password change status', async () => {
            await expect(
                updateUser(getTargetUser().id, {
                    mustChangePassword: 'yes',
                    actorId: getActor().id,
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_PASSWORD_CHANGE_STATUS',
            });
        });

        it('should reject a duplicate username', async () => {
            const user = getTargetUser();
            const otherUser = mockUsers.find(
                (item) => item.id !== user.id,
            );

            if (!otherUser) return;

            await expect(
                updateUser(user.id, {
                    username: otherUser.username,
                    actorId: getActor().id,
                }),
            ).rejects.toMatchObject({
                code: 'DUPLICATE_USERNAME',
            });
        });

        it('should reject a duplicate email', async () => {
            const user = getTargetUser();

            const otherUser = mockUsers.find(
                (item) =>
                    item.id !== user.id &&
                    item.email,
            );

            if (!otherUser) return;

            await expect(
                updateUser(user.id, {
                    email: otherUser.email,
                    actorId: getActor().id,
                }),
            ).rejects.toMatchObject({
                code: 'DUPLICATE_EMAIL',
            });
        });

        it('should reject an invalid role ID', async () => {
            await expect(
                updateUser(getTargetUser().id, {
                    roleIds: [-1],
                    actorId: getActor().id,
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_ROLE_ID',
            });
        });

        it('should reject a non-existing role', async () => {
            await expect(
                updateUser(getTargetUser().id, {
                    roleIds: [999999],
                    actorId: getActor().id,
                }),
            ).rejects.toMatchObject({
                code: 'ROLE_NOT_FOUND',
            });
        });

        it('should reject an invalid actor ID when changes exist', async () => {
            await expect(
                updateUser(getTargetUser().id, {
                    firstName: 'Changed',
                    actorId: -1,
                }),
            ).rejects.toMatchObject({
                code: 'INVALID_USER_ID',
            });
        });
    });


    // Update User Status

    describe('updateUserStatus', () => {
        it('should update user status successfully', async () => {
            const user = getTargetUser();

            const result = await updateUserStatus(
                user.id,
                false,
                getActor().id,
            );

            expect(result.success).toBe(true);
            expect(result.data.isActive).toBe(false);
        });

        it('should reject an invalid account status', async () => {
            await expect(
                updateUserStatus(
                    getTargetUser().id,
                    'inactive',
                    getActor().id,
                ),
            ).rejects.toMatchObject({
                code: 'INVALID_USER_STATUS',
            });
        });

        it('should not update audit fields when status is unchanged', async () => {
            const user = getTargetUser();

            const originalUpdatedAt = user.updatedAt;
            const originalUpdatedBy = user.updatedBy;

            await updateUserStatus(
                user.id,
                user.isActive,
                -1,
            );

            expect(user.updatedAt).toBe(originalUpdatedAt);
            expect(user.updatedBy).toBe(originalUpdatedBy);
        });
    });


    // Delete User

    describe('deleteUser', () => {
        it('should delete a user successfully', async () => {
            const user = getTargetUser();
            const actor = getActor();

            const result = await deleteUser(user.id, actor.id);

            expect(result.success).toBe(true);
            expect(result.data.id).toBe(user.id);

            expect(
                mockUsers.some(
                    (item) => item.id === user.id,
                ),
            ).toBe(false);
        });

        it('should remove user-role relationships when deleting a user', async () => {
            const user = getTargetUser();
            const actor = getActor();
            const role = getExistingRole();

            user.roleIds = [role.id];

            if (!role.userIds.includes(user.id)) {
                role.userIds.push(user.id);
            }

            await deleteUser(user.id, actor.id);

            expect(role.userIds).not.toContain(user.id);
        });

        it('should reject an invalid user ID', async () => {
            await expect(
                deleteUser(-1),
            ).rejects.toMatchObject({
                code: 'INVALID_USER_ID',
            });
        });

        it('should reject a non-existing user', async () => {
            await expect(
                deleteUser(999999),
            ).rejects.toMatchObject({
                code: 'USER_NOT_FOUND',
            });
        });

        it('should update role audit fields when deleting a user', async () => {
            const user = getTargetUser();
            const actor = getActor();
            const role = getExistingRole();

            user.roleIds = [role.id];

            if (!role.userIds.includes(user.id)) {
                role.userIds.push(user.id);
            }

            const originalUpdatedAt = role.updatedAt;

            await deleteUser(user.id, actor.id);

            expect(role.userIds).not.toContain(user.id);
            expect(role.updatedBy).toBe(actor.id);
            expect(role.updatedAt).not.toBe(originalUpdatedAt);
        });
    });

});
