
import { mockRoles } from '../mock/roles';
import { mockUsers } from '../mock/users';
import { mockPermissions } from '../mock/permissions';
import { availableRoleIcons } from '../constants/roleIcons';
import { compareValues } from '../utils/filtering/compareValues';
// --------------------------------------------------

// Response Helper
const createResponse = (data, message = '', meta = null) => ({
    success: true,
    data,
    message,
    meta,
});

// Error Helper
const createRoleError = (message, code, cause = null) => {
    const error = new Error(message);

    error.code = code;

    if (cause) {
        error.cause = cause;
    }

    return error;
};

// ID Validation
const validateId = (id, entity = 'ROLE') => {
    const normalizedId = Number(id);

    if (!Number.isInteger(normalizedId) || normalizedId <= 0) {
        throw createRoleError('شناسه معتبر نیست.', `INVALID_${entity}_ID`,);
    }

    return normalizedId;
};

// Actor Validation
const validateActorId = (actorId) => {
    if (
        actorId === undefined ||
        actorId === null ||
        !Number.isInteger(Number(actorId)) ||
        Number(actorId) <= 0
    ) {
        throw createRoleError('شناسه کاربر انجام‌دهنده عملیات معتبر نیست.', 'INVALID_ACTOR_ID',);
    }

    const normalizedActorId = Number(actorId);

    const actorExists = mockUsers.some(
        (user) => user.id === normalizedActorId,
    );

    if (!actorExists) {
        throw createRoleError(
            'کاربر انجام‌دهنده عملیات وجود ندارد.',
            'ACTOR_NOT_FOUND',
        );
    }

    return normalizedActorId;
};

// Update Audit Fields
const updateAuditFields = (entity, actorId, now) => {
    entity.updatedAt = now;
    entity.updatedBy = actorId;
};

// Payload Validation
const validatePayload = (payload) => {
    if (
        !payload ||
        typeof payload !== 'object' ||
        Array.isArray(payload)
    ) {
        throw createRoleError('اطلاعات ارسالی معتبر نیست.', 'INVALID_PAYLOAD',);
    }

    if (
        payload.name !== undefined &&
        (typeof payload.name !== 'string' || !payload.name.trim())
    ) {
        throw createRoleError('نام نقش الزامی است.', 'INVALID_ROLE_NAME',);
    }

    if (payload.description !== undefined && typeof payload.description !== 'string') {
        throw createRoleError('توضیحات نقش باید از نوع رشته باشد.', 'INVALID_ROLE_DESCRIPTION',);
    }

    if (payload.iconName !== undefined && !availableRoleIcons.includes(payload.iconName)) {
        throw createRoleError('آیکن انتخاب‌شده معتبر نیست.', 'INVALID_ROLE_ICON',);
    }

    if (payload.isActive !== undefined && typeof payload.isActive !== 'boolean') {
        throw createRoleError('وضعیت نقش معتبر نیست.', 'INVALID_ROLE_STATUS',);
    }

    if (payload.userIds !== undefined && !Array.isArray(payload.userIds)) {
        throw createRoleError('فهرست شناسه کاربران معتبر نیست.', 'INVALID_USER_IDS',);
    }

    if (payload.permissionIds !== undefined && !Array.isArray(payload.permissionIds)) {
        throw createRoleError('فهرست شناسه مجوزها معتبر نیست.', 'INVALID_PERMISSION_IDS',);
    }
};

// Normalize IDs
const normalizeIds = (ids, entity) => {
    if (!Array.isArray(ids)) {
        throw createRoleError('فهرست شناسه‌ها معتبر نیست.', `INVALID_${entity}_IDS`,);
    }

    const normalizedIds = ids.map((id) => {
        const normalizedId = Number(id);

        if (!Number.isInteger(normalizedId) || normalizedId <= 0) {
            throw createRoleError('یکی از شناسه‌ها معتبر نیست.', `INVALID_${entity}_IDS`,);
        }

        return normalizedId;
    });

    // حذف شناسه‌های تکراری
    return [...new Set(normalizedIds)];
};

