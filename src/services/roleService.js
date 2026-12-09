
import { mockRoles } from '../mock/roles';
import { mockUsers } from '../mock/users';
import { mockPermissions } from '../mock/permissions';
import { availableRoleIcons } from '../constants/roleIcons';
import { compareValues } from '../utils/filtering/compareValues';

// --------------------------------------------------
// Response Helper
// --------------------------------------------------

const createResponse = (data, message = '', meta = null) => ({
    success: true,
    data,
    message,
    meta,
});

// --------------------------------------------------
// Error Helper
// --------------------------------------------------

const createRoleError = (message, code, cause = null) => {
    const error = new Error(message, cause ? { cause } : undefined,);

    error.code = code;

    return error;
};

// --------------------------------------------------
// General Helpers
// --------------------------------------------------

const normalizeText = (value) => value.trim();

const normalizeSearchText = (value) => value.trim().toLowerCase();

const getNextId = (items) => {
    return Math.max(0, ...items.map((item) => item.id)) + 1;
};

const validateId = (id, entity = 'ROLE') => {
    if (
        id === undefined ||
        id === null ||
        id === '' ||
        !Number.isInteger(Number(id)) ||
        Number(id) <= 0
    ) {
        throw createRoleError('شناسه معتبر نیست.', `INVALID_${entity}_ID`,);
    }

    return Number(id);
};

const validateActorId = (actorId) => {
    const normalizedActorId = validateId(actorId, 'ACTOR');

    const actorExists = mockUsers.some((user) => user.id === normalizedActorId,);

    if (!actorExists) {
        throw createRoleError('کاربر انجام‌دهنده عملیات وجود ندارد.', 'ACTOR_NOT_FOUND',);
    }

    return normalizedActorId;
};

const validatePayload = (payload) => {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        throw createRoleError('اطلاعات ارسالی معتبر نیست.', 'INVALID_PAYLOAD',);
    }
};

const normalizeIds = (ids, entity) => {
    if (!Array.isArray(ids)) {
        throw createRoleError('فهرست شناسه‌ها معتبر نیست.', `INVALID_${entity}_IDS`,);
    }

    const normalizedIds = ids.map((id) => {
        if (
            id === undefined ||
            id === null ||
            id === '' ||
            !Number.isInteger(Number(id)) ||
            Number(id) <= 0
        ) {
            throw createRoleError('یکی از شناسه‌ها معتبر نیست.', `INVALID_${entity}_IDS`,);
        }

        return Number(id);
    });

    return [...new Set(normalizedIds)];
};

const areArraysEqual = (firstArray, secondArray) => {
    return (
        firstArray.length === secondArray.length &&
        firstArray.every((id) => secondArray.includes(id))
    );
};

// --------------------------------------------------
// Entity Validation
// --------------------------------------------------

const validateRoleExists = (roleId) => {
    const role = mockRoles.find((item) => item.id === roleId,);

    if (!role) {
        throw createRoleError('نقش موردنظر پیدا نشد.', 'ROLE_NOT_FOUND',);
    }

    return role;
};

const validateUserExists = (userId) => {
    const user = mockUsers.find((item) => item.id === userId,);

    if (!user) {
        throw createRoleError('کاربر موردنظر پیدا نشد.', 'USER_NOT_FOUND',);
    }

    return user;
};

const validatePermissionExists = (permissionId) => {
    const permission = mockPermissions.find((item) => item.id === permissionId,);

    if (!permission) {
        throw createRoleError('مجوز موردنظر پیدا نشد.', 'PERMISSION_NOT_FOUND',);
    }

    return permission;
};

// --------------------------------------------------
// Role Validation
// --------------------------------------------------

const validateRoleName = (name, excludedRoleId = null) => {
    if (typeof name !== 'string' || !name.trim()) {
        throw createRoleError('نام نقش الزامی است.', 'INVALID_ROLE_NAME',);
    }

    const normalizedName = normalizeSearchText(name);

    const duplicateRole = mockRoles.some(
        (role) => role.id !== excludedRoleId && normalizeSearchText(role.name) === normalizedName,
    );

    if (duplicateRole) {
        throw createRoleError('نقشی با این نام از قبل وجود دارد.', 'DUPLICATE_ROLE_NAME',);
    }

    return normalizeText(name);
};

