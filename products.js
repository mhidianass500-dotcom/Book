// إدارة المنتجات للواجهة العامة
class ProductManager {
    constructor() {
        this.products = [];
        this.filters = {
            category: 'all',
            minPrice: 0,
            maxPrice: 1000,
            rating: 0,
            searchQuery: ''
        };
    }

    async initialize() {
        await this.loadProducts();
        this.setupFilters();
    }

    async loadProducts() {
        this.products = await bookStoreDB.getAllBooks();
        this.displayProducts(this.products);
    }

    displayProducts(products) {
        const container = document.getElementById('productsContainer');
        if (!container) return;
        
        container.innerHTML = '';
        
        if (products.length === 0) {
            container.innerHTML = `
                <div class="no-products">
                    <i class="fas fa-book-open"></i>
                    <h3>لا توجد كتب متاحة</h3>
                    <p>لم يتم العثور على كتب تطابق معايير البحث</p>
                </div>
            `;
            return;
        }
        
        products.forEach(product => {
            const productCard = this.createProductCard(product);
            container.appendChild(productCard);
        });
    }

    createProductCard(product) {
        const card = document.createElement('div');
        card.className = 'product-card';
        card.innerHTML = `
            <div class="product-image">
                <span class="product-badge ${product.featured ? 'featured' : ''}">
                    ${product.featured ? 'مميز' : ''}
                </span>
                <i class="fas fa-book"></i>
            </div>
            <div class="product-info">
                <h3 class="product-title">${product.title}</h3>
                <p class="product-category">${this.getCategoryName(product.category)}</p>
                <div class="product-rating">
                    ${this.generateStars(product.rating)}
                    <span>(${product.rating})</span>
                </div>
                <p class="product-description">${product.description.substring(0, 80)}...</p>
                <div class="product-price">
                    ${product.originalPrice ? 
                        `<span class="original-price">${product.originalPrice} ر.س</span>` : ''}
                    <span class="current-price">${product.price} ر.س</span>
                </div>
                <div class="product-actions">
                    <button class="btn-view" data-id="${product.id}">عرض التفاصيل</button>
                    <button class="btn-add-cart" data-id="${product.id}">أضف للسلة</button>
                </div>
            </div>
        `;
        
        // إضافة الأحداث
        card.querySelector('.btn-view').addEventListener('click', (e) => {
            this.viewProductDetails(e.target.dataset.id);
        });
        
        card.querySelector('.btn-add-cart').addEventListener('click', (e) => {
            this.addToCart(e.target.dataset.id);
        });
        
        return card;
    }

    getCategoryName(category) {
        const categories = {
            'programming': 'برمجة وتقنية',
            'literature': 'أدب وروايات',
            'science': 'علوم',
            'history': 'تاريخ',
            'children': 'كتب أطفال'
        };
        return categories[category] || category;
    }

    generateStars(rating) {
        let stars = '';
        for (let i = 1; i <= 5; i++) {
            if (i <= Math.floor(rating)) {
                stars += '<i class="fas fa-star"></i>';
            } else if (i === Math.ceil(rating) && rating % 1 !== 0) {
                stars += '<i class="fas fa-star-half-alt"></i>';
            } else {
                stars += '<i class="far fa-star"></i>';
            }
        }
        return stars;
    }

