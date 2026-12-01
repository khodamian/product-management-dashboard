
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
        throw createPermissionError(
            'ساختار اطلاعات ارسالی معتبر نیست.',
            'INVALID_PAYLOAD',
        );
    }
};

// اعتبارسنجی شناسه کاربر انجام‌دهنده عملیات
const validateActorId = (actorId) => {
    if (
        actorId === undefined ||
        actorId === null ||
        !Number.isInteger(Number(actorId)) ||
        Number(actorId) <= 0
    ) {
        throw createPermissionError(
            'شناسه کاربر انجام‌دهنده عملیات معتبر نیست.',
            'INVALID_ACTOR_ID',
        );
    }

    const normalizedActorId = Number(actorId);

    const actorExists = mockUsers.some(
        (user) => user.id === normalizedActorId,
    );

    if (!actorExists) {
        throw createPermissionError(
            'کاربر انجام‌دهنده عملیات وجود ندارد.',
            'ACTOR_NOT_FOUND',
        );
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
        throw createPermissionError(
            'ساختار نقش‌های انتخاب‌شده معتبر نیست.',
            'INVALID_ROLE_IDS',
        );
    }

    const normalizedRoleIds = roleIds.map(Number);

    if (
        normalizedRoleIds.some(
            (roleId) => !Number.isInteger(roleId) || roleId <= 0,
        )
    ) {
        throw createPermissionError(
            'شناسه یکی از نقش‌های انتخاب‌شده معتبر نیست.',
            'INVALID_ROLE_ID',
        );
    }

    return [...new Set(normalizedRoleIds)];
};

// بررسی معتبر بودن نقش‌های انتخاب‌شده
const validateRoleIds = (roleIds) => {
    const invalidRoleId = roleIds.find(
        (roleId) =>
            !mockRoles.some((role) => role.id === roleId),
    );

    if (invalidRoleId !== undefined) {
        throw createPermissionError(
            `نقش با شناسه ${invalidRoleId} وجود ندارد.`,
            'ROLE_NOT_FOUND',
        );
    }
};