const validateRoleDescription = (description) => {
    if (typeof description !== 'string') {
        throw createRoleError('توضیحات نقش باید از نوع رشته باشد.', 'INVALID_ROLE_DESCRIPTION',);
    }

    return normalizeText(description);
};

const validateRoleIcon = (iconName) => {
    if (typeof iconName !== 'string' || !availableRoleIcons.includes(iconName)) {
        throw createRoleError('آیکن انتخاب‌شده معتبر نیست.', 'INVALID_ROLE_ICON',);
    }

    return iconName;
};

const validateRoleStatus = (isActive) => {
    if (typeof isActive !== 'boolean') {
        throw createRoleError('وضعیت نقش معتبر نیست.', 'INVALID_ROLE_STATUS',);
    }

    return isActive;
};

// Validate User IDs
const validateUserIds = (userIds, existingUserIds = []) => {
    const existingIds = new Set(existingUserIds);

    userIds.forEach((userId) => {
        const user = mockUsers.find((item) => item.id === userId);

        if (!user) {
            throw createRoleError(`کاربر با شناسه ${userId} وجود ندارد.`, 'USER_NOT_FOUND');
        }

        const isExistingAssignment = existingIds.has(userId);

        if (user.isActive !== true && !isExistingAssignment) {
            throw createRoleError(
                `امکان اختصاص نقش به کاربر غیرفعال با شناسه ${userId} وجود ندارد.`,
                'INACTIVE_USER_ROLE_ASSIGNMENT'
            );
        }
    });
};


const validatePermissionIds = (permissionIds) => {
    permissionIds.forEach((permissionId) => {
        validatePermissionExists(permissionId);
    });
};

// --------------------------------------------------
// Audit Helper
// --------------------------------------------------

const updateAuditFields = (entity, actorId, now) => {
    entity.updatedAt = now;
    entity.updatedBy = actorId;
};

// --------------------------------------------------
// Relationship Helpers
// --------------------------------------------------

const syncRoleUsers = (role, newUserIds, actorId, now) => {
    const normalizedUserIds = [...newUserIds];

    mockUsers.forEach((user) => {
        const currentRoleIds = user.roleIds || [];

        const shouldHaveRole = normalizedUserIds.includes(user.id);
        const currentlyHasRole = currentRoleIds.includes(role.id);

        if (shouldHaveRole === currentlyHasRole) {
            return;
        }

        if (shouldHaveRole) {
            user.roleIds = [...currentRoleIds, role.id];
        } else {
            user.roleIds = currentRoleIds.filter((roleId) => roleId !== role.id,);
        }

        updateAuditFields(user, actorId, now);
    });

    role.userIds = normalizedUserIds;
};


const syncRolePermissions = (role, newPermissionIds, actorId, now) => {
    const normalizedPermissionIds = [...newPermissionIds];

    mockPermissions.forEach((permission) => {
        const currentRoleIds = permission.roleIds || [];

        const shouldHaveRole = normalizedPermissionIds.includes(permission.id,);

        const currentlyHasRole = currentRoleIds.includes(role.id);

        if (shouldHaveRole === currentlyHasRole) {
            return;
        }

        if (shouldHaveRole) {
            permission.roleIds = [...currentRoleIds, role.id];
        } else {
            permission.roleIds = currentRoleIds.filter((roleId) => roleId !== role.id,);
        }

        updateAuditFields(permission, actorId, now);
    });

    role.permissionIds = normalizedPermissionIds;
};

// --------------------------------------------------
// Get Roles
// --------------------------------------------------

