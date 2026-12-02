import { mockProducts } from '../mock/products';
import { mockProductImages } from '../mock/productImages';
import { mockCategories } from '../mock/categories';
import { mockUsers } from '../mock/users';
import { compareValues } from '../utils/filtering/compareValues';


// Response & Error Helpers
const createResponse = (data, message = '', meta = null) => ({
    success: true,
    data,
    message,
    meta,
});

const createProductError = (message, code, cause = null) => {
    const error = new Error(message);
    error.code = code;

    if (cause) {
        error.cause = cause;
    }

    return error;
};


// General Helpers
const normalizeText = (value) => value.trim().toLowerCase();

const validateId = (id, entity = 'PRODUCT') => {
    const normalizedId = Number(id);

    if (!Number.isInteger(normalizedId) || normalizedId <= 0) {
        throw createProductError('شناسه واردشده معتبر نیست.', `INVALID_${entity}_ID`,);
    }

    return normalizedId;
};

const getNextId = (items) => {
    if (items.length === 0) {
        return 1;
    }

    return Math.max(...items.map((item) => item.id)) + 1;
};

const findProductById = (productId) =>
    mockProducts.find((product) => product.id === productId);

const findProductImageById = (imageId) =>
    mockProductImages.find((image) => image.id === imageId);

const getProductImages = (productId) =>
    mockProductImages.filter(
        (image) => image.productId === productId,
    );

const getProductWithImages = (product) => ({
    ...product,
    images: getProductImages(product.id),
});


// Actor Validation
const validateActorId = (actorId) => {
    const normalizedActorId = validateId(actorId, 'USER');

    const userExists = mockUsers.some((user) => user.id === normalizedActorId,);

    if (!userExists) {
        throw createProductError(
            'کاربر انجام‌دهنده عملیات وجود ندارد.',
            'USER_NOT_FOUND',
        );
    }

    return normalizedActorId;
};


// Product Audit Helper
const updateProductAudit = (product, actorId) => {
    product.updatedBy = actorId;
    product.updatedAt = new Date().toISOString();
};


// Category Validation
const validateCategoryId = (categoryId) => {
    const normalizedCategoryId = validateId(categoryId, 'CATEGORY',);

    const categoryExists = mockCategories.some(
        (category) => category.id === normalizedCategoryId,
    );

    if (!categoryExists) {
        throw createProductError(
            'دسته‌بندی انتخاب‌شده وجود ندارد.',
            'CATEGORY_NOT_FOUND',
        );
    }

    return normalizedCategoryId;
};


// Product Validation Helpers
const validateProductName = (name, excludedProductId = null,) => {
    if (typeof name !== 'string' || !name.trim()) {
        throw createProductError('نام محصول الزامی است.', 'INVALID_PRODUCT_NAME',);
    }

    const normalizedName = normalizeText(name);

    const duplicateProduct = mockProducts.find(
        (product) =>
            normalizeText(product.name) === normalizedName &&
            product.id !== excludedProductId,
    );

    if (duplicateProduct) {
        throw createProductError(
            'محصولی با این نام قبلاً ثبت شده است.',
            'DUPLICATE_PRODUCT_NAME',
        );
    }

    return name.trim();
};

const validateProductCode = (code, excludedProductId = null,) => {
    if (typeof code !== 'string' || !code.trim()) {
        throw createProductError('کد محصول الزامی است.', 'INVALID_PRODUCT_CODE',);
    }

    const normalizedCode = normalizeText(code);

    const duplicateProduct = mockProducts.find(
        (product) =>
            normalizeText(product.code) === normalizedCode &&
            product.id !== excludedProductId,
    );

    if (duplicateProduct) {
        throw createProductError(
            'محصولی با این کد قبلاً ثبت شده است.',
            'DUPLICATE_PRODUCT_CODE',
        );
    }

    return code.trim();
};

const validateProductDescription = (description) => {
    if (typeof description !== 'string') {
        throw createProductError(
            'توضیحات محصول باید یک متن معتبر باشد.',
            'INVALID_PRODUCT_DESCRIPTION',
        );
    }

    return description.trim();
};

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


// Product Image Validation Helpers
const validateImageUrl = (imageUrl) => {
    if (typeof imageUrl !== 'string' || !imageUrl.trim()) {
        throw createProductError('تصویر محصول معتبر نیست.', 'INVALID_PRODUCT_IMAGE_URL',);
    }

    return imageUrl;
};


// Product Image Helpers

// تنها محل تغییر وضعیت تصویر اصلی
const setPrimaryImage = (imageId, productId) => {
    mockProductImages.forEach((image) => {
        if (image.productId === productId) {
            image.isPrimary = image.id === imageId;
        }
    });
};