// بررسی تکراری نبودن مجوز بر اساس resource و action
const validateUniqueFields = (
    data,
    excludedPermissionId = null,
) => {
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

// همگام‌سازی ارتباط مجوز و نقش‌ها
const syncPermissionRoles = (
    permission,
    newRoleIds,
    actorId,
    now,
) => {
    const oldRoleIds = [...permission.roleIds];

    // جایگزینی نقش‌های مجوز
    permission.roleIds = [...newRoleIds];

    // نقش‌هایی که ارتباطشان با مجوز حذف می‌شود
    const removedRoleIds = oldRoleIds.filter(
        (roleId) => !newRoleIds.includes(roleId),
    );

    removedRoleIds.forEach((roleId) => {
        const role = mockRoles.find(
            (item) => item.id === roleId,
        );

        if (
            role &&
            role.permissionIds.includes(permission.id)
        ) {
            role.permissionIds = role.permissionIds.filter(
                (id) => id !== permission.id,
            );

            updateAuditFields(role, actorId, now);
        }
    });

    // نقش‌هایی که ارتباط جدیدی با مجوز پیدا می‌کنند
    const addedRoleIds = newRoleIds.filter(
        (roleId) => !oldRoleIds.includes(roleId),
    );

    addedRoleIds.forEach((roleId) => {
        const role = mockRoles.find(
            (item) => item.id === roleId,
        );

        if (
            role &&
            !role.permissionIds.includes(permission.id)
        ) {
            role.permissionIds.push(permission.id);

            updateAuditFields(role, actorId, now);
        }
    });
};

// دریافت فهرست مجوزها
export const getPermissions = async ({
    search = '',
    roleId,
    resource,
    action,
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

        const normalizedSearch = search.trim().toLowerCase();

        let permissions = [...mockPermissions];

        // جست‌وجو در اطلاعات مجوزها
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

        // فیلتر بر اساس نقش
        if (
            roleId !== undefined &&
            roleId !== null &&
            roleId !== ''
        ) {
            const normalizedRoleId = Number(roleId);

            if (
                !Number.isInteger(normalizedRoleId) ||
                normalizedRoleId <= 0
            ) {
                throw createPermissionError(
                    'شناسه نقش برای فیلتر معتبر نیست.',
                    'INVALID_ROLE_ID',
                );
            }

            permissions = permissions.filter(
                (permission) =>
                    permission.roleIds.includes(normalizedRoleId),
            );
        }

        // فیلتر بر اساس منبع
        if (resource !== undefined && resource !== '') {
            if (typeof resource !== 'string') {
                throw createPermissionError(
                    'منبع مجوز معتبر نیست.',
                    'INVALID_RESOURCE',
                );
            }

            permissions = permissions.filter(
                (permission) =>
                    permission.resource === resource.trim().toLowerCase(),
            );
        }

        // فیلتر بر اساس عملیات
        if (action !== undefined && action !== '') {
            if (typeof action !== 'string') {
                throw createPermissionError(
                    'عملیات مجوز معتبر نیست.',
                    'INVALID_ACTION',
                );
            }

            permissions = permissions.filter(
                (permission) =>
                    permission.action === action.trim().toLowerCase(),
            );
        }

        // مرتب‌سازی مجوزها
        const allowedSortFields = [
            'id',
            'name',
            'resource',
            'action',
            'createdAt',
            'updatedAt',
        ];

        if (allowedSortFields.includes(sortBy)) {
            permissions.sort((a, b) => {
                const valueA = a[sortBy];
                const valueB = b[sortBy];

                // Keep empty values at the end in both sort directions
                const isEmptyA = valueA === null || valueA === undefined;
                const isEmptyB = valueB === null || valueB === undefined;

                if (isEmptyA && isEmptyB) return 0;
                if (isEmptyA) return 1;
                if (isEmptyB) return -1;

                let comparison = 0;

                if (typeof valueA === 'string' && typeof valueB === 'string') {
                    comparison = valueA.localeCompare(valueB);
                } else {
                    comparison = valueA - valueB;
                }

                return sortOrder === 'asc' ? comparison : -comparison;
            });
        }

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

        const totalPages = Math.ceil(total / normalizedPageSize,);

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
        throw createPermissionError(
            'دریافت فهرست مجوزها با خطا مواجه شد.',
            'GET_PERMISSIONS_FAILED',
            error,
        );
    }
};

// دریافت اطلاعات یک مجوز
export const getPermissionById = async (permissionId) => {
    const permission = mockPermissions.find(
        (item) => item.id === Number(permissionId),
    );

    if (!permission) {
        throw createPermissionError(
            'مجوز موردنظر پیدا نشد.',
            'PERMISSION_NOT_FOUND',
        );
    }

    return createResponse(
        permission,
        'اطلاعات مجوز دریافت شد.',
    );
};

// دریافت مجوزهای یک نقش
export const getPermissionsByRoleId = async (roleId) => {
    const normalizedRoleId = Number(roleId);

    const role = mockRoles.find(
        (item) => item.id === normalizedRoleId,
    );

    if (!role) {
        throw createPermissionError(
            'نقش موردنظر پیدا نشد.',
            'ROLE_NOT_FOUND',
        );
    }

    const permissions = mockPermissions.filter(
        (permission) =>
            permission.roleIds.includes(normalizedRoleId),
    );

    return createResponse(
        permissions,
        'فهرست مجوزهای نقش دریافت شد.',
    );
};

// ایجاد مجوز جدید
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
        throw createPermissionError(
            'نام، منبع و عملیات مجوز الزامی هستند.',
            'REQUIRED_FIELDS',
        );
    }

    // اعتبارسنجی توضیحات
    if (typeof description !== 'string') {
        throw createPermissionError(
            'ساختار توضیحات مجوز معتبر نیست.',
            'INVALID_DESCRIPTION',
        );
    }

    // یکسان‌سازی منبع و عملیات
    const normalizedResource = resource.trim().toLowerCase();
    const normalizedAction = action.trim().toLowerCase();

    // بررسی تکراری نبودن مجوز
    validateUniqueFields({
        resource: normalizedResource,
        action: normalizedAction,
    });

    // آماده‌سازی و اعتبارسنجی نقش‌ها
    const normalizedRoleIds = normalizeRoleIds(roleIds);

    validateRoleIds(normalizedRoleIds);

    // اعتبارسنجی کاربر ایجادکننده
    const normalizedActorId = validateActorId(actorId);

    const now = new Date().toISOString();

    // ایجاد شیء مجوز جدید
    const newPermission = {
        id:
            Math.max(
                0,
                ...mockPermissions.map(
                    (permission) => permission.id,
                ),
            ) + 1,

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

    // اضافه کردن مجوز به فهرست مجوزها
    mockPermissions.push(newPermission);

    // اختصاص نقش‌ها و همگام‌سازی ارتباطات
    syncPermissionRoles(
        newPermission,
        normalizedRoleIds,
        normalizedActorId,
        now,
    );

    return createResponse(
        newPermission,
        'مجوز جدید با موفقیت ایجاد شد.',
    );
};

