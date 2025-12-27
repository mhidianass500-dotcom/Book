// قاعدة البيانات باستخدام IndexedDB
class BookStoreDB {
    constructor() {
        this.db = null;
        this.dbName = 'BookStoreDB';
        this.dbVersion = 2; // زيادة الإصدار لإضافة الكتب الجديدة
        this.init();
    }

    init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.dbVersion);

            request.onerror = (event) => {
                console.error('خطأ في فتح قاعدة البيانات:', event.target.error);
                reject(event.target.error);
            };

            request.onsuccess = (event) => {
                this.db = event.target.result;
                console.log('قاعدة البيانات جاهزة');
                resolve(this.db);
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                
                // إنشاء مخزن للكتب
                if (!db.objectStoreNames.contains('books')) {
                    const booksStore = db.createObjectStore('books', { keyPath: 'id', autoIncrement: true });
                    booksStore.createIndex('category', 'category', { unique: false });
                    booksStore.createIndex('featured', 'featured', { unique: false });
                    booksStore.createIndex('price', 'price', { unique: false });
                    booksStore.createIndex('rating', 'rating', { unique: false });
                }
                
                // إنشاء مخزن للمستخدمين
                if (!db.objectStoreNames.contains('users')) {
                    const usersStore = db.createObjectStore('users', { keyPath: 'id', autoIncrement: true });
                    usersStore.createIndex('email', 'email', { unique: true });
                    
                    // إضافة مستخدم المسؤول الافتراضي
                    usersStore.add({
                        email: 'admin@example.com',
                        password: 'admin123',
                        name: 'المسؤول',
                        role: 'admin',
                        createdAt: new Date()
                    });
                }
                
                // إنشاء مخزن لعربة التسوق
                if (!db.objectStoreNames.contains('cart')) {
                    const cartStore = db.createObjectStore('cart', { keyPath: 'id', autoIncrement: true });
                    cartStore.createIndex('userId', 'userId', { unique: false });
                }
                
                // إنشاء مخزن للطلبات
                if (!db.objectStoreNames.contains('orders')) {
                    const ordersStore = db.createObjectStore('orders', { keyPath: 'id', autoIncrement: true });
                    ordersStore.createIndex('userId', 'userId', { unique: false });
                    ordersStore.createIndex('status', 'status', { unique: false });
                }
                
                // إنشاء مخزن للمفضلة
                if (!db.objectStoreNames.contains('wishlist')) {
                    const wishlistStore = db.createObjectStore('wishlist', { keyPath: 'id', autoIncrement: true });
                    wishlistStore.createIndex('userId', 'userId', { unique: false });
                }
                
                // إضافة بيانات كتب افتراضية
                this.addDefaultBooks(db);
            };
        });
    }

    addDefaultBooks(db) {
        const books = [
            // كتب البرمجة والتقنية (10 كتب)
            {
                title: 'تعلم JavaScript من الصفر إلى الإحتراف',
                author: 'أحمد محمد',
                description: 'كتاب شامل لتعلم لغة JavaScript مع مشاريع عملية تغطي جميع المفاهيم الأساسية والمتقدمة',
                price: 45,
                originalPrice: 60,
                category: 'programming',
                featured: true,
                image: 'js-book',
                stock: 50,
                rating: 4.8,
                publishedYear: 2023,
                pages: 450,
                language: 'العربية',
                bestSeller: true
            },
            {
                title: 'بايثون للجميع',
                author: 'سارة الخالد',
                description: 'دليل شامل لتعلم بايثون للمبتدئين والمحترفين مع أمثلة وتطبيقات عملية',
                price: 40,
                originalPrice: 55,
                category: 'programming',
                featured: true,
                image: 'python-book',
                stock: 35,
                rating: 4.9,
                publishedYear: 2023,
                pages: 380,
                language: 'العربية',
                bestSeller: true
            },
            {
                title: 'أساسيات تطوير الويب',
                author: 'خالد عبدالله',
                description: 'HTML, CSS, JavaScript في كتاب واحد مع مشاريع حقيقية',
                price: 50,
                originalPrice: 65,
                category: 'programming',
                featured: false,
                image: 'web-book',
                stock: 25,
                rating: 4.7,
                publishedYear: 2022,
                pages: 520,
                language: 'العربية',
                bestSeller: false
            },
            {
                title: 'الذكاء الاصطناعي العملي',
                author: 'نورة القحطاني',
                description: 'تطبيقات عملية في الذكاء الاصطناعي وتعلم الآلة',
                price: 55,
                originalPrice: 70,
                category: 'programming',
                featured: true,
                image: 'ai-book',
                stock: 20,
                rating: 4.6,
                publishedYear: 2023,
                pages: 400,
                language: 'العربية',
                bestSeller: true
            },
            {
                title: 'React.js متقدم',
                author: 'محمد الشمري',
                description: 'تعلم React.js بمستوى متقدم مع Next.js و TypeScript',
                price: 48,
                originalPrice: 62,
                category: 'programming',
                featured: true,
                image: 'react-book',
                stock: 30,
                rating: 4.8,
                publishedYear: 2023,
                pages: 350,
                language: 'العربية',
                bestSeller: false
            },
            {
                title: 'قواعد البيانات SQL',
                author: 'فهد العتيبي',
                description: 'تعلم SQL من البداية مع MySQL و PostgreSQL',
                price: 35,
                category: 'programming',
                featured: false,
                image: 'sql-book',
                stock: 40,
                rating: 4.5,
                publishedYear: 2022,
                pages: 300,
                language: 'العربية',
                bestSeller: false
            },
            {
                title: 'تعلم Flutter',
                author: 'عبدالرحمن الجبرين',
                description: 'تطوير تطبيقات الجوال باستخدام Flutter و Dart',
                price: 52,
                originalPrice: 68,
                category: 'programming',
                featured: true,
                image: 'flutter-book',
                stock: 28,
                rating: 4.7,
                publishedYear: 2023,
                pages: 420,
                language: 'العربية',
                bestSeller: false
            },
            {
                title: 'أمن المعلومات',
                author: 'تركي الفوزان',
                description: 'مبادئ أمن المعلومات والاختراق الأخلاقي',
                price: 58,
                category: 'programming',
                featured: false,
                image: 'security-book',
                stock: 22,
                rating: 4.6,
                publishedYear: 2023,
                pages: 480,
                language: 'العربية',
                bestSeller: false
            },
            {
                title: 'برمجة الألعاب',
                author: 'بدر العلي',
                description: 'تعلم برمجة الألعاب باستخدام Unity و C#',
                price: 60,
                originalPrice: 75,
                category: 'programming',
                featured: true,
                image: 'game-dev-book',
                stock: 18,
                rating: 4.7,
                publishedYear: 2023,
                pages: 460,
                language: 'العربية',
                bestSeller: false
            },
            {
                title: 'DevOps للجميع',
                author: 'ناصر القحطاني',
                description: 'مقدمة شاملة لعالم DevOps والأتمتة',
                price: 47,
                category: 'programming',
                featured: false,
                image: 'devops-book',
                stock: 32,
                rating: 4.6,
                publishedYear: 2023,
                pages: 390,
                language: 'العربية',
                bestSeller: false
            },
            
            // كتب الأدب والروايات (5 كتب)
            {
                title: 'أدب الرحلات',
                author: 'محمد السديري',
                description: 'مجموعة رحلات أدبية حول العالم',
                price: 30,
                originalPrice: 40,
                category: 'literature',
                featured: false,
                image: 'travel-book',
                stock: 40,
                rating: 4.5,
                publishedYear: 2022,
                pages: 280,
                language: 'العربية',
                bestSeller: false
            },
            {
                title: 'قصص من المشرق',
                author: 'هدى الشام',
                description: 'مجموعة قصصية من التراث العربي',
                price: 25,
                category: 'literature',
                featured: true,
                image: 'stories-book',
                stock: 55,
                rating: 4.7,
                publishedYear: 2023,
                pages: 220,
                language: 'العربية',
                bestSeller: false
            },
            {
                title: 'الرواية العربية المعاصرة',
                author: 'لمى العلي',
                description: 'تحليل لأهم الروايات العربية المعاصرة',
                price: 32,
                originalPrice: 42,
                category: 'literature',
                featured: true,
                image: 'novel-book',
                stock: 27,
                rating: 4.8,
                publishedYear: 2023,
                pages: 320,
                language: 'العربية',
                bestSeller: true
            },
            {
                title: 'شعر الصحراء',
                author: 'عبدالله البدري',
                description: 'مجموعة شعرية مستوحاة من الصحراء العربية',
                price: 28,
                category: 'literature',
                featured: false,
                image: 'poetry-book',
                stock: 33,
                rating: 4.4,
                publishedYear: 2022,
                pages: 260,
                language: 'العربية',
                bestSeller: false
            },
            {
                title: 'أيام في باريس',
                author: 'سلمى النجار',
                description: 'رواية عن تجربة عربية في العاصمة الفرنسية',
                price: 35,
                originalPrice: 45,
                category: 'literature',
                featured: true,
                image: 'paris-novel-book',
                stock: 29,
                rating: 4.6,
                publishedYear: 2023,
                pages: 310,
                language: 'العربية',
                bestSeller: false
            },
            
            // كتب العلوم (5 كتب)
            {
                title: 'الكون في قشرة جوز',
                author: 'ستيفن هوكينج',
                description: 'مقدمة مبسطة عن الكون والفيزياء الحديثة',
                price: 40,
                originalPrice: 50,
                category: 'science',
                featured: true,
                image: 'universe-book',
                stock: 15,
                rating: 4.7,
                publishedYear: 2022,
                pages: 240,
                language: 'العربية',
                bestSeller: true
            },
            {
                title: 'عجائب الكيمياء',
                author: 'د. إبراهيم العلمي',
                description: 'رحلة في عالم الكيمياء وتطبيقاتها',
                price: 33,
                category: 'science',
                featured: false,
                image: 'chemistry-book',
                stock: 38,
                rating: 4.5,
                publishedYear: 2023,
                pages: 290,
                language: 'العربية',
                bestSeller: false
            },
            {
                title: 'الأحياء الدقيقة',
                author: 'د. فاطمة القرشي',
                description: 'عالم الميكروبات والبكتيريا',
                price: 37,
                originalPrice: 47,
                category: 'science',
                featured: true,
                image: 'biology-book',
                stock: 24,
                rating: 4.6,
                publishedYear: 2023,
                pages: 310,
                language: 'العربية',
                bestSeller: false
            },
            {
                title: 'علم الفلك للمبتدئين',
                author: 'د. خالد السماري',
                description: 'مقدمة لعلم الفلك ورصد النجوم',
                price: 29,
                category: 'science',
                featured: false,
                image: 'astronomy-book',
                stock: 42,
                rating: 4.5,
                publishedYear: 2023,
                pages: 270,
                language: 'العربية',
                bestSeller: false
            },
            {
                title: 'الطاقة المتجددة',
                author: 'د. علي الحمدان',
                description: 'مستقبل الطاقة النظيفة والمتجددة',
                price: 41,
                originalPrice: 53,
                category: 'science',
                featured: true,
                image: 'energy-book',
                stock: 31,
                rating: 4.7,
                publishedYear: 2023,
                pages: 340,
                language: 'العربية',
                bestSeller: false
            },
            
            // كتب التاريخ (5 كتب)
            {
                title: 'تاريخ العلوم العربية',
                author: 'فاطمة العتيبي',
                description: 'إسهامات العلماء العرب في تطور العلوم',
                price: 35,
                originalPrice: 45,
                category: 'history',
                featured: false,
                image: 'science-history-book',
                stock: 30,
                rating: 4.8,
                publishedYear: 2023,
                pages: 360,
                language: 'العربية',
                bestSeller: true
            },
            {
                title: 'الحضارات القديمة',
                author: 'خالد الحربي',
                description: 'رحلة عبر الحضارات الإنسانية الأولى',
                price: 38,
                category: 'history',
                featured: true,
                image: 'civilizations-book',
                stock: 42,
                rating: 4.7,
                publishedYear: 2023,
                pages: 340,
                language: 'العربية',
                bestSeller: false
            },
            {
                title: 'تاريخ الجزيرة العربية',
                author: 'عبدالله الصاعدي',
                description: 'تاريخ شبه الجزيرة العربية من العصور القديمة',
                price: 42,
                originalPrice: 55,
                category: 'history',
                featured: true,
                image: 'arabia-history-book',
                stock: 26,
                rating: 4.9,
                publishedYear: 2023,
                pages: 400,
                language: 'العربية',
                bestSeller: true
            },
            {
                title: 'الفن الإسلامي',
                author: 'د. منى السديري',
                description: 'رحلة في تاريخ الفن والعمارة الإسلامية',
                price: 39,
                category: 'history',
                featured: false,
                image: 'islamic-art-book',
                stock: 35,
                rating: 4.6,
                publishedYear: 2023,
                pages: 320,
                language: 'العربية',
                bestSeller: false
            },
            {
                title: 'تاريخ الطب العربي',
                author: 'د. حسن المري',
                description: 'إسهامات الأطباء العرب عبر التاريخ',
                price: 36,
                originalPrice: 47,
                category: 'history',
                featured: true,
                image: 'medical-history-book',
                stock: 28,
                rating: 4.7,
                publishedYear: 2023,
                pages: 330,
                language: 'العربية',
                bestSeller: false
            },
            
            // كتب الأطفال (5 كتب)
            {
                title: 'مغامرات في الفضاء',
                author: 'إبراهيم النجم',
                description: 'قصة مغامرة شيقة للأطفال',
                price: 25,
                originalPrice: 35,
                category: 'children',
                featured: true,
                image: 'space-book',
                stock: 60,
                rating: 4.9,
                publishedYear: 2023,
                pages: 64,
                language: 'العربية',
                bestSeller: true
            },
            {
                title: 'حيوانات الغابة',
                author: 'سهام النجار',
                description: 'كتاب تعليمي مصور عن حيوانات الغابة',
                price: 22,
                category: 'children',
                featured: false,
                image: 'animals-book',
                stock: 75,
                rating: 4.8,
                publishedYear: 2023,
                pages: 48,
                language: 'العربية',
                bestSeller: false
            },
            {
                title: 'قصص الأنبياء للأطفال',
                author: 'أمينة أحمد',
                description: 'قصص الأنبياء بطريقة مبسطة للأطفال',
                price: 28,
                originalPrice: 38,
                category: 'children',
                featured: true,
                image: 'prophets-book',
                stock: 45,
                rating: 4.9,
                publishedYear: 2023,
                pages: 80,
                language: 'العربية',
                bestSeller: true
            },
            {
                title: 'تعلم الحروف العربية',
                author: 'نورة الخليفة',
                description: 'كتاب تعليمي تفاعلي لتعليم الحروف العربية',
                price: 20,
                category: 'children',
                featured: false,
                image: 'alphabet-book',
                stock: 85,
                rating: 4.7,
                publishedYear: 2023,
                pages: 56,
                language: 'العربية',
                bestSeller: false
            },
            {
                title: 'مغامرات الدبدوب',
                author: 'فهد العمر',
                description: 'قصة مغامرة للأطفال مع شخصيات كرتونية',
                price: 24,
                originalPrice: 32,
                category: 'children',
                featured: true,
                image: 'teddy-book',
                stock: 52,
                rating: 4.8,
                publishedYear: 2023,
                pages: 72,
                language: 'العربية',
                bestSeller: false
            }
        ];

        const transaction = db.transaction(['books'], 'readwrite');
        const store = transaction.objectStore('books');
        
        // مسح الكتب القديمة أولاً (إذا وجدت)
        store.clear();
        
        books.forEach((book, index) => {
            store.add({
                ...book,
                id: index + 1, // إضافة ID يدوياً للتحكم
                createdAt: new Date()
            });
        });
    }

    // بقية الدوال كما هي (getAllBooks, getFeaturedBooks, etc...)
    // ... [جميع الدوال السابقة تبقى كما هي] ...

    // إضافة دالة جديدة للحصول على الأكثر مبيعاً
    async getBestSellers() {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['books'], 'readonly');
            const store = transaction.objectStore('books');
            const request = store.getAll();
            
            request.onsuccess = () => {
                const books = request.result;
                // فرضية: الكتب الأكثر مبيعاً هي تلك ذات التقييم الأعلى والمميزة
                const bestSellers = books
                    .filter(book => book.bestSeller || book.rating >= 4.7)
                    .sort((a, b) => b.rating - a.rating);
                resolve(bestSellers);
            };
            
            request.onerror = () => reject(request.error);
        });
    }

    // إضافة دالة للحصول على الكتب المخفضة
    async getDiscountedBooks() {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['books'], 'readonly');
            const store = transaction.objectStore('books');
            const request = store.getAll();
            
            request.onsuccess = () => {
                const books = request.result;
                const discountedBooks = books
                    .filter(book => book.originalPrice && book.originalPrice > book.price)
                    .sort((a, b) => {
                        const discountA = ((a.originalPrice - a.price) / a.originalPrice) * 100;
                        const discountB = ((b.originalPrice - b.price) / b.originalPrice) * 100;
                        return discountB - discountA;
                    });
                resolve(discountedBooks);
            };
            
            request.onerror = () => reject(request.error);
        });
    }

    // إضافة دالة للحصول على الكتب حسب الفئة
    async getBooksByCategory(category, limit = null) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['books'], 'readonly');
            const store = transaction.objectStore('books');
            const index = store.index('category');
            const request = index.getAll(category);
            
            request.onsuccess = () => {
                let books = request.result;
                if (limit) {
                    books = books.slice(0, limit);
                }
                resolve(books);
            };
            
            request.onerror = () => reject(request.error);
        });
    }
}

// إنشاء نسخة واحدة من قاعدة البيانات
const bookStoreDB = new BookStoreDB();