export const getRoles = async ({
    search = '',
    filterBy = '',
    filterOperator = 'contains',
    filterValue = '',
    page = 1,
    pageSize = 10,
    sortBy = 'id',
    sortOrder = 'asc',
} = {}) => {
    let filteredRoles = [...mockRoles];

    // Validate search
    if (typeof search !== 'string') {
        throw createRoleError('عبارت جست‌وجو معتبر نیست.', 'INVALID_SEARCH',);
    }

    // General search
    if (search.trim()) {
        const normalizedSearch = normalizeSearchText(search);

        filteredRoles = filteredRoles.filter(
            (role) =>
                normalizeSearchText(role.name).includes(normalizedSearch) ||
                normalizeSearchText(role.description || '').includes(normalizedSearch),
        );
    }

    // Validate filter parameters
    if (
        typeof filterBy !== 'string' ||
        typeof filterValue !== 'string' ||
        typeof filterOperator !== 'string'
    ) {
        throw createRoleError('اطلاعات فیلتر معتبر نیست.', 'INVALID_FILTER',);
    }

    const normalizedValue = normalizeSearchText(filterValue);

    // Filter
    if (filterBy && normalizedValue) {
        const allowedFilterFields = [
            'id',
            'name',
            'description',
            'createdAt',
            'updatedAt',
            'isActive',
            'user',
            'permission',
        ];

        if (!allowedFilterFields.includes(filterBy)) {
            throw createRoleError('فیلد انتخاب‌شده برای فیلتر معتبر نیست.', 'INVALID_FILTER_FIELD',);
        }

        const allowedOperators = ['contains', 'equals', 'greaterThan', 'lessThan',];

        if (!allowedOperators.includes(filterOperator)) {
            throw createRoleError(
                'عملگر انتخاب‌شده برای فیلتر معتبر نیست.',
                'INVALID_FILTER_OPERATOR',
            );
        }

        // Filter by active status
        if (filterBy === 'isActive') {
            if (filterOperator !== 'equals') {
                throw createRoleError(
                    'برای فیلتر وضعیت فقط عملگر برابر با مجاز است.',
                    'INVALID_FILTER_OPERATOR',
                );
            }

            const statusValues = {
                فعال: true,
                غیرفعال: false,
                active: true,
                inactive: false,
                true: true,
                false: false,
            };

            if (!Object.hasOwn(statusValues, normalizedValue)) {
                throw createRoleError('مقدار وضعیت معتبر نیست.', 'INVALID_FILTER_VALUE',);
            }

            const isActive = statusValues[normalizedValue];

            filteredRoles = filteredRoles.filter((role) => role.isActive === isActive,);
        }

        // Filter by user name
        else if (filterBy === 'user') {
            if (!['contains', 'equals'].includes(filterOperator)) {
                throw createRoleError(
                    'عملگر انتخاب‌شده برای نام کاربر معتبر نیست.',
                    'INVALID_FILTER_OPERATOR',
                );
            }

            const matchingUserIds = mockUsers
                .filter((user) => {
                    const fullName = [user.firstName, user.lastName,].filter(Boolean).join(' ');

                    return compareValues(fullName, normalizedValue, filterOperator,);
                })
                .map((user) => user.id);

            filteredRoles = filteredRoles.filter(
                (role) => matchingUserIds.some((userId) => (role.userIds || []).includes(userId),),
            );
        }

        // Filter by permission name
        else if (filterBy === 'permission') {
            if (!['contains', 'equals'].includes(filterOperator)) {
                throw createRoleError(
                    'عملگر انتخاب‌شده برای نام مجوز معتبر نیست.',
                    'INVALID_FILTER_OPERATOR',
                );
            }

            const matchingPermissionIds = mockPermissions
                .filter((permission) => compareValues(permission.name, normalizedValue, filterOperator,),)
                .map((permission) => permission.id);

            filteredRoles = filteredRoles.filter(
                (role) =>
                    matchingPermissionIds.some(
                        (permissionId) => (role.permissionIds || []).includes(permissionId),
                    ),
            );
        }

        // Filter by ID
        else if (filterBy === 'id') {
            if (filterOperator !== 'equals') {
                throw createRoleError(
                    'برای فیلتر شناسه فقط عملگر برابر با مجاز است.',
                    'INVALID_FILTER_OPERATOR',
                );
            }

            const normalizedId = Number(filterValue);

            if (!Number.isInteger(normalizedId) || normalizedId <= 0) {
                throw createRoleError('شناسه واردشده معتبر نیست.', 'INVALID_FILTER_VALUE',);
            }

            filteredRoles = filteredRoles.filter((role) => role.id === normalizedId,);
        }

        // Filter by other fields
        else {
            if (
                ['createdAt', 'updatedAt'].includes(filterBy) &&
                !['equals', 'greaterThan', 'lessThan'].includes(filterOperator)
            ) {
                throw createRoleError('عملگر انتخاب‌شده برای تاریخ معتبر نیست.', 'INVALID_FILTER_OPERATOR',);
            }

            if (
                ['name', 'description'].includes(filterBy) &&
                !['contains', 'equals'].includes(filterOperator)
            ) {
                throw createRoleError(
                    'عملگر انتخاب‌شده برای فیلد متنی معتبر نیست.',
                    'INVALID_FILTER_OPERATOR',
                );
            }

            filteredRoles = filteredRoles.filter((role) => {
                let actualValue = role[filterBy];
                let comparisonValue = normalizedValue;

                if (['createdAt', 'updatedAt'].includes(filterBy)) {
                    actualValue = new Date(actualValue).getTime();
                    comparisonValue = new Date(filterValue).getTime();

                    if (Number.isNaN(comparisonValue)) {
                        throw createRoleError('مقدار تاریخ معتبر نیست.', 'INVALID_FILTER_VALUE',);
                    }
                }

                return compareValues(actualValue, comparisonValue, filterOperator,);
            });
        }
    }

    // Sorting
    const allowedSortFields = ['id', 'name', 'createdAt', 'updatedAt',];

    if (!allowedSortFields.includes(sortBy)) {
        throw createRoleError(
            'فیلد انتخاب‌شده برای مرتب‌سازی معتبر نیست.',
            'INVALID_SORT_FIELD',
        );
    }

    if (!['asc', 'desc'].includes(sortOrder)) {
        throw createRoleError('ترتیب مرتب‌سازی معتبر نیست.', 'INVALID_SORT_ORDER',);
    }

    filteredRoles.sort((a, b) => {
        const valueA = a[sortBy];
        const valueB = b[sortBy];

        const isEmptyA = valueA === null || valueA === undefined;
        const isEmptyB = valueB === null || valueB === undefined;

        if (isEmptyA && isEmptyB) return 0;
        if (isEmptyA) return 1;
        if (isEmptyB) return -1;

        const comparison =
            typeof valueA === 'string' && typeof valueB === 'string'
                ? valueA.localeCompare(valueB)
                : valueA - valueB;

        return sortOrder === 'asc' ? comparison : -comparison;
    });

    // Pagination
    const normalizedPage = Math.max(1, Math.floor(Number(page) || 1),);

    const normalizedPageSize = Math.max(1, Math.floor(Number(pageSize) || 10),);

    const total = filteredRoles.length;
    const totalPages = Math.ceil(total / normalizedPageSize);
    const startIndex = (normalizedPage - 1) * normalizedPageSize;

    const paginatedRoles = filteredRoles.slice(startIndex, startIndex + normalizedPageSize,);

    return createResponse(
        paginatedRoles,
        'فهرست نقش‌ها با موفقیت دریافت شد.',
        {
            total,
            page: normalizedPage,
            pageSize: normalizedPageSize,
            totalPages,
        },
    );
};

