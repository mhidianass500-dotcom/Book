// التطبيق الرئيسي
class BookStoreApp {
    constructor() {
        this.currentUser = null;
        this.currentCategory = 'all';
        this.currentPage = 1;
        this.booksPerPage = 8;
        this.sortBy = 'newest';
        this.initializeApp();
    }

    async initializeApp() {
        // انتظار تحميل قاعدة البيانات
        await bookStoreDB.init();
        
        // تهيئة واجهة المستخدم
        this.initUI();
        
        // تحميل البيانات
        this.loadBooks();
        this.updateCartCount();
        
        // إضافة مستمعي الأحداث
        this.addEventListeners();
        
        // التحقق من جلسة المستخدم
        this.checkUserSession();
        
        // إضافة التأثيرات المتقدمة
        this.addAdvancedEffects();
        
        // تشغيل عرض الشرائح التلقائي
        this.startAutoSlider();
    }

    initUI() {
        // تهيئة عناصر الواجهة
        this.elements = {
            featuredBooks: document.getElementById('featuredBooks'),
            allBooks: document.getElementById('allBooks'),
            searchInput: document.getElementById('searchInput'),
            cartBtn: document.getElementById('cartBtn'),
            userBtn: document.getElementById('userBtn'),
            adminBtn: document.getElementById('adminBtn'),
            loginModal: document.getElementById('loginModal'),
            closeModal: document.querySelector('.close-modal'),
            loginForm: document.getElementById('loginForm'),
            registerBtn: document.getElementById('registerBtn'),
            categoryLinks: document.querySelectorAll('.nav-menu a[data-category]'),
            categoryCards: document.querySelectorAll('.category-card'),
            sortSelect: document.getElementById('sortSelect'),
            prevPage: document.getElementById('prevPage'),
            nextPage: document.getElementById('nextPage'),
            pageInfo: document.getElementById('pageInfo'),
            sliderPrev: document.querySelector('.slider-prev'),
            sliderNext: document.querySelector('.slider-next'),
            menuToggle: document.getElementById('menuToggle'),
            navMenu: document.querySelector('.nav-menu'),
            booksCount: document.getElementById('count'),
            searchBtn: document.querySelector('.nav-search')
        };
    }

    async loadBooks() {
        try {
            // تحميل الكتب المميزة
            const featuredBooks = await bookStoreDB.getFeaturedBooks();
            this.displayFeaturedBooks(featuredBooks.slice(0, 4));
            
            // تحميل جميع الكتب
            await this.loadAllBooks();
            
        } catch (error) {
            console.error('خطأ في تحميل الكتب:', error);
            this.showNotification('حدث خطأ في تحميل الكتب', 'error');
        }
    }

    async loadAllBooks() {
        try {
            let allBooks = await bookStoreDB.getAllBooks();
            
            // تحديث عدد الكتب
            this.elements.booksCount.textContent = allBooks.length;
            
            // تطبيق التصفية حسب الفئة
            if (this.currentCategory !== 'all') {
                allBooks = allBooks.filter(book => book.category === this.currentCategory);
            }
            
            // تطبيق البحث
            const searchTerm = this.elements.searchInput.value.trim().toLowerCase();
            if (searchTerm) {
                allBooks = allBooks.filter(book => 
                    book.title.toLowerCase().includes(searchTerm) || 
                    book.author.toLowerCase().includes(searchTerm) ||
                    book.description.toLowerCase().includes(searchTerm)
                );
            }
            
            // تطبيق الترتيب
            allBooks = this.sortBooks(allBooks, this.sortBy);
            
            // عرض الكتب مع الترقيم
            this.displayPaginatedBooks(allBooks);
            
        } catch (error) {
            console.error('خطأ في تحميل الكتب:', error);
        }
    }

    sortBooks(books, sortBy) {
        switch(sortBy) {
            case 'newest':
                return books.sort((a, b) => b.publishedYear - a.publishedYear);
            case 'oldest':
                return books.sort((a, b) => a.publishedYear - b.publishedYear);
            case 'price-low':
                return books.sort((a, b) => a.price - b.price);
            case 'price-high':
                return books.sort((a, b) => b.price - a.price);
            case 'name':
                return books.sort((a, b) => a.title.localeCompare(b.title, 'ar'));
            case 'rating':
                return books.sort((a, b) => b.rating - a.rating);
            default:
                return books;
        }
    }

