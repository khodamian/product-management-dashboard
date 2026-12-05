
import { mockProducts } from '../mock/products';
import { mockProductImages } from '../mock/productImages';
import { mockCategories } from '../mock/categories';
import { mockUsers } from '../mock/users';
import { compareValues } from '../utils/filtering/compareValues';

// ایجاد پاسخ استاندارد سرویس
const createResponse = (data, message = '', meta = null) => ({
    success: true,
    data,
    message,
    meta,
});

// ایجاد خطای استاندارد سرویس
const createProductError = (message, code, cause = null) => {
    const error = new Error(message, cause ? { cause } : undefined);
    error.code = code;

    return error;
};

// نرمال‌سازی متن
const normalizeText = (value) => value.trim().toLowerCase();

// اعتبارسنجی شناسه
const validateId = (id, entity = 'PRODUCT') => {
    const normalizedId = Number(id);

    if (
        id === undefined ||
        id === null ||
        id === '' ||
        !Number.isInteger(normalizedId) ||
        normalizedId <= 0
    ) {
        throw createProductError('شناسه واردشده معتبر نیست.', `INVALID_${entity}_ID`,);
    }

    return normalizedId;
};

// دریافت شناسه بعدی
const getNextId = (items) => {
    if (items.length === 0) {
        return 1;
    }

    return Math.max(...items.map((item) => item.id)) + 1;
};

// اعتبارسنجی ساختار اطلاعات ارسالی
const validatePayload = (payload, message, code) => {
    if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
        throw createProductError(message, code);
    }
};

// جست‌وجوی محصول بر اساس شناسه
const findProductById = (productId) =>
    mockProducts.find((product) => product.id === productId);

// جست‌وجوی تصویر بر اساس شناسه
const findProductImageById = (imageId) =>
    mockProductImages.find((image) => image.id === imageId);

// دریافت تصاویر یک محصول
const getProductImages = (productId) =>
    mockProductImages.filter((image) => image.productId === productId,);

// افزودن تصاویر به اطلاعات محصول
const getProductWithImages = (product) => ({
    ...product,
    images: getProductImages(product.id),
});

// اعتبارسنجی وجود محصول
const validateProductExists = (productId) => {
    const product = findProductById(productId);

    if (!product) {
        throw createProductError('محصول موردنظر پیدا نشد.', 'PRODUCT_NOT_FOUND',);
    }

    return product;
};

// اعتبارسنجی کاربر انجام‌دهنده عملیات
const validateActorId = (actorId) => {
    const normalizedActorId = validateId(actorId, 'USER');

    const userExists = mockUsers.some((user) => user.id === normalizedActorId,);

    if (!userExists) {
        throw createProductError('کاربر انجام‌دهنده عملیات وجود ندارد.', 'USER_NOT_FOUND',);
    }

    return normalizedActorId;
};

// به‌روزرسانی اطلاعات Audit محصول
const updateProductAudit = (product, actorId) => {
    product.updatedBy = actorId;
    product.updatedAt = new Date().toISOString();
};

// اعتبارسنجی دسته‌بندی
const validateCategoryId = (categoryId) => {
    const normalizedCategoryId = validateId(categoryId, 'CATEGORY',);

    const categoryExists = mockCategories.some(
        (category) => category.id === normalizedCategoryId,
    );

    if (!categoryExists) {
        throw createProductError('دسته‌بندی انتخاب‌شده وجود ندارد.', 'CATEGORY_NOT_FOUND',);
    }

    return normalizedCategoryId;
};

// اعتبارسنجی نام محصول
const validateProductName = (name, excludedProductId = null,) => {
    if (typeof name !== 'string' || !name.trim()) {
        throw createProductError('نام محصول الزامی است.', 'INVALID_PRODUCT_NAME',);
    }

    const normalizedName = normalizeText(name);

    const duplicateProduct = mockProducts.find(
        (product) =>
            product.id !== excludedProductId &&
            normalizeText(product.name) === normalizedName,
    );

    if (duplicateProduct) {
        throw createProductError('محصولی با این نام قبلاً ثبت شده است.', 'DUPLICATE_PRODUCT_NAME',);
    }

    return name.trim();
};

// اعتبارسنجی کد محصول
const validateProductCode = (code, excludedProductId = null,) => {
    if (typeof code !== 'string' || !code.trim()) {
        throw createProductError('کد محصول الزامی است.', 'INVALID_PRODUCT_CODE',);
    }

    const normalizedCode = normalizeText(code);

    const duplicateProduct = mockProducts.find(
        (product) =>
            product.id !== excludedProductId &&
            normalizeText(product.code) === normalizedCode,
    );

    if (duplicateProduct) {
        throw createProductError('محصولی با این کد قبلاً ثبت شده است.', 'DUPLICATE_PRODUCT_CODE',);
    }

    return code.trim();
};