// تنظیم اولین تصویر به‌عنوان تصویر اصلی
const promoteFirstImage = (productId) => {
    const images = getProductImages(productId);

    if (images.length === 0) {
        return;
    }

    setPrimaryImage(images[0].id, productId);
};


// Get Products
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
        // Validate search
        if (typeof search !== 'string') {
            throw createProductError('عبارت جست‌وجو باید رشته باشد.', 'INVALID_SEARCH',);
        }

        // Validate filter field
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

        if (filterBy && !allowedFilterFields.includes(filterBy)) {
            throw createProductError(
                'فیلد انتخاب‌شده برای فیلتر معتبر نیست.',
                'INVALID_FILTER_FIELD',
            );
        }

        let filteredProducts = [...mockProducts];

        // General search
        const normalizedSearch = search.trim().toLowerCase();

        if (normalizedSearch) {
            filteredProducts = filteredProducts.filter((product) =>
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

        // Specific field filter
        if (filterBy) {
            if (!['contains', 'equals', 'greaterThan', 'lessThan'].includes(filterOperator,)) {
                throw createProductError('عملگر فیلتر معتبر نیست.', 'INVALID_FILTER_OPERATOR',);
            }

            if (filterValue === '' || filterValue === null || filterValue === undefined) {
                throw createProductError('مقدار فیلتر الزامی است.', 'INVALID_FILTER_VALUE',);
            }

            // ID filter
            if (filterBy === 'id') {
                if (filterOperator !== 'equals') {
                    throw createProductError('برای شناسه فقط عملگر equals مجاز است.', 'INVALID_FILTER_OPERATOR',);
                }

                const normalizedId = Number(filterValue);

                if (!Number.isInteger(normalizedId) || normalizedId <= 0) {
                    throw createProductError('شناسه فیلتر باید یک عدد صحیح مثبت باشد.', 'INVALID_FILTER_VALUE',);
                }

                filteredProducts = filteredProducts.filter((product) =>
                    compareValues(product.id, normalizedId, filterOperator,),
                );
            }

            // Price and stock quantity filters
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

                filteredProducts = filteredProducts.filter((product) =>
                    compareValues(product[filterBy], normalizedValue, filterOperator,),
                );
            }

            // In-stock filter
            else if (filterBy === 'inStock') {
                if (filterOperator !== 'equals') {
                    throw createProductError(
                        'برای وضعیت موجودی فقط عملگر equals مجاز است.',
                        'INVALID_FILTER_OPERATOR',
                    );
                }

                const normalizedValue = String(filterValue).trim().toLowerCase();

                let inStockValue;

                if (['true', 'active', 'موجود'].includes(normalizedValue)) {
                    inStockValue = true;
                } else if (['false', 'inactive', 'ناموجود'].includes(normalizedValue,)) {
                    inStockValue = false;
                } else {
                    throw createProductError('مقدار وضعیت موجودی معتبر نیست.', 'INVALID_FILTER_VALUE',);
                }

                filteredProducts = filteredProducts.filter((product) =>
                    compareValues(product.stockQuantity > 0, inStockValue, filterOperator,),
                );
            }

            // Category filter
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

                filteredProducts = filteredProducts.filter((product) =>
                    matchingCategoryIds.includes(product.categoryId),
                );
            }

            // Date filters
            else if (['createdAt', 'updatedAt'].includes(filterBy)) {
                if (!['equals', 'greaterThan', 'lessThan'].includes(filterOperator,)) {
                    throw createProductError('عملگر انتخاب‌شده برای تاریخ معتبر نیست.', 'INVALID_FILTER_OPERATOR',);
                }

                const normalizedTimestamp = Date.parse(filterValue);

                if (Number.isNaN(normalizedTimestamp)) {
                    throw createProductError('مقدار تاریخ فیلتر معتبر نیست.', 'INVALID_FILTER_VALUE',);
                }

                filteredProducts = filteredProducts.filter((product) => {
                    const actualTimestamp = Date.parse(product[filterBy]);

                    return (
                        !Number.isNaN(actualTimestamp) &&
                        compareValues(actualTimestamp, normalizedTimestamp, filterOperator,)
                    );
                });
            }

            // Text filters
            else {
                if (!['contains', 'equals'].includes(filterOperator)) {
                    throw createProductError(
                        'عملگر انتخاب‌شده برای فیلتر متنی معتبر نیست.',
                        'INVALID_FILTER_OPERATOR',
                    );
                }

                filteredProducts = filteredProducts.filter((product) =>
                    compareValues(product[filterBy], filterValue, filterOperator,),
                );
            }
        }

        // Sorting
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

        filteredProducts.sort((a, b) => {
            const valueA = a[sortBy];
            const valueB = b[sortBy];

            const comparison = valueA < valueB ? -1 : valueA > valueB ? 1 : 0;

            return sortOrder === 'asc' ? comparison : -comparison;
        });

        // Pagination
        const total = filteredProducts.length;
        const totalPages = Math.ceil(total / pageSize);
        const startIndex = (page - 1) * pageSize;

        const paginatedProducts = filteredProducts.slice(startIndex, startIndex + pageSize,);

        return createResponse(
            paginatedProducts,
            'فهرست محصولات با موفقیت دریافت شد.',
            {
                total,
                page,
                pageSize,
                totalPages,
            },
        );
    } catch (error) {
        if (error.code) {
            throw error;
        }

        throw createProductError(
            'دریافت فهرست محصولات با خطا مواجه شد.',
            'GET_PRODUCTS_FAILED',
            error,
        );
    }
};