// ویرایش اطلاعات مجوز
export const updatePermission = async (
    permissionId,
    payload = {},
) => {
    validatePayload(payload);

    const permission = mockPermissions.find(
        (item) => item.id === Number(permissionId),
    );

    if (!permission) {
        throw createPermissionError(
            'مجوز موردنظر پیدا نشد.',
            'PERMISSION_NOT_FOUND',
        );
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
            throw createPermissionError(
                'نام مجوز نمی‌تواند خالی باشد.',
                'INVALID_PERMISSION_NAME',
            );
        }

        updates.name = name.trim();
    }

    // اعتبارسنجی و آماده‌سازی منبع
    if (resource !== undefined) {
        if (
            typeof resource !== 'string' ||
            !resource.trim()
        ) {
            throw createPermissionError(
                'منبع مجوز نمی‌تواند خالی باشد.',
                'INVALID_RESOURCE',
            );
        }

        updates.resource = resource.trim().toLowerCase();
    }

    // اعتبارسنجی و آماده‌سازی عملیات
    if (action !== undefined) {
        if (
            typeof action !== 'string' ||
            !action.trim()
        ) {
            throw createPermissionError(
                'عملیات مجوز نمی‌تواند خالی باشد.',
                'INVALID_ACTION',
            );
        }

        updates.action = action.trim().toLowerCase();
    }

    // اعتبارسنجی و آماده‌سازی توضیحات
    if (description !== undefined) {
        if (typeof description !== 'string') {
            throw createPermissionError(
                'ساختار توضیحات مجوز معتبر نیست.',
                'INVALID_DESCRIPTION',
            );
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

    // بررسی وجود تغییر واقعی در فیلدهای مجوز
    const hasFieldChanges = Object.entries(updates).some(
        ([key, value]) => permission[key] !== value,
    );

    // بررسی تغییر واقعی ارتباط نقش‌ها
    const hasRoleChanges =
        updates.roleIds !== undefined &&
        (
            updates.roleIds.length !== permission.roleIds.length ||
            updates.roleIds.some(
                (roleId) => !permission.roleIds.includes(roleId),
            )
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

    // همگام‌سازی ارتباط مجوز و نقش‌ها
    if (hasRoleChanges) {
        syncPermissionRoles(
            permission,
            updates.roleIds,
            normalizedActorId,
            now,
        );
    }

    // جلوگیری از انتساب مجدد roleIds
    delete updates.roleIds;

    // اعمال تغییرات روی اطلاعات مجوز
    Object.assign(permission, updates);

    // به‌روزرسانی اطلاعات Audit مجوز
    updateAuditFields(
        permission,
        normalizedActorId,
        now,
    );

    return createResponse(
        permission,
        'اطلاعات مجوز با موفقیت ویرایش شد.',
    );
};

// حذف مجوز
export const deletePermission = async (
    permissionId,
    actorId,
) => {
    // پیدا کردن موقعیت مجوز در فهرست مجوزها
    const permissionIndex = mockPermissions.findIndex(
        (item) => item.id === Number(permissionId),
    );

    // بررسی وجود مجوز
    if (permissionIndex === -1) {
        throw createPermissionError(
            'مجوز موردنظر پیدا نشد.',
            'PERMISSION_NOT_FOUND',
        );
    }

    // اعتبارسنجی کاربر انجام‌دهنده حذف
    const normalizedActorId = validateActorId(actorId);

    const now = new Date().toISOString();

    // دریافت مجوز
    const permission = mockPermissions[permissionIndex];

    // حذف تمام ارتباطات مجوز با نقش‌های مرتبط
    syncPermissionRoles(
        permission,
        [],
        normalizedActorId,
        now,
    );

    // حذف مجوز از فهرست مجوزها
    const [deletedPermission] = mockPermissions.splice(
        permissionIndex,
        1,
    );

    return createResponse(
        { id: deletedPermission.id },
        'مجوز با موفقیت حذف شد.',
    );
};
