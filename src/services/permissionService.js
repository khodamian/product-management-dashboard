
import { mockPermissions } from '../mock/permissions';
import { mockRoles } from '../mock/roles';
import { mockUsers } from '../mock/users';
import { compareValues } from '../utils/filtering/compareValues';

// Create a standardized service response
const createResponse = (data, message = '', meta = null) => ({
    success: true,
    data,
    message,
    meta,
});

// Create a standardized service error
const createPermissionError = (message, code, cause = null) => {
    const error = new Error(message, cause ? { cause } : undefined,);

    error.code = code;

    return error;
};

// Normalize text
const normalizeText = (value) => value.trim().toLowerCase();

// Validate the structure of the submitted data
const validatePayload = (payload) => {
    if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
        throw createPermissionError('ساختار اطلاعات ارسالی معتبر نیست.', 'INVALID_PAYLOAD',);
    }
};

// Validate positive ID
const validateId = (id, entity = 'PERMISSION', errorCode = `INVALID_${entity}_ID`,) => {
    const normalizedId = Number(id);

    if (
        id === undefined ||
        id === null ||
        id === '' ||
        !Number.isInteger(normalizedId) ||
        normalizedId <= 0
    ) {
        throw createPermissionError(`شناسه ${entity} معتبر نیست.`, errorCode,);
    }

    return normalizedId;
};

// Get the next ID
const getNextId = (items) => {
    if (items.length === 0) {
        return 1;
    }

    return Math.max(...items.map((item) => item.id)) + 1;
};

// Find permission by ID
const findPermissionById = (permissionId) =>
    mockPermissions.find((permission) => permission.id === permissionId,);

// Validate permission existence
const validatePermissionExists = (permissionId) => {
    const permission = findPermissionById(permissionId);

    if (!permission) {
        throw createPermissionError('مجوز موردنظر پیدا نشد.', 'PERMISSION_NOT_FOUND',);
    }

    return permission;
};

// Validate the user performing the operation
const validateActorId = (actorId) => {
    const normalizedActorId = validateId(actorId, 'ACTOR', 'INVALID_ACTOR_ID',);

    const actorExists = mockUsers.some((user) => user.id === normalizedActorId,);

    if (!actorExists) {
        throw createPermissionError('کاربر انجام‌دهنده عملیات وجود ندارد.', 'ACTOR_NOT_FOUND',);
    }

    return normalizedActorId;
};

// Update audit fields
const updateAuditFields = (entity, actorId, now) => {
    entity.updatedBy = actorId;
    entity.updatedAt = now;
};

// Convert role IDs into an array of unique numbers
const normalizeRoleIds = (roleIds = []) => {
    if (!Array.isArray(roleIds)) {
        throw createPermissionError('ساختار نقش‌های انتخاب‌شده معتبر نیست.', 'INVALID_ROLE_IDS',);
    }

    const normalizedRoleIds = roleIds.map(Number);

    if (
        normalizedRoleIds.some((roleId) => !Number.isInteger(roleId) || roleId <= 0,)
    ) {
        throw createPermissionError(
            'شناسه یکی از نقش‌های انتخاب‌شده معتبر نیست.',
            'INVALID_ROLE_ID',
        );
    }

    return [...new Set(normalizedRoleIds)];
};

// Validate the existence of the selected roles
const validateRoleIds = (roleIds) => {
    const invalidRoleId = roleIds.find(
        (roleId) => !mockRoles.some((role) => role.id === roleId),
    );

    if (invalidRoleId !== undefined) {
        throw createPermissionError(`نقش با شناسه ${invalidRoleId} وجود ندارد.`, 'ROLE_NOT_FOUND',);
    }
};