// --------------------------------------------------
// Get Role By ID
// --------------------------------------------------

export const getRoleById = async (roleId) => {
    const normalizedRoleId = validateId(roleId);

    const role = validateRoleExists(normalizedRoleId);

    return createResponse(role, 'اطلاعات نقش با موفقیت دریافت شد.',);
};

// --------------------------------------------------
// Get Roles By User ID
// --------------------------------------------------

export const getRolesByUserId = async (userId) => {
    const normalizedUserId = validateId(userId, 'USER');

    validateUserExists(normalizedUserId);

    const roles = mockRoles.filter((role) => (role.userIds || []).includes(normalizedUserId),);

    return createResponse(
        roles,
        'نقش‌های کاربر با موفقیت دریافت شدند.',
    );
};

// --------------------------------------------------
// Get Roles By Permission ID
// --------------------------------------------------

export const getRolesByPermissionId = async (permissionId) => {
    const normalizedPermissionId = validateId(permissionId, 'PERMISSION',);

    validatePermissionExists(normalizedPermissionId);

    const roles = mockRoles.filter(
        (role) => (role.permissionIds || []).includes(normalizedPermissionId),
    );

    return createResponse(
        roles,
        'نقش‌های مرتبط با مجوز با موفقیت دریافت شدند.',
    );
};

// --------------------------------------------------
// Create Role
// --------------------------------------------------