// Validate Users
const validateUserIds = (userIds) => {
    // بررسی وجود تمام کاربران
    const invalidIds = userIds.filter(
        (id) => !mockUsers.some((user) => user.id === id),
    );

    if (invalidIds.length > 0) {
        throw createRoleError('یک یا چند کاربر در سیستم وجود ندارند.', 'USER_NOT_FOUND',);
    }

    // فقط کاربران فعال اجازه اختصاص به نقش دارند
    const inactiveUsers = userIds.filter((id) => {
        const user = mockUsers.find((item) => item.id === id);

        return user.isActive !== true;
    });

    if (inactiveUsers.length > 0) {
        throw createRoleError(
            'فقط کاربران فعال می‌توانند به نقش اختصاص داده شوند.',
            'INACTIVE_USER',
        );
    }
};

// Validate Permissions
const validatePermissionIds = (permissionIds) => {
    const invalidIds = permissionIds.filter(
        (id) => !mockPermissions.some((permission) => permission.id === id,),
    );

    if (invalidIds.length > 0) {
        throw createRoleError('یک یا چند مجوز در سیستم وجود ندارند.', 'PERMISSION_NOT_FOUND',);
    }
};

// Validate Unique Role Name
const validateUniqueName = (name, excludedRoleId = null,) => {
    const normalizedName = name.trim().toLowerCase();

    const duplicateRole = mockRoles.some(
        (role) =>
            role.id !== excludedRoleId && role.name.trim().toLowerCase() === normalizedName,
    );

    if (duplicateRole) {
        throw createRoleError('نقشی با این نام از قبل وجود دارد.', 'DUPLICATE_ROLE_NAME',);
    }
};

// Check Array Equality
const areArraysEqual = (firstArray, secondArray) => {
    return (
        firstArray.length === secondArray.length &&
        firstArray.every((id) => secondArray.includes(id))
    );
};

// Synchronize Role and Users
const syncRoleUsers = (role, newUserIds, actorId, now,) => {
    const normalizedUserIds = [...newUserIds];

    // همگام‌سازی ارتباط نقش با تمام کاربران
    mockUsers.forEach((user) => {
        const currentRoleIds = user.roleIds || [];

        const shouldHaveRole = normalizedUserIds.includes(user.id);

        const currentlyHasRole = currentRoleIds.includes(role.id);

        // اگر وضعیت ارتباط تغییر نکرده باشد، نیازی به تغییر نیست
        if (shouldHaveRole === currentlyHasRole) {
            return;
        }

        if (shouldHaveRole) {
            user.roleIds = [...currentRoleIds, role.id];
        } else {
            user.roleIds = currentRoleIds.filter((roleId) => roleId !== role.id,);
        }

        // به‌روزرسانی Audit کاربر متأثر
        updateAuditFields(user, actorId, now);
    });

    // به‌روزرسانی کاربران مرتبط در نقش
    role.userIds = normalizedUserIds;
};

// Synchronize Role and Permissions
const syncRolePermissions = (role, newPermissionIds, actorId, now,) => {
    const normalizedPermissionIds = [...newPermissionIds];

    // همگام‌سازی ارتباط نقش با تمام مجوزها
    mockPermissions.forEach((permission) => {
        const currentRoleIds = permission.roleIds || [];

        const shouldHaveRole = normalizedPermissionIds.includes(permission.id,);

        const currentlyHasRole = currentRoleIds.includes(role.id);

        // اگر وضعیت ارتباط تغییر نکرده باشد، نیازی به تغییر نیست
        if (shouldHaveRole === currentlyHasRole) {
            return;
        }

        if (shouldHaveRole) {
            permission.roleIds = [...currentRoleIds, role.id];
        } else {
            permission.roleIds = currentRoleIds.filter((roleId) => roleId !== role.id,);
        }

        // به‌روزرسانی Audit مجوز متأثر
        updateAuditFields(permission, actorId, now);
    });

    // به‌روزرسانی مجوزهای مرتبط در نقش
    role.permissionIds = normalizedPermissionIds;
};