// Get Product By ID
export const getProductById = async (productId) => {
    const normalizedProductId = validateId(productId);

    const product = findProductById(normalizedProductId);

    if (!product) {
        throw createProductError('محصول موردنظر پیدا نشد.', 'PRODUCT_NOT_FOUND',);
    }

    return createResponse(
        getProductWithImages(product),
        'اطلاعات محصول دریافت شد.',
    );
};


// Get Products By Category ID
export const getProductsByCategoryId = async (categoryId, options = {},) => {
    const normalizedCategoryId = validateCategoryId(categoryId);

    const category = mockCategories.find(
        (item) => item.id === normalizedCategoryId,
    );

    return getProducts({
        ...options,
        filterBy: 'category',
        filterOperator: 'equals',
        filterValue: category.name,
    });
};


// Create Product
export const createProduct = async (payload = {}, actorId,) => {
    if (
        !payload ||
        typeof payload !== 'object' ||
        Array.isArray(payload)
    ) {
        throw createProductError('اطلاعات محصول معتبر نیست.', 'INVALID_PRODUCT_PAYLOAD',);
    }

    // Validate all inputs before mutation
    const name = validateProductName(payload.name);
    const code = validateProductCode(payload.code);

    const description =
        payload.description === undefined
            ? '' : validateProductDescription(payload.description,);

    const categoryId = validateCategoryId(payload.categoryId,);

    const price = validateProductPrice(payload.price);

    const stockQuantity = validateStockQuantity(payload.stockQuantity,);

    const createdBy = validateActorId(actorId);

    const now = new Date().toISOString();

    const newProduct = {
        id: getNextId(mockProducts),
        name,
        code,
        description,
        categoryId,
        price,
        stockQuantity,
        createdAt: now,
        updatedAt: now,
        createdBy,
        updatedBy: createdBy,
    };

    mockProducts.push(newProduct);

    return createResponse(
        getProductWithImages(newProduct),
        'محصول با موفقیت ایجاد شد.',
    );
};


// Update Product
export const updateProduct = async (productId, payload = {}, actorId,) => {
    const normalizedProductId = validateId(productId);

    const product = findProductById(normalizedProductId);

    if (!product) {
        throw createProductError('محصول موردنظر پیدا نشد.', 'PRODUCT_NOT_FOUND',);
    }

    if (
        !payload ||
        typeof payload !== 'object' ||
        Array.isArray(payload)
    ) {
        throw createProductError('اطلاعات ویرایش محصول معتبر نیست.', 'INVALID_PRODUCT_PAYLOAD',);
    }

    // Validate all submitted fields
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
        validatedData.price = validateProductPrice(payload.price,);
    }

    if (payload.stockQuantity !== undefined) {
        validatedData.stockQuantity = validateStockQuantity(payload.stockQuantity,);
    }

    // Determine whether product fields have changed
    const hasChanges = Object.keys(validatedData).some(
        (key) => validatedData[key] !== product[key],
    );

    // No actual changes
    if (!hasChanges) {
        return createResponse(
            getProductWithImages(product),
            'تغییری در اطلاعات محصول ایجاد نشد.',
        );
    }

    // Validate actor only when actual changes exist
    const updatedBy = validateActorId(actorId);

    // Apply validated changes
    Object.assign(product, validatedData);

    // Update product audit fields
    updateProductAudit(product, updatedBy);

    return createResponse(
        getProductWithImages(product),
        'اطلاعات محصول با موفقیت ویرایش شد.',
    );
};