// Validate unique permission fields
const validateUniqueFields = (data, excludedPermissionId = null,) => {
    const resource = data.resource.trim().toLowerCase();
    const action = data.action.trim().toLowerCase();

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

// Synchronize the bidirectional relationship between permissions and roles
const syncPermissionRoles = (permission, newRoleIds, actorId, now,) => {
    const oldRoleIds = Array.isArray(permission.roleIds) ? [...permission.roleIds] : [];

    // نقش‌هایی که ارتباطشان با مجوز حذف می‌شود
    const removedRoleIds = oldRoleIds.filter((roleId) => !newRoleIds.includes(roleId),);

    // نقش‌هایی که ارتباط جدیدی با مجوز پیدا می‌کنند
    const addedRoleIds = newRoleIds.filter((roleId) => !oldRoleIds.includes(roleId),);

    // حذف ارتباط‌های قبلی
    removedRoleIds.forEach((roleId) => {
        const role = mockRoles.find((item) => item.id === roleId,);

        if (!role) return;

        const currentPermissionIds = Array.isArray(role.permissionIds,) ? role.permissionIds : [];

        if (currentPermissionIds.includes(permission.id)) {
            role.permissionIds = currentPermissionIds.filter((id) => id !== permission.id,);

            updateAuditFields(role, actorId, now);
        }
    });

    // اضافه کردن ارتباط‌های جدید
    addedRoleIds.forEach((roleId) => {
        const role = mockRoles.find((item) => item.id === roleId,);

        if (!role) return;

        const currentPermissionIds = Array.isArray(role.permissionIds,) ? role.permissionIds : [];

        if (!currentPermissionIds.includes(permission.id)) {
            role.permissionIds = [...currentPermissionIds, permission.id,];

            updateAuditFields(role, actorId, now);
        }
    });

    // به‌روزرسانی ارتباط نقش‌ها در مجوز
    permission.roleIds = [...newRoleIds];
};

// Get the list of permissions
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
            throw createPermissionError('عبارت جست‌وجو معتبر نیست.', 'INVALID_SEARCH',);
        }

        if (typeof filterBy !== 'string' || typeof filterOperator !== 'string') {
            throw createPermissionError('اطلاعات فیلتر معتبر نیست.', 'INVALID_FILTER',);
        }

        let permissions = [...mockPermissions];

        // جست‌وجوی عمومی
        const normalizedSearch = normalizeText(search);

        if (normalizedSearch) {
            permissions = permissions.filter(
                (permission) => {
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
                },
            );
        }

        // فیلتر اختصاصی
        if (filterBy) {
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

            if (!allowedFilterFields.includes(filterBy)) {
                throw createPermissionError('فیلد فیلتر معتبر نیست.', 'INVALID_FILTER_FIELD',);
            }

            const allowedOperators = ['contains', 'equals', 'greaterThan', 'lessThan',];

            if (!allowedOperators.includes(filterOperator)) {
                throw createPermissionError('عملگر فیلتر معتبر نیست.', 'INVALID_FILTER_OPERATOR',);
            }

            if (filterValue === '' || filterValue === null || filterValue === undefined) {
                throw createPermissionError('مقدار فیلتر الزامی است.', 'INVALID_FILTER_VALUE',);
            }

            // فیلتر بر اساس شناسه
            if (filterBy === 'id') {
                if (filterOperator !== 'equals') {
                    throw createPermissionError('عملگر فیلتر شناسه معتبر نیست.', 'INVALID_FILTER_OPERATOR',);
                }

                const normalizedId = validateId(filterValue, 'PERMISSION', 'INVALID_FILTER_VALUE',);

                permissions = permissions.filter(
                    (permission) => compareValues(permission.id, normalizedId, filterOperator,),
                );
            }

            // فیلتر بر اساس نام نقش
            else if (filterBy === 'role') {
                if (!['contains', 'equals'].includes(filterOperator,)) {
                    throw createPermissionError('عملگر فیلتر نقش معتبر نیست.', 'INVALID_FILTER_OPERATOR',);
                }

                if (typeof filterValue !== 'string') {
                    throw createPermissionError('مقدار فیلتر نقش باید از نوع رشته باشد.', 'INVALID_FILTER_VALUE',);
                }

                const normalizedFilterValue = normalizeText(filterValue);

                const matchingRoleIds = mockRoles
                    .filter((role) => compareValues(role.name, normalizedFilterValue, filterOperator,),)
                    .map((role) => role.id);

                permissions = permissions.filter(
                    (permission) => (permission.roleIds || []).some((roleId) => matchingRoleIds.includes(roleId),),
                );
            }

            // فیلتر بر اساس تاریخ
            else if (['createdAt', 'updatedAt'].includes(filterBy)) {
                if (!['equals', 'greaterThan', 'lessThan'].includes(filterOperator,)
                ) {
                    throw createPermissionError('عملگر فیلتر تاریخ معتبر نیست.', 'INVALID_FILTER_OPERATOR',);
                }

                const normalizedTimestamp = Date.parse(filterValue,);

                if (Number.isNaN(normalizedTimestamp)) {
                    throw createPermissionError('مقدار تاریخ فیلتر معتبر نیست.', 'INVALID_FILTER_VALUE',);
                }

                permissions = permissions.filter(
                    (permission) => {
                        const actualTimestamp = Date.parse(permission[filterBy],);

                        return (
                            !Number.isNaN(actualTimestamp) &&
                            compareValues(actualTimestamp, normalizedTimestamp, filterOperator,)
                        );
                    },
                );
            }

            // فیلتر بر اساس سایر فیلدهای متنی
            else {
                if (!['contains', 'equals'].includes(filterOperator,)) {
                    throw createPermissionError('عملگر فیلتر متنی معتبر نیست.', 'INVALID_FILTER_OPERATOR',);
                }

                if (typeof filterValue !== 'string') {
                    throw createPermissionError('مقدار فیلتر متنی معتبر نیست.', 'INVALID_FILTER_VALUE',);
                }

                const normalizedFilterValue = normalizeText(filterValue);

                permissions = permissions.filter(
                    (permission) => compareValues(permission[filterBy], normalizedFilterValue, filterOperator,),
                );
            }
        }

        // مرتب‌سازی
        const allowedSortFields = ['id', 'name', 'resource', 'action', 'createdAt', 'updatedAt',];

        if (!allowedSortFields.includes(sortBy)) {
            throw createPermissionError('فیلد مرتب‌سازی معتبر نیست.', 'INVALID_SORT_FIELD',);
        }

        if (!['asc', 'desc'].includes(sortOrder)) {
            throw createPermissionError('ترتیب مرتب‌سازی معتبر نیست.', 'INVALID_SORT_ORDER',);
        }

        permissions.sort((a, b) => {
            const valueA = a[sortBy];
            const valueB = b[sortBy];

            const isEmptyA = valueA === null || valueA === undefined;

            const isEmptyB = valueB === null || valueB === undefined;

            // مقادیر خالی در هر دو جهت در انتها قرار می‌گیرند
            if (isEmptyA && isEmptyB) return 0;
            if (isEmptyA) return 1;
            if (isEmptyB) return -1;

            const comparison =
                typeof valueA === 'string' &&
                    typeof valueB === 'string'
                    ? valueA.localeCompare(valueB)
                    : valueA < valueB
                        ? -1
                        : valueA > valueB
                            ? 1
                            : 0;

            return sortOrder === 'asc' ? comparison : -comparison;
        });

        // صفحه‌بندی
        const normalizedPage = Math.max(1, Math.floor(Number(page) || 1),);

        const normalizedPageSize = Math.max(1, Math.floor(Number(pageSize) || 10),);

        const total = permissions.length;
        const totalPages = Math.ceil(total / normalizedPageSize,);

        const startIndex = (normalizedPage - 1) * normalizedPageSize;

        permissions = permissions.slice(startIndex, startIndex + normalizedPageSize,);

        return createResponse(
            permissions,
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

        throw createPermissionError('دریافت فهرست مجوزها با خطا مواجه شد.', 'GET_PERMISSIONS_FAILED', error,);
    }
};