// اعتبارسنجی توضیحات محصول
const validateProductDescription = (description) => {
    if (typeof description !== 'string') {
        throw createProductError('توضیحات محصول باید یک متن معتبر باشد.', 'INVALID_PRODUCT_DESCRIPTION',);
    }

    return description.trim();
};

// اعتبارسنجی قیمت محصول
const validateProductPrice = (price) => {
    const normalizedPrice = Number(price);

    if (!Number.isInteger(normalizedPrice) || normalizedPrice <= 0) {
        throw createProductError(
            'قیمت محصول باید عددی معتبر و بزرگ‌تر از صفر باشد.',
            'INVALID_PRODUCT_PRICE',
        );
    }

    return normalizedPrice;
};

// اعتبارسنجی موجودی محصول
const validateStockQuantity = (stockQuantity) => {
    const normalizedStockQuantity = Number(stockQuantity);

    if (!Number.isInteger(normalizedStockQuantity) || normalizedStockQuantity < 0) {
        throw createProductError(
            'موجودی محصول باید عدد صحیح و بزرگ‌تر یا مساوی صفر باشد.',
            'INVALID_STOCK_QUANTITY',
        );
    }

    return normalizedStockQuantity;
};

// اعتبارسنجی آدرس تصویر
const validateImageUrl = (imageUrl) => {
    if (typeof imageUrl !== 'string' || !imageUrl.trim()) {
        throw createProductError('تصویر محصول معتبر نیست.', 'INVALID_PRODUCT_IMAGE_URL',);
    }

    return imageUrl;
};

// تغییر وضعیت تصویر اصلی
const setPrimaryImage = (imageId, productId) => {
    mockProductImages.forEach((image) => {
        if (image.productId === productId) {
            image.isPrimary = image.id === imageId;
        }
    });
};

// انتخاب اولین تصویر به‌عنوان تصویر اصلی
const promoteFirstImage = (productId) => {
    const images = getProductImages(productId);

    if (images.length === 0) {
        return;
    }

    setPrimaryImage(images[0].id, productId);
};

