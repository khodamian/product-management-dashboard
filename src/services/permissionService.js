
import { mockPermissions } from '../mock/permissions';
import { mockRoles } from '../mock/roles';
import { mockUsers } from '../mock/users';

// ایجاد پاسخ استاندارد سرویس
const createResponse = (data, message = '', meta = null) => ({
    success: true,
    data,
    message,
    meta,
});

// ایجاد خطای استاندارد سرویس
const createPermissionError = (message, code, cause = null) => {
    const error = new Error(message);

    error.code = code;

    if (cause) {
        error.cause = cause;
    }

    return error;
};

// اعتبارسنجی ساختار payload
const validatePayload = (payload) => {
    if (
        payload === null ||
        typeof payload !== 'object' ||
        Array.isArray(payload)
    ) {
        throw createPermissionError('ساختار اطلاعات ارسالی معتبر نیست.', 'INVALID_PAYLOAD',);
    }
};

// اعتبارسنجی شناسه مثبت
const normalizePositiveId = (id, entityName, errorCode,) => {
    const normalizedId = Number(id);

    if (
        id === undefined ||
        id === null ||
        id === '' ||
        !Number.isInteger(normalizedId) ||
        normalizedId <= 0
    ) {
        throw createPermissionError(
            `شناسه ${entityName} معتبر نیست.`,
            errorCode,
        );
    }

    return normalizedId;
};

// اعتبارسنجی کاربر انجام‌دهنده عملیات
const validateActorId = (actorId) => {
    const normalizedActorId = normalizePositiveId(actorId, 'کاربر انجام‌دهنده عملیات', 'INVALID_ACTOR_ID',);

    const actorExists = mockUsers.some((user) => user.id === normalizedActorId,);

    if (!actorExists) {
        throw createPermissionError('کاربر انجام‌دهنده عملیات وجود ندارد.', 'ACTOR_NOT_FOUND',);
    }

    return normalizedActorId;
};

// به‌روزرسانی اطلاعات Audit
const updateAuditFields = (entity, actorId, now) => {
    entity.updatedBy = actorId;
    entity.updatedAt = now;
};

// تبدیل شناسه نقش‌ها به آرایه‌ای از اعداد یکتا
const normalizeRoleIds = (roleIds = []) => {
    if (!Array.isArray(roleIds)) {
        throw createPermissionError('ساختار نقش‌های انتخاب‌شده معتبر نیست.', 'INVALID_ROLE_IDS',);
    }

    const normalizedRoleIds = roleIds.map(Number);

    if (normalizedRoleIds.some((roleId) => !Number.isInteger(roleId) || roleId <= 0,)) {
        throw createPermissionError('شناسه یکی از نقش‌های انتخاب‌شده معتبر نیست.', 'INVALID_ROLE_ID',);
    }

    return [...new Set(normalizedRoleIds)];
};

// بررسی معتبر بودن نقش‌های انتخاب‌شده
const validateRoleIds = (roleIds) => {
    const invalidRoleId = roleIds.find((roleId) => !mockRoles.some((role) => role.id === roleId),);

    if (invalidRoleId !== undefined) {
        throw createPermissionError(`نقش با شناسه ${invalidRoleId} وجود ندارد.`, 'ROLE_NOT_FOUND',);
    }
};

// بررسی تکراری نبودن مجوز بر اساس resource و action
const validateUniqueFields = (data, excludedPermissionId = null,) => {
    const resource = data.resource?.trim().toLowerCase();
    const action = data.action?.trim().toLowerCase();

    const duplicatePermission = mockPermissions.some(
        (permission) =>
            permission.id !== excludedPermissionId &&
            permission.resource.toLowerCase() === resource &&
            permission.action.toLowerCase() === action,
    );

    if (duplicatePermission) {
        throw createPermissionError(
            'این مجوز قبلاً برای این منبع و عملیات ثبت شده است.',
            'DUPLICATE_PERMISSION',
        );
    }
};