// Get permission by ID
export const getPermissionById = async (permissionId) => {
    const normalizedPermissionId = validateId(permissionId, 'PERMISSION',);

    const permission = validatePermissionExists(normalizedPermissionId,);

    return createResponse(
        permission,
        'اطلاعات مجوز دریافت شد.',
    );
};

// Get permissions by role ID
export const getPermissionsByRoleId = async (roleId) => {
    const normalizedRoleId = validateId(roleId, 'ROLE');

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

// Create a new permission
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
    const normalizedResource = normalizeText(resource);
    const normalizedAction = normalizeText(action);

    // آماده‌سازی و اعتبارسنجی نقش‌ها
    const normalizedRoleIds = normalizeRoleIds(roleIds);

    validateRoleIds(normalizedRoleIds);

    // اعتبارسنجی کاربر ایجادکننده
    const normalizedActorId = validateActorId(actorId);

    // بررسی تکراری نبودن مجوز
    validateUniqueFields({
        resource: normalizedResource,
        action: normalizedAction,
    });

    const now = new Date().toISOString();

    // ایجاد مجوز جدید
    const newPermission = {
        id: getNextId(mockPermissions),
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

    // ثبت مجوز
    mockPermissions.push(newPermission);

    // همگام‌سازی ارتباط نقش‌ها
    syncPermissionRoles(newPermission, normalizedRoleIds, normalizedActorId, now,);

    return createResponse(
        newPermission,
        'مجوز جدید با موفقیت ایجاد شد.',
    );
};

// Update permission
export const updatePermission = async (permissionId, payload = {},) => {
    validatePayload(payload);

    const normalizedPermissionId = validateId(permissionId, 'PERMISSION',);

    const permission = validatePermissionExists(normalizedPermissionId,);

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
        if (typeof resource !== 'string' || !resource.trim()) {
            throw createPermissionError('منبع مجوز نمی‌تواند خالی باشد.', 'INVALID_RESOURCE',);
        }

        updates.resource = normalizeText(resource);
    }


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

        updates.action = normalizeText(action);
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

    // بررسی تکراری نبودن ترکیب منبع و عملیات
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

    // بررسی تغییر واقعی فیلدهای مجوز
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

    // در صورت نبود تغییر، Audit به‌روزرسانی نمی‌شود
    if (!hasFieldChanges && !hasRoleChanges) {
        return createResponse(
            permission,
            'تغییری در اطلاعات مجوز ایجاد نشد.',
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

    // اعمال تغییرات
    Object.assign(permission, updates);

    // به‌روزرسانی اطلاعات Audit مجوز
    updateAuditFields(permission, normalizedActorId, now,);

    return createResponse(
        permission,
        'اطلاعات مجوز با موفقیت ویرایش شد.',
    );
};

// Delete permission
export const deletePermission = async (permissionId, actorId,) => {
    const normalizedPermissionId = validateId(permissionId, 'PERMISSION',);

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