// دریافت فهرست محصولات
export const getProducts = async ({
    search = '',
    filterBy = '',
    filterOperator = 'contains',
    filterValue = '',
    page = 1,
    pageSize = 10,
    sortBy = 'createdAt',
    sortOrder = 'desc',
} = {}) => {
    try {
        // اعتبارسنجی عبارت جست‌وجو
        if (typeof search !== 'string') {
            throw createProductError('عبارت جست‌وجو باید رشته باشد.', 'INVALID_SEARCH',);
        }

        // اعتبارسنجی فیلد فیلتر
        const allowedFilterFields = [
            'id',
            'name',
            'code',
            'description',
            'category',
            'price',
            'stockQuantity',
            'inStock',
            'createdAt',
            'updatedAt',
        ];

        if (typeof filterBy !== 'string' || (filterBy && !allowedFilterFields.includes(filterBy))) {
            throw createProductError(
                'فیلد انتخاب‌شده برای فیلتر معتبر نیست.',
                'INVALID_FILTER_FIELD',
            );
        }

        let products = [...mockProducts];

        // جست‌وجوی عمومی
        const normalizedSearch = normalizeText(search);

        if (normalizedSearch) {
            products = products.filter((product) =>
                [
                    product.name,
                    product.code,
                    product.description,
                ].some((value) =>
                    String(value ?? '')
                        .toLowerCase()
                        .includes(normalizedSearch),
                ),
            );
        }

        // فیلتر اختصاصی
        if (filterBy) {
            const allowedOperators = ['contains', 'equals', 'greaterThan', 'lessThan',];

            if (!allowedOperators.includes(filterOperator)) {
                throw createProductError('عملگر فیلتر معتبر نیست.', 'INVALID_FILTER_OPERATOR',);
            }

            if (filterValue === '' || filterValue === null || filterValue === undefined) {
                throw createProductError('مقدار فیلتر الزامی است.', 'INVALID_FILTER_VALUE',);
            }

            // فیلتر شناسه
            if (filterBy === 'id') {
                if (filterOperator !== 'equals') {
                    throw createProductError(
                        'برای شناسه فقط عملگر equals مجاز است.',
                        'INVALID_FILTER_OPERATOR',
                    );
                }

                const normalizedId = Number(filterValue);

                if (!Number.isInteger(normalizedId) || normalizedId <= 0) {
                    throw createProductError(
                        'شناسه فیلتر باید یک عدد صحیح مثبت باشد.',
                        'INVALID_FILTER_VALUE',
                    );
                }

                products = products.filter((product) =>
                    compareValues(product.id, normalizedId, filterOperator,),
                );
            }

            // فیلتر قیمت و موجودی
            else if (['price', 'stockQuantity'].includes(filterBy)) {
                if (!['equals', 'greaterThan', 'lessThan'].includes(filterOperator,)) {
                    throw createProductError(
                        'عملگر انتخاب‌شده برای فیلتر عددی معتبر نیست.',
                        'INVALID_FILTER_OPERATOR',
                    );
                }

                const normalizedValue = Number(filterValue);

                if (!Number.isFinite(normalizedValue) || normalizedValue < 0) {
                    throw createProductError(
                        'مقدار فیلتر باید یک عدد معتبر و غیرمنفی باشد.',
                        'INVALID_FILTER_VALUE',
                    );
                }

                products = products.filter((product) =>
                    compareValues(product[filterBy], normalizedValue, filterOperator,),
                );
            }

            // فیلتر وضعیت موجودی
            else if (filterBy === 'inStock') {
                if (filterOperator !== 'equals') {
                    throw createProductError(
                        'برای وضعیت موجودی فقط عملگر equals مجاز است.',
                        'INVALID_FILTER_OPERATOR',
                    );
                }

                const normalizedValue = String(filterValue).trim().toLowerCase();

                let inStockValue;

                if (['true', 'active', 'موجود'].includes(normalizedValue,)) {
                    inStockValue = true;
                } else if (['false', 'inactive', 'ناموجود'].includes(normalizedValue,)) {
                    inStockValue = false;
                } else {
                    throw createProductError('مقدار وضعیت موجودی معتبر نیست.', 'INVALID_FILTER_VALUE',);
                }

                products = products.filter((product) =>
                    compareValues(product.stockQuantity > 0, inStockValue, filterOperator,),
                );
            }

            // فیلتر دسته‌بندی
            else if (filterBy === 'category') {
                if (!['contains', 'equals'].includes(filterOperator)) {
                    throw createProductError(
                        'عملگر انتخاب‌شده برای دسته‌بندی معتبر نیست.',
                        'INVALID_FILTER_OPERATOR',
                    );
                }

                const matchingCategoryIds = mockCategories
                    .filter((category) => compareValues(category.name, filterValue, filterOperator,),)
                    .map((category) => category.id);

                products = products.filter((product) => matchingCategoryIds.includes(product.categoryId),);
            }

            // فیلتر تاریخ
            else if (['createdAt', 'updatedAt'].includes(filterBy)) {
                if (!['equals', 'greaterThan', 'lessThan'].includes(filterOperator,)) {
                    throw createProductError(
                        'عملگر انتخاب‌شده برای تاریخ معتبر نیست.',
                        'INVALID_FILTER_OPERATOR',
                    );
                }

                const normalizedTimestamp = Date.parse(filterValue);

                if (Number.isNaN(normalizedTimestamp)) {
                    throw createProductError('مقدار تاریخ فیلتر معتبر نیست.', 'INVALID_FILTER_VALUE',);
                }

                products = products.filter((product) => {
                    const actualTimestamp = Date.parse(product[filterBy],);

                    return (
                        !Number.isNaN(actualTimestamp) &&
                        compareValues(actualTimestamp, normalizedTimestamp, filterOperator,)
                    );
                });
            }

            // فیلتر متنی
            else {
                if (!['contains', 'equals'].includes(filterOperator)) {
                    throw createProductError(
                        'عملگر انتخاب‌شده برای فیلتر متنی معتبر نیست.',
                        'INVALID_FILTER_OPERATOR',
                    );
                }

                products = products.filter((product) =>
                    compareValues(product[filterBy], filterValue, filterOperator,),
                );
            }
        }

        // مرتب‌سازی
        const allowedSortFields = [
            'id',
            'name',
            'code',
            'price',
            'stockQuantity',
            'createdAt',
            'updatedAt',
        ];

        if (!allowedSortFields.includes(sortBy)) {
            throw createProductError('فیلد مرتب‌سازی معتبر نیست.', 'INVALID_SORT_FIELD',);
        }

        if (!['asc', 'desc'].includes(sortOrder)) {
            throw createProductError('ترتیب مرتب‌سازی معتبر نیست.', 'INVALID_SORT_ORDER',);
        }

        products.sort((a, b) => {
            const valueA = a[sortBy];
            const valueB = b[sortBy];

            const isEmptyA = valueA === null || valueA === undefined;

            const isEmptyB = valueB === null || valueB === undefined;

            if (isEmptyA && isEmptyB) return 0;
            if (isEmptyA) return 1;
            if (isEmptyB) return -1;

            const comparison = valueA < valueB ? -1 : valueA > valueB ? 1 : 0;

            return sortOrder === 'asc' ? comparison : -comparison;
        });

        // صفحه‌بندی
        const normalizedPage = Math.max(1, Math.floor(Number(page) || 1),);

        const normalizedPageSize = Math.max(1, Math.floor(Number(pageSize) || 10),);

        const total = products.length;
        const totalPages = Math.ceil(total / normalizedPageSize);

        const startIndex = (normalizedPage - 1) * normalizedPageSize;

        products = products.slice(startIndex, startIndex + normalizedPageSize,);

        return createResponse(
            products,
            'فهرست محصولات با موفقیت دریافت شد.',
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

        throw createProductError('دریافت فهرست محصولات با خطا مواجه شد.', 'GET_PRODUCTS_FAILED', error,);
    }
};

// دریافت محصول بر اساس شناسه
export const getProductById = async (productId) => {
    const normalizedProductId = validateId(productId);

    const product = validateProductExists(normalizedProductId);

    return createResponse(
        getProductWithImages(product),
        'اطلاعات محصول دریافت شد.',
    );
};

// دریافت محصولات بر اساس شناسه دسته‌بندی
export const getProductsByCategoryId = async (categoryId, options = {},) => {
    const normalizedCategoryId = validateCategoryId(categoryId);

    const category = mockCategories.find((item) => item.id === normalizedCategoryId,);

    return getProducts({
        ...options,
        filterBy: 'category',
        filterOperator: 'equals',
        filterValue: category.name,
    });
};

// ایجاد محصول
export const createProduct = async (payload = {}, actorId,) => {
    validatePayload(payload, 'اطلاعات محصول معتبر نیست.', 'INVALID_PRODUCT_PAYLOAD',);

    // اعتبارسنجی اطلاعات ورودی
    const name = validateProductName(payload.name);
    const code = validateProductCode(payload.code);

    const description =
        payload.description === undefined
            ? ''
            : validateProductDescription(payload.description);

    const categoryId = validateCategoryId(payload.categoryId);
    const price = validateProductPrice(payload.price);

    const stockQuantity = validateStockQuantity(payload.stockQuantity,);

    const createdBy = validateActorId(actorId);

    const timestamp = new Date().toISOString();

    const newProduct = {
        id: getNextId(mockProducts),
        name,
        code,
        description,
        categoryId,
        price,
        stockQuantity,
        createdAt: timestamp,
        updatedAt: timestamp,
        createdBy,
        updatedBy: createdBy,
    };

    mockProducts.push(newProduct);

    return createResponse(
        getProductWithImages(newProduct),
        'محصول با موفقیت ایجاد شد.',
    );
};

// ویرایش محصول
export const updateProduct = async (productId, payload = {}, actorId,) => {
    const normalizedProductId = validateId(productId);

    const product = validateProductExists(normalizedProductId);

    validatePayload(payload, 'اطلاعات ویرایش محصول معتبر نیست.', 'INVALID_PRODUCT_PAYLOAD',);

    // اعتبارسنجی فیلدهای ارسالی
    const validatedData = {};

    if (payload.name !== undefined) {
        validatedData.name = validateProductName(payload.name, normalizedProductId,);
    }

    if (payload.code !== undefined) {
        validatedData.code = validateProductCode(payload.code, normalizedProductId,);
    }

    if (payload.description !== undefined) {
        validatedData.description = validateProductDescription(payload.description,);
    }

    if (payload.categoryId !== undefined) {
        validatedData.categoryId = validateCategoryId(payload.categoryId,);
    }

    if (payload.price !== undefined) {
        validatedData.price = validateProductPrice(payload.price);
    }

    if (payload.stockQuantity !== undefined) {
        validatedData.stockQuantity = validateStockQuantity(payload.stockQuantity,);
    }

    // بررسی وجود تغییر واقعی
    const hasChanges = Object.keys(validatedData).some(
        (key) => validatedData[key] !== product[key],
    );

    if (!hasChanges) {
        return createResponse(
            getProductWithImages(product),
            'تغییری در اطلاعات محصول ایجاد نشد.',
        );
    }

    const updatedBy = validateActorId(actorId);

    Object.assign(product, validatedData);

    updateProductAudit(product, updatedBy);

    return createResponse(
        getProductWithImages(product),
        'اطلاعات محصول با موفقیت ویرایش شد.',
    );
};

// حذف محصول
export const deleteProduct = async (productId) => {
    const normalizedProductId = validateId(productId);

    validateProductExists(normalizedProductId);

    const productIndex = mockProducts.findIndex((item) => item.id === normalizedProductId,);

    const [deletedProduct] = mockProducts.splice(productIndex, 1,);

    // حذف تمام تصاویر مرتبط با محصول
    for (let i = mockProductImages.length - 1; i >= 0; i--) {
        if (mockProductImages[i].productId === normalizedProductId) {
            mockProductImages.splice(i, 1);
        }
    }

    return createResponse(
        deletedProduct,
        'محصول و تصاویر مرتبط با آن با موفقیت حذف شدند.',
    );
};

// افزودن تصویر محصول
export const addProductImage = async (productId, payload = {}, actorId,) => {
    const normalizedProductId = validateId(productId);

    const product = validateProductExists(normalizedProductId);

    validatePayload(payload, 'اطلاعات تصویر معتبر نیست.', 'INVALID_PRODUCT_IMAGE_PAYLOAD',);

    const productImages = getProductImages(normalizedProductId);

    if (productImages.length >= 5) {
        throw createProductError(
            'هر محصول حداکثر می‌تواند ۵ تصویر داشته باشد.',
            'PRODUCT_IMAGE_LIMIT_EXCEEDED',
        );
    }

    const imageUrl = validateImageUrl(payload.imageUrl);

    // جلوگیری از ثبت تصویر تکراری برای یک محصول
    const duplicateImage = productImages.some((image) => image.imageUrl === imageUrl,);

    if (duplicateImage) {
        throw createProductError(
            'این تصویر قبلاً برای محصول ثبت شده است.',
            'DUPLICATE_PRODUCT_IMAGE',
        );
    }

    const updatedBy = validateActorId(actorId);

    // اولین تصویر به‌صورت خودکار تصویر اصلی می‌شود
    const isPrimary = productImages.length === 0;

    const newImage = {
        id: getNextId(mockProductImages),
        productId: normalizedProductId,
        imageUrl,
        isPrimary,
    };

    mockProductImages.push(newImage);

    updateProductAudit(product, updatedBy);

    return createResponse(
        newImage,
        'تصویر محصول با موفقیت اضافه شد.',
    );
};

// حذف تصویر محصول
export const deleteProductImage = async (imageId, actorId,) => {
    const normalizedImageId = validateId(imageId, 'PRODUCT_IMAGE',);

    const image = findProductImageById(normalizedImageId);

    if (!image) {
        throw createProductError('تصویر موردنظر پیدا نشد.', 'PRODUCT_IMAGE_NOT_FOUND',);
    }

    const product = validateProductExists(image.productId);

    const updatedBy = validateActorId(actorId);

    const imageIndex = mockProductImages.findIndex(
        (item) => item.id === normalizedImageId,
    );

    const wasPrimary = image.isPrimary;
    const productId = image.productId;

    const [deletedImage] = mockProductImages.splice(imageIndex, 1,);

    // در صورت حذف تصویر اصلی، اولین تصویر باقی‌مانده اصلی می‌شود
    if (wasPrimary) {
        promoteFirstImage(productId);
    }

    updateProductAudit(product, updatedBy);

    return createResponse(
        deletedImage,
        'تصویر محصول با موفقیت حذف شد.',
    );
};

// تعیین تصویر اصلی محصول
export const setPrimaryProductImage = async (imageId, actorId,) => {
    const normalizedImageId = validateId(imageId, 'PRODUCT_IMAGE',);

    const image = findProductImageById(normalizedImageId);

    if (!image) {
        throw createProductError(
            'تصویر موردنظر پیدا نشد.',
            'PRODUCT_IMAGE_NOT_FOUND',
        );
    }

    const product = validateProductExists(image.productId);

    // اگر تصویر از قبل اصلی باشد، تغییری ایجاد نمی‌شود
    if (image.isPrimary) {
        return createResponse(
            image,
            'این تصویر در حال حاضر تصویر اصلی محصول است.',
        );
    }

    const updatedBy = validateActorId(actorId);

    setPrimaryImage(image.id, image.productId);

    updateProductAudit(product, updatedBy);

    return createResponse(
        image,
        'تصویر اصلی محصول با موفقیت تغییر کرد.',
    );
};