    setupFilters() {
        // فئة المنتج
        document.querySelectorAll('.category-filter').forEach(filter => {
            filter.addEventListener('click', (e) => {
                this.filters.category = e.target.dataset.category;
                this.applyFilters();
            });
        });
        
        // نطاق السعر
        const priceRange = document.getElementById('priceRange');
        const priceValue = document.getElementById('priceValue');
        
        if (priceRange && priceValue) {
            priceRange.addEventListener('input', (e) => {
                this.filters.maxPrice = parseInt(e.target.value);
                priceValue.textContent = `حتى ${e.target.value} ر.س`;
                this.applyFilters();
            });
        }
        
        // التقييم
        document.querySelectorAll('.rating-filter').forEach(filter => {
            filter.addEventListener('click', (e) => {
                this.filters.rating = parseInt(e.target.dataset.rating);
                this.applyFilters();
            });
        });
        
        // البحث
        const searchInput = document.getElementById('productSearch');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.filters.searchQuery = e.target.value.toLowerCase();
                this.applyFilters();
            });
        }
        
        // زر إعادة التعيين
        const resetBtn = document.getElementById('resetFilters');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                this.resetFilters();
            });
        }
    }

    applyFilters() {
        let filteredProducts = [...this.products];
        
        // تصفية حسب الفئة
        if (this.filters.category !== 'all') {
            filteredProducts = filteredProducts.filter(
                product => product.category === this.filters.category
            );
        }
        
        // تصفية حسب السعر
        filteredProducts = filteredProducts.filter(
            product => product.price <= this.filters.maxPrice
        );
        
        // تصفية حسب التقييم
        if (this.filters.rating > 0) {
            filteredProducts = filteredProducts.filter(
                product => product.rating >= this.filters.rating
            );
        }
        
        // تصفية حسب البحث
        if (this.filters.searchQuery) {
            filteredProducts = filteredProducts.filter(product =>
                product.title.toLowerCase().includes(this.filters.searchQuery) ||
                product.author.toLowerCase().includes(this.filters.searchQuery) ||
                product.description.toLowerCase().includes(this.filters.searchQuery)
            );
        }
        
        this.displayProducts(filteredProducts);
    }

    resetFilters() {
        this.filters = {
            category: 'all',
            minPrice: 0,
            maxPrice: 1000,
            rating: 0,
            searchQuery: ''
        };
        
        // إعادة تعيين واجهة المستخدم
        document.querySelectorAll('.category-filter').forEach(filter => {
            filter.classList.remove('active');
            if (filter.dataset.category === 'all') {
                filter.classList.add('active');
            }
        });
        
        const priceRange = document.getElementById('priceRange');
        const priceValue = document.getElementById('priceValue');
        if (priceRange && priceValue) {
            priceRange.value = 1000;
            priceValue.textContent = 'حتى 1000 ر.س';
        }
        
        document.querySelectorAll('.rating-filter').forEach(filter => {
            filter.classList.remove('active');
            if (filter.dataset.rating === '0') {
                filter.classList.add('active');
            }
        });
        
        const searchInput = document.getElementById('productSearch');
        if (searchInput) searchInput.value = '';
        
        this.applyFilters();
    }

    async viewProductDetails(productId) {
        // البحث عن المنتج
        const product = this.products.find(p => p.id === parseInt(productId));
        if (!product) return;
        
        // إنشاء نافذة تفاصيل المنتج
        const modalHTML = `
            <div class="modal product-details-modal">
                <div class="modal-content">
                    <span class="close-modal">&times;</span>
                    <div class="product-details">
                        <div class="product-details-image">
                            <i class="fas fa-book"></i>
                        </div>
                        <div class="product-details-info">
                            <h2>${product.title}</h2>
                            <p class="product-author">بواسطة ${product.author}</p>
                            <div class="product-meta">
                                <span class="product-category">${this.getCategoryName(product.category)}</span>
                                <span class="product-year">سنة النشر: ${product.publishedYear}</span>
                            </div>
                            <div class="product-rating-large">
                                ${this.generateStars(product.rating)}
                                <span>${product.rating} من 5 (${Math.floor(Math.random() * 100)} تقييم)</span>
                            </div>
                            <p class="product-description-full">${product.description}</p>
                            <div class="product-stock">
                                <i class="fas fa-box"></i>
                                <span>${product.stock > 10 ? 'متوفر' : 'كمية محدودة'}: ${product.stock} نسخة</span>
                            </div>
                            <div class="product-price-large">
                                ${product.originalPrice ? 
                                    `<span class="original-price-large">${product.originalPrice} ر.س</span>` : ''}
                                <span class="current-price-large">${product.price} ر.س</span>
                            </div>
                            <div class="product-actions-large">
                                <button class="btn-add-cart-large" data-id="${product.id}">
                                    <i class="fas fa-cart-plus"></i> أضف إلى السلة
                                </button>
                                <button class="btn-buy-now" data-id="${product.id}">
                                    <i class="fas fa-bolt"></i> شراء الآن
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // إضافة النافذة المنبثقة إلى الصفحة
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        
        // إضافة الأحداث
        const modal = document.querySelector('.product-details-modal');
        const closeBtn = modal.querySelector('.close-modal');
        
        closeBtn.addEventListener('click', () => modal.remove());
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
        
        // أحداث الأزرار
        modal.querySelector('.btn-add-cart-large').addEventListener('click', () => {
            this.addToCart(product.id);
            modal.remove();
        });
        
        modal.querySelector('.btn-buy-now').addEventListener('click', () => {
            this.addToCart(product.id);
            modal.remove();
            window.location.href = 'cart.html';
        });
    }

    async addToCart(productId) {
        if (!window.bookStoreApp || !window.bookStoreApp.currentUser) {
            this.showNotification('يجب تسجيل الدخول أولاً', 'warning');
            return;
        }
        
        try {
            await window.bookStoreApp.addToCart(productId);
        } catch (error) {
            console.error('خطأ في إضافة المنتج للسلة:', error);
            this.showNotification('حدث خطأ في إضافة المنتج للسلة', 'error');
        }
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = 'notification';
        notification.textContent = message;
        
        switch(type) {
            case 'success':
                notification.style.backgroundColor = '#27ae60';
                break;
            case 'error':
                notification.style.backgroundColor = '#e74c3c';
                break;
            case 'warning':
                notification.style.backgroundColor = '#f39c12';
                break;
            default:
                notification.style.backgroundColor = '#3498db';
        }
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.classList.add('show');
        }, 100);
        
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }
}

// تهيئة مدير المنتجات إذا كان موجوداً في الصفحة
if (document.getElementById('productsContainer')) {
    document.addEventListener('DOMContentLoaded', async () => {
        window.productManager = new ProductManager();
        await window.productManager.initialize();
    });
}