    displayFeaturedBooks(books) {
        const container = this.elements.featuredBooks;
        container.innerHTML = '';
        
        books.forEach(book => {
            const bookCard = this.createBookCard(book);
            container.appendChild(bookCard);
        });
    }

    displayPaginatedBooks(books) {
        const container = this.elements.allBooks;
        container.innerHTML = '';
        
        // حساب صفحات الترقيم
        const totalPages = Math.ceil(books.length / this.booksPerPage);
        const startIndex = (this.currentPage - 1) * this.booksPerPage;
        const endIndex = startIndex + this.booksPerPage;
        const paginatedBooks = books.slice(startIndex, endIndex);
        
        // عرض الكتب للصفحة الحالية
        paginatedBooks.forEach(book => {
            const bookCard = this.createBookCard(book);
            container.appendChild(bookCard);
        });
        
        // تحديث عناصر الترقيم
        this.updatePagination(totalPages);
    }

    updatePagination(totalPages) {
        this.elements.pageInfo.textContent = `الصفحة ${this.currentPage} من ${totalPages}`;
        this.elements.prevPage.disabled = this.currentPage === 1;
        this.elements.nextPage.disabled = this.currentPage === totalPages || totalPages === 0;
    }

    createBookCard(book) {
        const card = document.createElement('div');
        card.className = 'book-card scroll-effect';
        card.dataset.id = book.id;
        
        const discount = book.originalPrice ? 
            Math.round(((book.originalPrice - book.price) / book.originalPrice) * 100) : 0;
        
        card.innerHTML = `
            <div class="book-card-inner">
                <div class="book-front">
                    <div class="book-image">
                        <i class="fas fa-book"></i>
                        ${discount > 0 ? `
                            <div class="discount-badge pulse">
                                <i class="fas fa-tag"></i> -${discount}%
                            </div>
                        ` : ''}
                        ${book.featured ? `
                            <div class="featured-badge">
                                <i class="fas fa-star"></i> مميز
                            </div>
                        ` : ''}
                        <div class="quick-view">
                            <i class="fas fa-eye"></i> معاينة سريعة
                        </div>
                    </div>
                    <div class="book-info">
                        <h3 class="book-title">${book.title}</h3>
                        <p class="book-author">
                            <i class="fas fa-user-edit"></i> ${book.author}
                        </p>
                        <p class="book-description">${book.description.substring(0, 60)}...</p>
                        <div class="book-rating">
                            <div class="stars">
                                ${this.generateStarRating(book.rating)}
                            </div>
                            <span>${book.rating}/5</span>
                        </div>
                        <div class="book-price">
                            <div class="price">
                                ${book.originalPrice ? `
                                    <span class="original-price">${book.originalPrice} ر.س</span>
                                ` : ''}
                                <span class="current-price">${book.price} ر.س</span>
                            </div>
                            <button class="add-to-cart">
                                <i class="fas fa-cart-plus"></i> أضف للسلة
                            </button>
                        </div>
                        ${book.stock < 10 ? `
                            <p class="low-stock">
                                <i class="fas fa-exclamation-circle"></i> بقي ${book.stock} فقط
                            </p>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
        
        // إضافة تأثيرات إضافية
        if (book.featured) {
            card.classList.add('glow');
        }
        
        // إضافة حدث النقر على معاينة سريعة
        const quickViewBtn = card.querySelector('.quick-view');
        quickViewBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.showQuickView(book);
        });
        
        // إضافة حدث إضافة للسلة
        const addToCartBtn = card.querySelector('.add-to-cart');
        addToCartBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.addToCart(book.id);
        });
        
        // إضافة حدث النقر على البطاقة للذهاب لصفحة التفاصيل
        card.addEventListener('click', (e) => {
            if (!e.target.closest('.add-to-cart') && !e.target.closest('.quick-view')) {
                window.location.href = `book-details.html?id=${book.id}`;
            }
        });
        
        // إضافة تأثير عند المرور
        card.addEventListener('mouseenter', () => {
            if (book.featured) {
                card.classList.add('floating');
            }
        });
        
        card.addEventListener('mouseleave', () => {
            card.classList.remove('floating');
        });
        
        return card;
    }

    generateStarRating(rating) {
        let stars = '';
        const fullStars = Math.floor(rating);
        const halfStar = rating % 1 >= 0.5;
        
        for (let i = 1; i <= 5; i++) {
            if (i <= fullStars) {
                stars += '<i class="fas fa-star"></i>';
            } else if (i === fullStars + 1 && halfStar) {
                stars += '<i class="fas fa-star-half-alt"></i>';
            } else {
                stars += '<i class="far fa-star"></i>';
            }
        }
        
        return stars;
    }

    getCategoryName(category) {
        const categories = {
            'programming': 'برمجة وتقنية',
            'literature': 'أدب وروايات',
            'science': 'علوم',
            'history': 'تاريخ',
            'children': 'كتب أطفال',
            'business': 'أعمال واقتصاد',
            'philosophy': 'فلسفة',
            'health': 'صحة وتغذية'
        };
        return categories[category] || category;
    }

    async addToCart(bookId) {
        if (!this.currentUser) {
            this.showNotification('يجب تسجيل الدخول أولاً', 'warning');
            this.elements.loginModal.style.display = 'flex';
            return;
        }
        
        try {
            const transaction = bookStoreDB.db.transaction(['books'], 'readonly');
            const store = transaction.objectStore('books');
            const getRequest = store.get(parseInt(bookId));
            
            getRequest.onsuccess = async () => {
                const book = getRequest.result;
                
                if (book.stock <= 0) {
                    this.showNotification('هذا الكتاب غير متوفر حالياً', 'error');
                    return;
                }
                
                const cartItems = await bookStoreDB.getCart(this.currentUser.id);
                const existingItem = cartItems.find(item => item.bookId === bookId);
                
                if (existingItem) {
                    await bookStoreDB.updateCartItem(existingItem.id, {
                        quantity: existingItem.quantity + 1
                    });
                } else {
                    await bookStoreDB.addToCart({
                        userId: this.currentUser.id,
                        bookId: book.id,
                        title: book.title,
                        price: book.price,
                        quantity: 1,
                        image: book.image,
                        addedAt: new Date()
                    });
                }
                
                await this.updateCartCount();
                this.showNotification('تمت إضافة الكتاب إلى السلة بنجاح', 'success');
                
                // تأثير اهتزاز للسلة
                this.elements.cartBtn.classList.add('shake');
                setTimeout(() => {
                    this.elements.cartBtn.classList.remove('shake');
                }, 500);
            };
            
        } catch (error) {
            console.error('خطأ في إضافة الكتاب للسلة:', error);
            this.showNotification('حدث خطأ في إضافة الكتاب للسلة', 'error');
        }
    }

    async updateCartCount() {
        if (!this.currentUser) {
            document.querySelector('.cart-count').textContent = '0';
            return;
        }
        
        try {
            const cartItems = await bookStoreDB.getCart(this.currentUser.id);
            const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
            document.querySelector('.cart-count').textContent = totalItems;
        } catch (error) {
            console.error('خطأ في تحديث عدد السلة:', error);
        }
    }

    addEventListeners() {
        // البحث
        this.elements.searchInput.addEventListener('input', () => {
            this.currentPage = 1;
            this.loadAllBooks();
        });
        
        // زر البحث
        this.elements.searchBtn?.addEventListener('click', () => {
            this.currentPage = 1;
            this.loadAllBooks();
        });
        
        // الفئات في القائمة
        this.elements.categoryLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const category = link.dataset.category;
                this.handleCategoryClick(category);
            });
        });
        
        // الفئات في البطاقات
        this.elements.categoryCards.forEach(card => {
            card.addEventListener('click', () => {
                const category = card.dataset.category;
                this.handleCategoryClick(category);
            });
        });
        
        // الترتيب
        this.elements.sortSelect.addEventListener('change', (e) => {
            this.sortBy = e.target.value;
            this.loadAllBooks();
        });
        
        // الترقيم
        this.elements.prevPage.addEventListener('click', () => {
            if (this.currentPage > 1) {
                this.currentPage--;
                this.loadAllBooks();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        });
        
        this.elements.nextPage.addEventListener('click', () => {
            this.currentPage++;
            this.loadAllBooks();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
        
        // تسجيل الدخول والمستخدم
        this.elements.userBtn.addEventListener('click', (e) => {
            e.preventDefault();
            this.elements.loginModal.style.display = 'flex';
        });
        
        this.elements.closeModal.addEventListener('click', () => {
            this.elements.loginModal.style.display = 'none';
        });
        
        this.elements.loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin();
        });
        
        this.elements.registerBtn.addEventListener('click', () => {
            this.handleRegister