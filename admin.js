// صفحة لوحة تحكم المسؤول
class AdminPanel {
    constructor() {
        this.currentUser = null;
        this.currentView = 'dashboard';
        this.initializeAdminPanel();
    }

    async initializeAdminPanel() {
        // التحقق من صلاحيات المسؤول
        await this.checkAdminAccess();
        
        // تهيئة واجهة المستخدم
        this.initUI();
        
        // تحميل البيانات
        this.loadDashboardData();
        
        // إضافة مستمعي الأحداث
        this.addEventListeners();
    }

    async checkAdminAccess() {
        const savedUser = localStorage.getItem('currentUser');
        if (!savedUser) {
            window.location.href = 'index.html';
            return;
        }
        
        this.currentUser = JSON.parse(savedUser);
        if (this.currentUser.role !== 'admin') {
            window.location.href = 'index.html';
        }
    }

    initUI() {
        // تهيئة عناصر الواجهة
        this.elements = {
            sidebarLinks: document.querySelectorAll('.sidebar a'),
            dashboardView: document.getElementById('dashboardView'),
            booksView: document.getElementById('booksView'),
            ordersView: document.getElementById('ordersView'),
            usersView: document.getElementById('usersView'),
            addBookBtn: document.getElementById('addBookBtn'),
            booksTable: document.getElementById('booksTable'),
            ordersTable: document.getElementById('ordersTable'),
            usersTable: document.getElementById('usersTable'),
            statsCards: document.querySelectorAll('.stat-card'),
            logoutBtn: document.getElementById('adminLogout')
        };
    }

    async loadDashboardData() {
        try {
            // إحصائيات عامة
            const books = await bookStoreDB.getAllBooks();
            const orders = await bookStoreDB.getAllOrders();
            const users = await bookStoreDB.db.transaction(['users'], 'readonly')
                .objectStore('users').getAll();
            
            // تحديث الإحصائيات
            this.updateStats({
                totalBooks: books.length,
                totalOrders: orders.length,
                totalRevenue: orders.reduce((sum, order) => sum + order.total, 0),
                totalUsers: users.length
            });
            
            // تحميل الكتب
            this.loadBooksTable();
            
            // تحميل الطلبات
            this.loadOrdersTable();
            
            // تحميل المستخدمين
            this.loadUsersTable();
            
        } catch (error) {
            console.error('خطأ في تحميل بيانات لوحة التحكم:', error);
        }
    }

    updateStats(stats) {
        this.elements.statsCards[0].querySelector('.stat-number').textContent = stats.totalBooks;
        this.elements.statsCards[1].querySelector('.stat-number').textContent = stats.totalOrders;
        this.elements.statsCards[2].querySelector('.stat-number').textContent = stats.totalRevenue + ' ر.س';
        this.elements.statsCards[3].querySelector('.stat-number').textContent = stats.totalUsers;
    }