export const createRole = async (payload = {}, actorId) => {
    validatePayload(payload);

    const {
        name,
        description = '',
        iconName = '',
        userIds = [],
        permissionIds = [],
        isActive = true,
    } = payload;

    const normalizedName = validateRoleName(name);
    const normalizedDescription = validateRoleDescription(description);
    const normalizedIconName = iconName === '' ? '' : validateRoleIcon(iconName);
    const normalizedStatus = validateRoleStatus(isActive);

    const normalizedUserIds = normalizeIds(userIds, 'USER');
    const normalizedPermissionIds = normalizeIds(permissionIds, 'PERMISSION',);

    // Validate relationships before mutation
    validateUserIds(normalizedUserIds);
    validatePermissionIds(normalizedPermissionIds);

    const normalizedActorId = validateActorId(actorId);

    const now = new Date().toISOString();

    const newRole = {
        id: getNextId(mockRoles),
        name: normalizedName,
        description: normalizedDescription,
        iconName: normalizedIconName,
        permissionIds: [],
        userIds: [],
        isActive: normalizedStatus,
        createdAt: now,
        updatedAt: now,
        createdBy: normalizedActorId,
        updatedBy: normalizedActorId,
    };

    mockRoles.push(newRole);

    syncRoleUsers(newRole, normalizedUserIds, normalizedActorId, now,);

    syncRolePermissions(newRole, normalizedPermissionIds, normalizedActorId, now,);

    return createResponse(
        newRole,
        'نقش جدید با موفقیت ایجاد شد.',
    );
};

// --------------------------------------------------
// Update Role
// --------------------------------------------------

export const updateRole = async (roleId, payload = {}, actorId) => {
    const normalizedRoleId = validateId(roleId);

    const role = validateRoleExists(normalizedRoleId);

    validatePayload(payload);

    // Validate basic fields
    const updates = {};

    if (payload.name !== undefined) {
        updates.name = validateRoleName(payload.name, normalizedRoleId,);
    }

    if (payload.description !== undefined) {
        updates.description = validateRoleDescription(payload.description,);
    }

    if (payload.iconName !== undefined) {
        updates.iconName = validateRoleIcon(payload.iconName);
    }

    if (payload.isActive !== undefined) {
        updates.isActive = validateRoleStatus(payload.isActive);
    }

    // Validate user relationships
    let normalizedUserIds;

    if (payload.userIds !== undefined) {
        normalizedUserIds = normalizeIds(payload.userIds, 'USER',);

        validateUserIds(normalizedUserIds, role.userIds || []);
    }

    // Validate permission relationships
    let normalizedPermissionIds;

    if (payload.permissionIds !== undefined) {
        normalizedPermissionIds = normalizeIds(payload.permissionIds, 'PERMISSION',);

        validatePermissionIds(normalizedPermissionIds);
    }

    // Detect actual changes
    const hasFieldChanges = Object.entries(updates).some(
        ([key, value]) => role[key] !== value,
    );

    const hasUserChanges =
        normalizedUserIds !== undefined &&
        !areArraysEqual(role.userIds || [], normalizedUserIds,);

    const hasPermissionChanges =
        normalizedPermissionIds !== undefined &&
        !areArraysEqual(role.permissionIds || [], normalizedPermissionIds,);

    // No actual changes
    if (!hasFieldChanges && !hasUserChanges && !hasPermissionChanges) {
        return createResponse(
            role,
            'اطلاعات نقش با موفقیت ویرایش شد.',
        );
    }

    const normalizedActorId = validateActorId(actorId);

    const now = new Date().toISOString();

    // Update basic fields
    Object.assign(role, updates);

    // Synchronize user relationships
    if (hasUserChanges) {
        syncRoleUsers(role, normalizedUserIds, normalizedActorId, now,);
    }

    // Synchronize permission relationships
    if (hasPermissionChanges) {
        syncRolePermissions(role, normalizedPermissionIds, normalizedActorId, now,);
    }

    updateAuditFields(role, normalizedActorId, now,);

    return createResponse(
        role,
        'اطلاعات نقش با موفقیت ویرایش شد.',
    );
};

// --------------------------------------------------
// Delete Role
// --------------------------------------------------

export const deleteRole = async (roleId, actorId) => {
    const normalizedRoleId = validateId(roleId);

    const roleIndex = mockRoles.findIndex((item) => item.id === normalizedRoleId,);

    if (roleIndex === -1) {
        throw createRoleError('نقش موردنظر پیدا نشد.', 'ROLE_NOT_FOUND',);
    }

    const normalizedActorId = validateActorId(actorId);

    const now = new Date().toISOString();

    const role = mockRoles[roleIndex];

    // Remove role from users
    syncRoleUsers(role, [], normalizedActorId, now,);

    // Remove role from permissions
    syncRolePermissions(role, [], normalizedActorId, now,);

    // Remove role
    mockRoles.splice(roleIndex, 1);

    return createResponse(
        role,
        'نقش با موفقیت حذف شد.',
    );
};