// sync Permission and Roles relation
const syncPermissionRoles = (permission, newRoleIds, actorId, now,) => {
    const oldRoleIds = Array.isArray(permission.roleIds)
        ? [...permission.roleIds]
        : [];

    // نقش‌هایی که ارتباطشان با مجوز حذف می‌شود
    const removedRoleIds = oldRoleIds.filter(
        (roleId) => !newRoleIds.includes(roleId),
    );

    // نقش‌هایی که ارتباط جدیدی با مجوز پیدا می‌کنند
    const addedRoleIds = newRoleIds.filter(
        (roleId) => !oldRoleIds.includes(roleId),
    );

    // حذف ارتباط‌های قبلی
    removedRoleIds.forEach((roleId) => {
        const role = mockRoles.find((item) => item.id === roleId,);

        if (!role) return;

        const currentPermissionIds = Array.isArray(role.permissionIds)
            ? role.permissionIds
            : [];

        if (currentPermissionIds.includes(permission.id)) {
            role.permissionIds = currentPermissionIds.filter(
                (id) => id !== permission.id,
            );

            updateAuditFields(role, actorId, now);
        }
    });

    // اضافه کردن ارتباط‌های جدید
    addedRoleIds.forEach((roleId) => {
        const role = mockRoles.find((item) => item.id === roleId,);

        if (!role) return;

        const currentPermissionIds = Array.isArray(role.permissionIds)
            ? role.permissionIds
            : [];

        if (!currentPermissionIds.includes(permission.id)) {
            role.permissionIds = [...currentPermissionIds, permission.id,];

            updateAuditFields(role, actorId, now);
        }
    });

    // به‌روزرسانی ارتباط نقش‌ها در مجوز
    permission.roleIds = [...newRoleIds];
};

// get list of the Permissions 

import { compareValues } from '../utils/filtering/compareValues';