// Delete Product
export const deleteProduct = async (productId) => {
    const normalizedProductId = validateId(productId);

    const productIndex = mockProducts.findIndex(
        (product) => product.id === normalizedProductId,
    );

    if (productIndex === -1) {
        throw createProductError('محصول موردنظر پیدا نشد.', 'PRODUCT_NOT_FOUND',);
    }

    const [deletedProduct] = mockProducts.splice(productIndex, 1,);

    // Delete all related images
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


// Product Image Services
// ==================================================



// Add Product Image
export const addProductImage = async (productId, payload = {}, actorId,) => {
    const normalizedProductId = validateId(productId);

    const product = findProductById(normalizedProductId);

    if (!product) {
        throw createProductError('محصول موردنظر پیدا نشد.', 'PRODUCT_NOT_FOUND',);
    }

    if (
        !payload ||
        typeof payload !== 'object' ||
        Array.isArray(payload)
    ) {
        throw createProductError('اطلاعات تصویر معتبر نیست.', 'INVALID_PRODUCT_IMAGE_PAYLOAD',);
    }

    const productImages = getProductImages(normalizedProductId);

    if (productImages.length >= 5) {
        throw createProductError(
            'هر محصول حداکثر می‌تواند ۵ تصویر داشته باشد.',
            'PRODUCT_IMAGE_LIMIT_EXCEEDED',
        );
    }

    const imageUrl = validateImageUrl(payload.imageUrl);

    // Prevent duplicate images for the same product
    if (productImages.some((image) => image.imageUrl === imageUrl)) {
        throw createProductError(
            'این تصویر قبلاً برای محصول ثبت شده است.',
            'DUPLICATE_PRODUCT_IMAGE',
        );
    }

    // The first image is automatically primary
    const isPrimary = productImages.length === 0;

    const updatedBy = validateActorId(actorId);

    const newImage = {
        id: getNextId(mockProductImages),
        productId: normalizedProductId,
        imageUrl,
        isPrimary,
    };

    // Add the new image
    mockProductImages.push(newImage);


    // Update product audit fields
    updateProductAudit(product, updatedBy);

    return createResponse(
        newImage,
        'تصویر محصول با موفقیت اضافه شد.',
    );
};


// Delete Product Image
export const deleteProductImage = async (imageId, actorId,) => {
    const normalizedImageId = validateId(imageId, 'PRODUCT_IMAGE',);

    const imageIndex = mockProductImages.findIndex(
        (image) => image.id === normalizedImageId,
    );

    if (imageIndex === -1) {
        throw createProductError('تصویر موردنظر پیدا نشد.', 'PRODUCT_IMAGE_NOT_FOUND',);
    }

    const deletedImage = mockProductImages[imageIndex];

    const product = findProductById(deletedImage.productId);

    if (!product) {
        throw createProductError(
            'محصول مرتبط با این تصویر وجود ندارد.',
            'PRODUCT_NOT_FOUND',
        );
    }

    const updatedBy = validateActorId(actorId);

    const productId = deletedImage.productId;
    const wasPrimary = deletedImage.isPrimary;

    mockProductImages.splice(imageIndex, 1);

    // If the primary image is deleted,
    // promote the first remaining image.
    if (wasPrimary) {
        promoteFirstImage(productId);
    }

    // Deleting an image is considered a product update
    updateProductAudit(product, updatedBy);

    return createResponse(
        deletedImage,
        'تصویر محصول با موفقیت حذف شد.',
    );
};


// Set Primary Product Image
export const setPrimaryProductImage = async (imageId, actorId,) => {
    const normalizedImageId = validateId(imageId, 'PRODUCT_IMAGE',);

    const image = findProductImageById(normalizedImageId,);

    if (!image) {
        throw createProductError('تصویر موردنظر پیدا نشد.', 'PRODUCT_IMAGE_NOT_FOUND',);
    }

    const product = findProductById(image.productId);

    if (!product) {
        throw createProductError('محصول مرتبط با این تصویر وجود ندارد.', 'PRODUCT_NOT_FOUND',);
    }


    // If the image is already primary, no change is needed.
    if (image.isPrimary) {
        return createResponse(
            image,
            'این تصویر در حال حاضر تصویر اصلی محصول است.',
        );
    }
    const updatedBy = validateActorId(actorId);

    // Only isPrimary changes.
    // sortOrder remains unchanged.
    setPrimaryImage(image.id, image.productId,);

    // Changing the primary image is considered a product update
    updateProductAudit(product, updatedBy);

    return createResponse(
        image,
        'تصویر اصلی محصول با موفقیت تغییر کرد.',
    );
};
