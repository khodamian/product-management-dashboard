import { mockProducts } from '../mock/products';
import { mockProductImages } from '../mock/productImages';
import { mockCategories } from '../mock/categories';
import { mockUsers } from '../mock/users';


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
        throw createProductError(
            'تصویر محصول معتبر نیست.',
            'INVALID_PRODUCT_IMAGE_URL',
        );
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
    categoryId,
    minPrice,
    maxPrice,
    inStock,
    page = 1,
    pageSize = 10,
    sortBy = 'createdAt',
    sortOrder = 'desc',
} = {}) => {
    if (typeof search !== 'string') {
        throw createProductError('عبارت جست‌وجو باید متن معتبر باشد.', 'INVALID_SEARCH',);
    }

    let filteredProducts = [...mockProducts];

    // Search
    if (search.trim()) {
        const normalizedSearch = normalizeText(search);

        filteredProducts = filteredProducts.filter(
            (product) =>
                normalizeText(product.name).includes(normalizedSearch,) ||
                normalizeText(product.code).includes(normalizedSearch,) ||
                normalizeText(product.description || '',).includes(normalizedSearch),
        );
    }

    // Category Filter
    if (categoryId !== undefined) {
        const normalizedCategoryId = validateCategoryId(categoryId);

        filteredProducts = filteredProducts.filter(
            (product) => product.categoryId === normalizedCategoryId,
        );
    }

    // Minimum Price Filter
    if (minPrice !== undefined) {
        const normalizedMinPrice = Number(minPrice);

        if (!Number.isInteger(normalizedMinPrice) || normalizedMinPrice < 0) {
            throw createProductError('حداقل قیمت معتبر نیست.', 'INVALID_MIN_PRICE',);
        }

        filteredProducts = filteredProducts.filter(
            (product) => product.price >= normalizedMinPrice,
        );
    }

    // Maximum Price Filter
    if (maxPrice !== undefined) {
        const normalizedMaxPrice = Number(maxPrice);

        if (!Number.isInteger(normalizedMaxPrice) || normalizedMaxPrice < 0) {
            throw createProductError('حداکثر قیمت معتبر نیست.', 'INVALID_MAX_PRICE',);
        }

        filteredProducts = filteredProducts.filter(
            (product) => product.price <= normalizedMaxPrice,
        );
    }

    // Price Range Validation
    if (
        minPrice !== undefined &&
        maxPrice !== undefined &&
        Number(minPrice) > Number(maxPrice)
    ) {
        throw createProductError(
            'حداقل قیمت نمی‌تواند از حداکثر قیمت بیشتر باشد.',
            'INVALID_PRICE_RANGE',
        );
    }

    // Stock Filter
    if (inStock !== undefined) {
        if (typeof inStock !== 'boolean') {
            throw createProductError(
                'فیلتر موجودی باید مقدار بولی داشته باشد.',
                'INVALID_STOCK_FILTER',
            );
        }

        filteredProducts = filteredProducts.filter(
            (product) => inStock ? product.stockQuantity > 0 : product.stockQuantity === 0,
        );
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

    if (allowedSortFields.includes(sortBy)) {
        filteredProducts.sort((a, b) => {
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

    // Pagination
    const normalizedPage = Math.max(1, Math.floor(Number(page) || 1),);

    const normalizedPageSize = Math.max(1, Math.floor(Number(pageSize) || 10),);

    const total = filteredProducts.length;
    const totalPages = Math.ceil(total / normalizedPageSize,);

    const startIndex = (normalizedPage - 1) * normalizedPageSize;

    const paginatedProducts = filteredProducts.slice(
        startIndex,
        startIndex + normalizedPageSize,
    );

    return createResponse(
        paginatedProducts.map(getProductWithImages),
        'فهرست محصولات دریافت شد.',
        {
            total,
            page: normalizedPage,
            pageSize: normalizedPageSize,
            totalPages,
        },
    );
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

    return getProducts({ ...options, categoryId: normalizedCategoryId, });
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