    async loadBooksTable() {
        try {
            const books = await bookStoreDB.getAllBooks();
            const tbody = this.elements.booksTable.querySelector('tbody');
            tbody.innerHTML = '';
            
            books.forEach(book => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${book.id}</td>
                    <td>${book.title}</td>
                    <td>${book.author}</td>
                    <td>${book.category}</td>
                    <td>${book.price} ر.س</td>
                    <td>${book.stock}</td>
                    <td>
                        <button class="btn-edit" data-id="${book.id}">تعديل</button>
                        <button class="btn-delete" data-id="${book.id}">حذف</button>
                    </td>
                `;
                tbody.appendChild(row);
            });
            
            // إضافة أحداث للأزرار
            tbody.querySelectorAll('.btn-edit').forEach(btn => {
                btn.addEventListener('click', (e) => this.editBook(e.target.dataset.id));
            });
            
            tbody.querySelectorAll('.btn-delete').forEach(btn => {
                btn.addEventListener('click', (e) => this.deleteBook(e.target.dataset.id));
            });
            
        } catch (error) {
            console.error('خطأ في تحميل جدول الكتب:', error);
        }
    }

    async loadOrdersTable() {
        try {
            const orders = await bookStoreDB.getAllOrders();
            const tbody = this.elements.ordersTable.querySelector('tbody');
            tbody.innerHTML = '';
            
            orders.forEach(order => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${order.orderNumber}</td>
                    <td>${order.customerName}</td>
                    <td>${order.total} ر.س</td>
                    <td>
                        <span class="status-badge status-${order.status}">
                            ${this.getStatusText(order.status)}
                        </span>
                    </td>
                    <td>${new Date(order.orderDate).toLocaleDateString('ar-SA')}</td>
                    <td>
                        <select class="status-select" data-id="${order.id}">
                            <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>قيد الانتظار</option>
                            <option value="processing" ${order.status === 'processing' ? 'selected' : ''}>قيد المعالجة</option>
                            <option value="shipped" ${order.status === 'shipped' ? 'selected' : ''}>تم الشحن</option>
                            <option value="delivered" ${order.status === 'delivered' ? 'selected' : ''}>تم التوصيل</option>
                            <option value="cancelled" ${order.status === 'cancelled' ? 'selected' : ''}>ملغى</option>
                        </select>
                    </td>
                `;
                tbody.appendChild(row);
            });
            
            // إضافة أحداث لاختيار الحالة
            tbody.querySelectorAll('.status-select').forEach(select => {
                select.addEventListener('change', (e) => this.updateOrderStatus(e.target.dataset.id, e.target.value));
            });
            
        } catch (error) {
            console.error('خطأ في تحميل جدول الطلبات:', error);
        }
    }

    getStatusText(status) {
        const statusMap = {
            'pending': 'قيد الانتظار',
            'processing': 'قيد المعالجة',
            'shipped': 'تم الشحن',
            'delivered': 'تم التوصيل',
            'cancelled': 'ملغى'
        };
        return statusMap[status] || status;
    }

    async loadUsersTable() {
        try {
            const transaction = bookStoreDB.db.transaction(['users'], 'readonly');
            const store = transaction.objectStore('users');
            const users = await new Promise((resolve) => {
                const request = store.getAll();
                request.onsuccess = () => resolve(request.result);
            });
            
            const tbody = this.elements.usersTable.querySelector('tbody');
            tbody.innerHTML = '';
            
            users.forEach(user => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${user.id}</td>
                    <td>${user.name}</td>
                    <td>${user.email}</td>
                    <td>${user.role === 'admin' ? 'مسؤول' : 'مستخدم'}</td>
                    <td>${new Date(user.createdAt).toLocaleDateString('ar-SA')}</td>
                    <td>
                        ${user.role !== 'admin' ? 
                            `<button class="btn-delete-user" data-id="${user.id}">حذف</button>` : ''}
                    </td>
                `;
                tbody.appendChild(row);
            });
            
            // إضافة أحداث لحذف المستخدمين
            tbody.querySelectorAll('.btn-delete-user').forEach(btn => {
                btn.addEventListener('click', (e) => this.deleteUser(e.target.dataset.id));
            });
            
        } catch (error) {
            console.error('خطأ في تحميل جدول المستخدمين:', error);
        }
    }

    addEventListeners() {
        // روابط الشريط الجانبي
        this.elements.sidebarLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                this.switchView(e.target.dataset.view);
            });
        });
        
        // زر إضافة كتاب
        this.elements.addBookBtn.addEventListener('click', () => {
            this.showAddBookModal();
        });
        
        // زر تسجيل الخروج
        this.elements.logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('currentUser');
            window.location.href = 'index.html';
        });
    }

    switchView(view) {
        this.currentView = view;
        
        // إخفاء جميع المناظر
        this.elements.dashboardView.style.display = 'none';
        this.elements.booksView.style.display = 'none';
        this.elements.ordersView.style.display = 'none';
        this.elements.usersView.style.display = 'none';
        
        // إزالة النشاط من جميع الروابط
        this.elements.sidebarLinks.forEach(link => {
            link.classList.remove('active');
        });
        
        // إظهار المنظور الحالي وإضافة النشاط للرابط
        document.getElementById(`${view}View`).style.display = 'block';
        document.querySelector(`[data-view="${view}"]`).classList.add('active');
        
        // تحديث البيانات إذا لزم الأمر
        if (view === 'books') this.loadBooksTable();
        if (view === 'orders') this.loadOrdersTable();
        if (view === 'users') this.loadUsersTable();
    }

    showAddBookModal() {
        const modalHTML = `
            <div class="modal" id="addBookModal">
                <div class="modal-content">
                    <span class="close-modal">&times;</span>
                    <h2>إضافة كتاب جديد</h2>
                    <form id="addBookForm">
                        <div class="form-row">
                            <div class="form-group">
                                <label for="bookTitle">عنوان الكتاب</label>
                                <input type="text" id="bookTitle" required>
                            </div>
                            <div class="form-group">
                                <label for="bookAuthor">المؤلف</label>
                                <input type="text" id="bookAuthor" required>
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="bookDescription">الوصف</label>
                            <textarea id="bookDescription" rows="3" required></textarea>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label for="bookPrice">السعر (ر.س)</label>
                                <input type="number" id="bookPrice" min="0" step="0.01" required>
                            </div>
                            <div class="form-group">
                                <label for="bookOriginalPrice">السعر الأصلي (ر.س)</label>
                                <input type="number" id="bookOriginalPrice" min="0" step="0.01">
                            </div>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label for="bookCategory">الفئة</label>
                                <select id="bookCategory" required>
                                    <option value="programming">برمجة وتقنية</option>
                                    <option value="literature">أدب وروايات</option>
                                    <option value="science">علوم</option>
                                    <option value="history">تاريخ</option>
                                    <option value="children">كتب أطفال</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label for="bookStock">الكمية المتاحة</label>
                                <input type="number" id="bookStock" min="0" required>
                            </div>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label for="bookRating">التقييم</label>
                                <input type="number" id="bookRating" min="0" max="5" step="0.1" value="4.0">
                            </div>
                            <div class="form-group">
                                <label for="bookPublishedYear">سنة النشر</label>
                                <input type="number" id="bookPublishedYear" min="1900" max="2023" value="2023">
                            </div>
                        </div>
                        <div class="form-group">
                            <label>
                                <input type="checkbox" id="bookFeatured"> كتاب مميز
                            </label>
                        </div>
                        <div class="form-actions">
                            <button type="submit" class="btn btn-primary">إضافة الكتاب</button>
                            <button type="button" class="btn btn-secondary close-modal-btn">إلغاء</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        
        // إضافة النافذة المنبثقة إلى الصفحة
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        
        // إضافة أحداث النافذة المنبثقة
        const modal = document.getElementById('addBookModal');
        const closeModal = modal.querySelector('.close-modal');
        const closeModalBtn = modal.querySelector('.close-modal-btn');
        
        modal.style.display = 'flex';
        
        closeModal.addEventListener('click', () => modal.remove());
        closeModalBtn.addEventListener('click', () => modal.remove());
        
        window.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
        
        // إرسال النموذج
        const form = document.getElementById('addBookForm');
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.addNewBook();
            modal.remove();
        });
    }

    async addNewBook() {
        const bookData = {
            title: document.getElementById('bookTitle').value,
            author: document.getElementById('bookAuthor').value,
            description: document.getElementById('bookDescription').value,
            price: parseFloat(document.getElementById('bookPrice').value),
            originalPrice: document.getElementById('bookOriginalPrice').value ? 
                parseFloat(document.getElementById('bookOriginalPrice').value) : null,
            category: document.getElementById('bookCategory').value,
            stock: parseInt(document.getElementById('bookStock').value),
            rating: parseFloat(document.getElementById('bookRating').value),
            publishedYear: parseInt(document.getElementById('bookPublishedYear').value),
            featured: document.getElementById('bookFeatured').checked,
            image: 'default-book'
        };
        
        try {
            await bookStoreDB.addBook(bookData);
            this.showNotification('تمت إضافة الكتاب بنجاح', 'success');
            this.loadBooksTable();
            this.loadDashboardData();
        } catch (error) {
            console.error('خطأ في إضافة الكتاب:', error);
            this.showNotification('حدث خطأ في إضافة الكتاب', 'error');
        }
    }

    async editBook(bookId) {
        // تنفيذ منطق تعديل الكتاب
        this.showNotification('ميزة التعديل قيد التطوير', 'info');
    }

    async deleteBook(bookId) {
        if (!confirm('هل أنت متأكد من حذف هذا الكتاب؟')) return;
        
        try {
            await bookStoreDB.deleteBook(parseInt(bookId));
            this.showNotification('تم حذف الكتاب بنجاح', 'success');
            this.loadBooksTable();
            this.loadDashboardData();
        } catch (error) {
            console.error('خطأ في حذف الكتاب:', error);
            this.showNotification('حدث خطأ في حذف الكتاب', 'error');
        }
    }

    async updateOrderStatus(orderId, status) {
        try {
            await bookStoreDB.updateOrderStatus(parseInt(orderId), status);
            this.showNotification('تم تحديث حالة الطلب بنجاح', 'success');
            this.loadOrdersTable();
        } catch (error) {
            console.error('خطأ في تحديث حالة الطلب:', error);
            this.showNotification('حدث خطأ في تحديث حالة الطلب', 'error');
        }
    }

    async deleteUser(userId) {
        if (!confirm('هل أنت متأكد من حذف هذا المستخدم؟')) return;
        
        try {
            // لا يمكن حذف المسؤولين
            const transaction = bookStoreDB.db.transaction(['users'], 'readwrite');
            const store = transaction.objectStore('users');
            const getRequest = store.get(parseInt(userId));
            
            getRequest.onsuccess = () => {
                const user = getRequest.result;
                if (user.role === 'admin') {
                    this.showNotification('لا يمكن حذف حساب مسؤول', 'error');
                    return;
                }
                
                const deleteRequest = store.delete(parseInt(userId));
                deleteRequest.onsuccess = () => {
                    this.showNotification('تم حذف المستخدم بنجاح', 'success');
                    this.loadUsersTable();
                };
            };
            
        } catch (error) {
            console.error('خطأ في حذف المستخدم:', error);
            this.showNotification('حدث خطأ في حذف المستخدم', 'error');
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

// تشغيل لوحة التحكم عند تحميل الصفحة
if (window.location.pathname.includes('admin.html')) {
    document.addEventListener('DOMContentLoaded', () => {
        window.adminPanel = new AdminPanel();
    });
}