//get Roles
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
        const normalizedSearch = search.trim().toLowerCase();

        filteredRoles = filteredRoles.filter(
            (role) =>
                role.name.toLowerCase().includes(normalizedSearch) ||
                (role.description || '').toLowerCase().includes(normalizedSearch),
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

    // Filter
    const normalizedValue = filterValue.trim().toLowerCase();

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

        // Validate operator
        const allowedOperators = [
            'contains',
            'equals',
            'greaterThan',
            'lessThan',
        ];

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
                    const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ');
                    return compareValues(fullName, normalizedValue, filterOperator,);
                })
                .map((user) => user.id);

            filteredRoles = filteredRoles.filter((role) =>
                matchingUserIds.some((userId) => (role.userIds || []).includes(userId),),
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
                .filter((permission) =>
                    compareValues(permission.name, normalizedValue, filterOperator,),
                )
                .map((permission) => permission.id);

            filteredRoles = filteredRoles.filter((role) =>
                matchingPermissionIds.some((permissionId) =>
                    (role.permissionIds || []).includes(permissionId),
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

            if (filterBy === 'name' || filterBy === 'description') {
                if (!['contains', 'equals'].includes(filterOperator)) {
                    throw createRoleError(
                        'عملگر انتخاب‌شده برای فیلد متنی معتبر نیست.',
                        'INVALID_FILTER_OPERATOR',
                    );
                }
            }

            filteredRoles = filteredRoles.filter((role) =>
                compareValues(role[filterBy], normalizedValue, filterOperator,),
            );
        }
    }

    // Sorting
    const allowedSortFields = ['id', 'name', 'createdAt', 'updatedAt',];

    if (!allowedSortFields.includes(sortBy)) {
        throw createRoleError('فیلد انتخاب‌شده برای مرتب‌سازی معتبر نیست.', 'INVALID_SORT_FIELD',);
    }

    filteredRoles.sort((a, b) => {
        const valueA = a[sortBy];
        const valueB = b[sortBy];

        // Keep empty values at the end in both sort directions
        const isEmptyA = valueA === null || valueA === undefined;
        const isEmptyB = valueB === null || valueB === undefined;

        if (isEmptyA && isEmptyB) return 0;
        if (isEmptyA) return 1;
        if (isEmptyB) return -1;

        const comparison =
            typeof valueA === 'string' &&
                typeof valueB === 'string'
                ? valueA.localeCompare(valueB)
                : valueA - valueB;

        return sortOrder === 'asc'
            ? comparison
            : -comparison;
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


// Get Role By ID
export const getRoleById = async (roleId) => {
    const normalizedRoleId = validateId(roleId);

    const role = mockRoles.find((item) => item.id === normalizedRoleId,);

    if (!role) {
        throw createRoleError('نقش موردنظر پیدا نشد.', 'ROLE_NOT_FOUND',);
    }

    return createResponse(role, 'اطلاعات نقش با موفقیت دریافت شد.',);
};

// Get Roles By User ID
export const getRolesByUserId = async (userId) => {
    const normalizedUserId = validateId(userId, 'USER');

    const user = mockUsers.find((item) => item.id === normalizedUserId,);

    if (!user) {
        throw createRoleError('کاربر موردنظر پیدا نشد.', 'USER_NOT_FOUND',);
    }

    const roles = mockRoles.filter(
        (role) => (role.userIds || []).includes(normalizedUserId),
    );

    return createResponse(
        roles,
        'نقش‌های کاربر با موفقیت دریافت شدند.',
    );
};

// Get Roles By Permission ID
export const getRolesByPermissionId = async (permissionId) => {
    const normalizedPermissionId = validateId(permissionId, 'PERMISSION',);

    const permission = mockPermissions.find(
        (item) => item.id === normalizedPermissionId,
    );

    if (!permission) {
        throw createRoleError('مجوز موردنظر پیدا نشد.', 'PERMISSION_NOT_FOUND',);
    }

    const roles = mockRoles.filter(
        (role) => (role.permissionIds || []).includes(normalizedPermissionId,),
    );

    return createResponse(
        roles,
        'نقش‌های مرتبط با مجوز با موفقیت دریافت شدند.',
    );
};

// Create Role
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

    // Name validation
    if (!name || !name.trim()) {
        throw createRoleError('نام نقش الزامی است.', 'INVALID_ROLE_NAME',);
    }

    validateUniqueName(name);

    // Normalize selected IDs
    const normalizedUserIds = normalizeIds(userIds, 'USER',);

    const normalizedPermissionIds = normalizeIds(permissionIds, 'PERMISSION',);

    // Validate selected users and permissions
    validateUserIds(normalizedUserIds);
    validatePermissionIds(normalizedPermissionIds);

    // Validate actor
    const normalizedActorId = validateActorId(actorId);

    const now = new Date().toISOString();

    const newRole = {
        id: Math.max(0, ...mockRoles.map((role) => role.id),) + 1,

        name: name.trim(),
        description: description.trim(),
        iconName: iconName.trim(),

        permissionIds: [],
        userIds: [],

        isActive,

        createdAt: now,
        updatedAt: now,
        createdBy: normalizedActorId,
        updatedBy: normalizedActorId,
    };

    // Add new role
    mockRoles.push(newRole);

    // Synchronize relationships
    syncRoleUsers(newRole, normalizedUserIds, normalizedActorId, now,);

    syncRolePermissions(newRole, normalizedPermissionIds, normalizedActorId, now,);

    return createResponse(
        newRole,
        'نقش جدید با موفقیت ایجاد شد.',
    );
};

// Update Role
export const updateRole = async (roleId, payload = {}, actorId,) => {
    const normalizedRoleId = validateId(roleId);

    const role = mockRoles.find((item) => item.id === normalizedRoleId,);

    if (!role) {
        throw createRoleError('نقش موردنظر پیدا نشد.', 'ROLE_NOT_FOUND',);
    }

    validatePayload(payload);

    // Validate name
    if (payload.name !== undefined) {
        validateUniqueName(payload.name, normalizedRoleId,);
    }

    // Validate users before changing anything
    let normalizedUserIds;

    if (payload.userIds !== undefined) {
        normalizedUserIds = normalizeIds(payload.userIds, 'USER',);

        validateUserIds(normalizedUserIds);
    }

    // Validate permissions before changing anything
    let normalizedPermissionIds;

    if (payload.permissionIds !== undefined) {
        normalizedPermissionIds = normalizeIds(payload.permissionIds, 'PERMISSION',);

        validatePermissionIds(normalizedPermissionIds);
    }

    // Prepare basic field updates
    const updates = {};

    if (payload.name !== undefined) {
        updates.name = payload.name.trim();
    }

    if (payload.description !== undefined) {
        updates.description = payload.description.trim();
    }

    if (payload.iconName !== undefined) {
        updates.iconName = payload.iconName;
    }

    if (payload.isActive !== undefined) {
        updates.isActive = payload.isActive;
    }

    // Check actual changes in basic fields
    const hasFieldChanges = Object.entries(updates).some(
        ([key, value]) => role[key] !== value,
    );

    // Check actual changes in users
    const hasUserChanges =
        normalizedUserIds !== undefined && !areArraysEqual(role.userIds || [], normalizedUserIds,);

    // Check actual changes in permissions
    const hasPermissionChanges =
        normalizedPermissionIds !== undefined &&
        !areArraysEqual(role.permissionIds || [], normalizedPermissionIds,);

    // No actual changes: do not update audit fields
    if (!hasFieldChanges && !hasUserChanges && !hasPermissionChanges) {
        return createResponse(
            role,
            'اطلاعات نقش با موفقیت ویرایش شد.',
        );
    }

    // Validate actor only when an actual change exists
    const normalizedActorId = validateActorId(actorId);

    const now = new Date().toISOString();

    // Update basic fields
    Object.assign(role, updates);

    // Synchronize users
    if (hasUserChanges) {
        syncRoleUsers(role, normalizedUserIds, normalizedActorId, now,);
    }

    // Synchronize permissions
    if (hasPermissionChanges) {
        syncRolePermissions(role, normalizedPermissionIds, normalizedActorId, now,);
    }

    // Update role audit fields
    updateAuditFields(role, normalizedActorId, now,);

    return createResponse(
        role,
        'اطلاعات نقش با موفقیت ویرایش شد.',
    );
};

// Delete Role
export const deleteRole = async (roleId, actorId) => {
    const normalizedRoleId = validateId(roleId);

    const roleIndex = mockRoles.findIndex((item) => item.id === normalizedRoleId,);

    if (roleIndex === -1) {
        throw createRoleError('نقش موردنظر پیدا نشد.', 'ROLE_NOT_FOUND',);
    }

    // Validate actor before changing anything
    const normalizedActorId = validateActorId(actorId);

    const now = new Date().toISOString();

    const role = mockRoles[roleIndex];

    // Remove role from all users and update their audit fields
    syncRoleUsers(role, [], normalizedActorId, now,);

    // Remove role from all permissions and update their audit fields
    syncRolePermissions(role, [], normalizedActorId, now,);

    // Remove role
    mockRoles.splice(roleIndex, 1);

    return createResponse(
        role,
        'نقش با موفقیت حذف شد.',
    );
};