export const getPermissions = async ({
    search = '',
    filterBy = '',
    filterOperator = 'contains',
    filterValue = '',
    page = 1,
    pageSize = 10,
    sortBy = 'id',
    sortOrder = 'asc',
} = {}) => {
    try {
        if (typeof search !== 'string') {
            throw createPermissionError(
                'عبارت جست‌وجو معتبر نیست.',
                'INVALID_SEARCH',
            );
        }

        if (
            typeof filterBy !== 'string' ||
            typeof filterOperator !== 'string' ||
            typeof filterValue !== 'string'
        ) {
            throw createPermissionError(
                'اطلاعات فیلتر معتبر نیست.',
                'INVALID_FILTER',
            );
        }

        const normalizedSearch = search.trim().toLowerCase();
        const normalizedFilterBy = filterBy.trim();
        const normalizedFilterOperator = filterOperator.trim();
        const normalizedFilterValue = filterValue.trim();

        let permissions = [...mockPermissions];

        // جست‌وجوی عمومی
        if (normalizedSearch) {
            permissions = permissions.filter((permission) => {
                const searchableFields = [
                    permission.name,
                    permission.resource,
                    permission.action,
                    permission.description,
                ];

                return searchableFields.some((field) =>
                    String(field ?? '')
                        .toLowerCase()
                        .includes(normalizedSearch),
                );
            });
        }

        // فیلتر اختصاصی
        if (normalizedFilterBy && normalizedFilterValue) {
            const allowedFilterFields = [
                'id',
                'name',
                'resource',
                'action',
                'description',
                'role',
                'createdAt',
                'updatedAt',
            ];

            if (!allowedFilterFields.includes(normalizedFilterBy)) {
                throw createPermissionError(
                    'فیلد فیلتر معتبر نیست.',
                    'INVALID_FILTER_FIELD',
                );
            }

            const allowedOperators = [
                'contains',
                'equals',
                'greaterThan',
                'lessThan',
            ];

            if (!allowedOperators.includes(normalizedFilterOperator)) {
                throw createPermissionError(
                    'عملگر فیلتر معتبر نیست.',
                    'INVALID_FILTER_OPERATOR',
                );
            }

            // فیلتر بر اساس شناسه
            if (normalizedFilterBy === 'id') {
                if (normalizedFilterOperator !== 'equals') {
                    throw createPermissionError(
                        'عملگر فیلتر شناسه معتبر نیست.',
                        'INVALID_FILTER_OPERATOR',
                    );
                }

                const normalizedId = normalizePositiveId(
                    normalizedFilterValue,
                    'مجوز',
                    'INVALID_FILTER_VALUE',
                );

                permissions = permissions.filter(
                    (permission) => permission.id === normalizedId,
                );
            }

            // فیلتر بر اساس نام نقش
            else if (normalizedFilterBy === 'role') {
                if (
                    !['contains', 'equals'].includes(
                        normalizedFilterOperator,
                    )
                ) {
                    throw createPermissionError(
                        'عملگر فیلتر نقش معتبر نیست.',
                        'INVALID_FILTER_OPERATOR',
                    );
                }

                const matchingRoleIds = mockRoles
                    .filter((role) =>
                        compareValues(
                            role.name,
                            normalizedFilterValue,
                            normalizedFilterOperator,
                        ),
                    )
                    .map((role) => role.id);

                permissions = permissions.filter((permission) =>
                    (permission.roleIds || []).some((roleId) =>
                        matchingRoleIds.includes(roleId),
                    ),
                );
            }

            // فیلتر بر اساس تاریخ
            else if (
                ['createdAt', 'updatedAt'].includes(normalizedFilterBy)
            ) {
                if (
                    !['equals', 'greaterThan', 'lessThan'].includes(
                        normalizedFilterOperator,
                    )
                ) {
                    throw createPermissionError(
                        'عملگر فیلتر تاریخ معتبر نیست.',
                        'INVALID_FILTER_OPERATOR',
                    );
                }

                const filterTimestamp = Date.parse(normalizedFilterValue);

                if (Number.isNaN(filterTimestamp)) {
                    throw createPermissionError(
                        'مقدار تاریخ فیلتر معتبر نیست.',
                        'INVALID_FILTER_VALUE',
                    );
                }

                permissions = permissions.filter((permission) => {
                    const actualTimestamp = Date.parse(
                        permission[normalizedFilterBy],
                    );

                    if (Number.isNaN(actualTimestamp)) {
                        return false;
                    }

                    return compareValues(
                        actualTimestamp,
                        filterTimestamp,
                        normalizedFilterOperator,
                    );
                });
            }

            // فیلتر بر اساس سایر فیلدهای متنی
            else {
                if (
                    !['contains', 'equals'].includes(
                        normalizedFilterOperator,
                    )
                ) {
                    throw createPermissionError(
                        'عملگر فیلتر متنی معتبر نیست.',
                        'INVALID_FILTER_OPERATOR',
                    );
                }

                permissions = permissions.filter((permission) =>
                    compareValues(
                        permission[normalizedFilterBy],
                        normalizedFilterValue,
                        normalizedFilterOperator,
                    ),
                );
            }
        }

        // مرتب‌سازی
        const allowedSortFields = [
            'id',
            'name',
            'resource',
            'action',
            'createdAt',
            'updatedAt',
        ];

        if (!allowedSortFields.includes(sortBy)) {
            throw createPermissionError(
                'فیلد مرتب‌سازی معتبر نیست.',
                'INVALID_SORT_FIELD',
            );
        }

        if (!['asc', 'desc'].includes(sortOrder)) {
            throw createPermissionError(
                'ترتیب مرتب‌سازی معتبر نیست.',
                'INVALID_SORT_ORDER',
            );
        }

        permissions.sort((a, b) => {
            const valueA = a[sortBy];
            const valueB = b[sortBy];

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

        // صفحه‌بندی
        const normalizedPage = Math.max(
            1,
            Math.floor(Number(page) || 1),
        );

        const normalizedPageSize = Math.max(
            1,
            Math.floor(Number(pageSize) || 10),
        );

        const total = permissions.length;
        const totalPages = Math.ceil(total / normalizedPageSize);

        const startIndex = (normalizedPage - 1) * normalizedPageSize;

        const paginatedPermissions = permissions.slice(
            startIndex,
            startIndex + normalizedPageSize,
        );

        return createResponse(
            paginatedPermissions,
            'فهرست مجوزها دریافت شد.',
            {
                total,
                page: normalizedPage,
                pageSize: normalizedPageSize,
                totalPages,
            },
        );
    } catch (error) {
        if (error.code) {
            throw error;
        }

        throw createPermissionError(
            'دریافت فهرست مجوزها با خطا مواجه شد.',
            'GET_PERMISSIONS_FAILED',
            error,
        );
    }
};


// get Permission info for a Permission
export const getPermissionById = async (permissionId) => {
    const normalizedPermissionId = normalizePositiveId(
        permissionId,
        'مجوز',
        'INVALID_PERMISSION_ID',
    );

    const permission = mockPermissions.find((item) => item.id === normalizedPermissionId,);

    if (!permission) {
        throw createPermissionError('مجوز موردنظر پیدا نشد.', 'PERMISSION_NOT_FOUND',);
    }

    return createResponse(
        permission,
        'اطلاعات مجوز دریافت شد.',
    );
};

// دریافت مجوزهای یک نقش
export const getPermissionsByRoleId = async (roleId) => {
    const normalizedRoleId = normalizePositiveId(roleId, 'نقش', 'INVALID_ROLE_ID',);

    const role = mockRoles.find((item) => item.id === normalizedRoleId,);

    if (!role) {
        throw createPermissionError('نقش موردنظر پیدا نشد.', 'ROLE_NOT_FOUND',);
    }

    const permissions = mockPermissions.filter(
        (permission) => (permission.roleIds || []).includes(normalizedRoleId),
    );

    return createResponse(
        permissions,
        'فهرست مجوزهای نقش دریافت شد.',
    );
};

// create new Permission
export const createPermission = async (payload = {}) => {
    validatePayload(payload);

    const {
        name,
        resource,
        action,
        description = '',
        roleIds = [],
        actorId,
    } = payload;

    // اعتبارسنجی فیلدهای الزامی
    if (
        typeof name !== 'string' ||
        !name.trim() ||
        typeof resource !== 'string' ||
        !resource.trim() ||
        typeof action !== 'string' ||
        !action.trim()
    ) {
        throw createPermissionError('نام، منبع و عملیات مجوز الزامی هستند.', 'REQUIRED_FIELDS',);
    }

    // اعتبارسنجی توضیحات
    if (typeof description !== 'string') {
        throw createPermissionError('ساختار توضیحات مجوز معتبر نیست.', 'INVALID_DESCRIPTION',);
    }

    // آماده‌سازی منبع و عملیات
    const normalizedResource = resource.trim().toLowerCase();
    const normalizedAction = action.trim().toLowerCase();

    // آماده‌سازی و اعتبارسنجی نقش‌ها
    const normalizedRoleIds = normalizeRoleIds(roleIds);

    validateRoleIds(normalizedRoleIds);

    // اعتبارسنجی کاربر ایجادکننده
    const normalizedActorId = validateActorId(actorId);

    // بررسی تکراری نبودن مجوز
    validateUniqueFields({ resource: normalizedResource, action: normalizedAction, });

    const now = new Date().toISOString();

    // ایجاد شیء مجوز جدید
    const newPermission = {
        id: Math.max(0, ...mockPermissions.map((permission) => permission.id,),) + 1,
        name: name.trim(),
        resource: normalizedResource,
        action: normalizedAction,
        description: description.trim(),
        roleIds: [],
        createdAt: now,
        updatedAt: now,
        createdBy: normalizedActorId,
        updatedBy: normalizedActorId,
    };

    // اضافه کردن مجوز به فهرست
    mockPermissions.push(newPermission);

    // همگام‌سازی ارتباط نقش‌ها
    syncPermissionRoles(newPermission, normalizedRoleIds, normalizedActorId, now,);

    return createResponse(
        newPermission,
        'مجوز جدید با موفقیت ایجاد شد.',
    );
};

// update Permission info
export const updatePermission = async (permissionId, payload = {},) => {
    validatePayload(payload);

    const normalizedPermissionId = normalizePositiveId(permissionId, 'مجوز', 'INVALID_PERMISSION_ID',);

    const permission = mockPermissions.find((item) => item.id === normalizedPermissionId,);

    if (!permission) {
        throw createPermissionError('مجوز موردنظر پیدا نشد.', 'PERMISSION_NOT_FOUND',);
    }

    const {
        name,
        resource,
        action,
        description,
        roleIds,
        actorId,
    } = payload;

    const updates = {};

    // اعتبارسنجی و آماده‌سازی نام مجوز
    if (name !== undefined) {
        if (typeof name !== 'string' || !name.trim()) {
            throw createPermissionError('نام مجوز نمی‌تواند خالی باشد.', 'INVALID_PERMISSION_NAME',);
        }

        updates.name = name.trim();
    }

    // اعتبارسنجی و آماده‌سازی منبع
    if (resource !== undefined) {
        if (typeof resource !== 'string' || !resource.trim()) {
            throw createPermissionError('منبع مجوز نمی‌تواند خالی باشد.', 'INVALID_RESOURCE',);
        }

        updates.resource = resource.trim().toLowerCase();
    }

    // اعتبارسنجی و آماده‌سازی عملیات
    if (action !== undefined) {
        if (typeof action !== 'string' || !action.trim()) {
            throw createPermissionError('عملیات مجوز نمی‌تواند خالی باشد.', 'INVALID_ACTION',);
        }

        updates.action = action.trim().toLowerCase();
    }

    // اعتبارسنجی و آماده‌سازی توضیحات
    if (description !== undefined) {
        if (typeof description !== 'string') {
            throw createPermissionError('ساختار توضیحات مجوز معتبر نیست.', 'INVALID_DESCRIPTION',);
        }

        updates.description = description.trim();
    }

    // بررسی تکراری نبودن منبع و عملیات
    validateUniqueFields(
        {
            resource: updates.resource ?? permission.resource,
            action: updates.action ?? permission.action,
        },
        permission.id,
    );

    // اعتبارسنجی نقش‌های جدید
    if (roleIds !== undefined) {
        updates.roleIds = normalizeRoleIds(roleIds);

        validateRoleIds(updates.roleIds);
    }

    // بررسی تغییر واقعی فیلدهای مجوز، به‌جز roleIds
    const hasFieldChanges = Object.entries(updates).some(
        ([key, value]) => key !== 'roleIds' && permission[key] !== value,
    );

    // بررسی تغییر واقعی ارتباط نقش‌ها
    const currentRoleIds = Array.isArray(permission.roleIds)
        ? permission.roleIds
        : [];

    const hasRoleChanges =
        updates.roleIds !== undefined &&
        (
            updates.roleIds.length !== currentRoleIds.length ||
            updates.roleIds.some((roleId) => !currentRoleIds.includes(roleId),)
        );

    // اگر هیچ تغییری وجود ندارد، Audit تغییر نمی‌کند
    if (!hasFieldChanges && !hasRoleChanges) {
        return createResponse(
            permission,
            'اطلاعات مجوز با موفقیت ویرایش شد.',
        );
    }

    // اعتبارسنجی کاربر ویرایش‌کننده
    const normalizedActorId = validateActorId(actorId);

    const now = new Date().toISOString();

    // همگام‌سازی ارتباط نقش‌ها
    if (hasRoleChanges) {
        syncPermissionRoles(permission, updates.roleIds, normalizedActorId, now,);
    }

    // جلوگیری از انتساب مجدد roleIds
    delete updates.roleIds;

    // اعمال تغییرات روی اطلاعات مجوز
    Object.assign(permission, updates);

    // به‌روزرسانی اطلاعات Audit مجوز
    updateAuditFields(permission, normalizedActorId, now,);

    return createResponse(
        permission,
        'اطلاعات مجوز با موفقیت ویرایش شد.',
    );
};

// delete Permission
export const deletePermission = async (permissionId, actorId,) => {
    const normalizedPermissionId = normalizePositiveId(permissionId, 'مجوز', 'INVALID_PERMISSION_ID',);

    const permissionIndex = mockPermissions.findIndex(
        (item) => item.id === normalizedPermissionId,
    );

    if (permissionIndex === -1) {
        throw createPermissionError('مجوز موردنظر پیدا نشد.', 'PERMISSION_NOT_FOUND',);
    }

    // اعتبارسنجی کاربر انجام‌دهنده حذف
    const normalizedActorId = validateActorId(actorId);

    const now = new Date().toISOString();

    const permission = mockPermissions[permissionIndex];

    // حذف ارتباط مجوز با نقش‌ها
    syncPermissionRoles(permission, [], normalizedActorId, now,);

    // حذف مجوز از فهرست
    const [deletedPermission] = mockPermissions.splice(permissionIndex, 1,);

    return createResponse(
        { id: deletedPermission.id },
        'مجوز با موفقیت حذف شد.',
    );
};
