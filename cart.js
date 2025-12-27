// صفحة عربة التسوق
class ShoppingCart {
    constructor() {
        this.currentUser = null;
        this.cartItems = [];
        this.initializeCart();
    }

    async initializeCart() {
        // التحقق من تسجيل الدخول
        await this.checkUserAccess();
        
        // تهيئة واجهة المستخدم
        this.initUI();
        
        // تحميل عربة التسوق
        await this.loadCart();
        
        // إضافة مستمعي الأحداث
        this.addEventListeners();
    }

    async checkUserAccess() {
        const savedUser = localStorage.getItem('currentUser');
        if (!savedUser) {
            window.location.href = 'index.html';
            return;
        }
        
        this.currentUser = JSON.parse(savedUser);
    }

    initUI() {
        // تهيئة عناصر الواجهة
        this.elements = {
            cartItemsContainer: document.getElementById('cartItems'),
            cartSummary: document.getElementById('cartSummary'),
            emptyCartMessage: document.getElementById('emptyCartMessage'),
            checkoutBtn: document.getElementById('checkoutBtn'),
            continueShoppingBtn: document.getElementById('continueShoppingBtn'),
            clearCartBtn: document.getElementById('clearCartBtn')
        };
    }

    async loadCart() {
        try {
            this.cartItems = await bookStoreDB.getCart(this.currentUser.id);
            this.updateCartDisplay();
        } catch (error) {
            console.error('خطأ في تحميل عربة التسوق:', error);
        }
    }

    updateCartDisplay() {
        if (this.cartItems.length === 0) {
            this.elements.emptyCartMessage.style.display = 'block';
            this.elements.cartItemsContainer.style.display = 'none';
            this.elements.cartSummary.style.display = 'none';
            return;
        }
        
        this.elements.emptyCartMessage.style.display = 'none';
        this.elements.cartItemsContainer.style.display = 'block';
        this.elements.cartSummary.style.display = 'block';
        
        // تحديث العناصر
        this.updateCartItems();
        this.updateCartSummary();
    }

    updateCartItems() {
        const container = this.elements.cartItemsContainer;
        container.innerHTML = '';
        
        this.cartItems.forEach(item => {
            const cartItem = this.createCartItemElement(item);
            container.appendChild(cartItem);
        });
    }

    createCartItemElement(item) {
        const element = document.createElement('div');
        element.className = 'cart-item';
        element.dataset.id = item.id;
        
        element.innerHTML = `
            <div class="cart-item-image">
                <i class="fas fa-book"></i>
            </div>
            <div class="cart-item-details">
                <h3 class="cart-item-title">${item.title}</h3>
                <p class="cart-item-price">${item.price} ر.س للنسخة</p>
                <div class="cart-item-quantity">
                    <button class="quantity-btn decrease" data-id="${item.id}">-</button>
                    <input type="number" class="quantity-input" value="${item.quantity}" min="1" data-id="${item.id}">
                    <button class="quantity-btn increase" data-id="${item.id}">+</button>
                </div>
            </div>
            <div class="cart-item-subtotal">
                <span class="subtotal">${item.price * item.quantity} ر.س</span>
                <button class="remove-item" data-id="${item.id}">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        
        return element;
    }

    updateCartSummary() {
        const subtotal = this.cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const shipping = subtotal > 100 ? 0 : 15;
        const tax = subtotal * 0.15;
        const total = subtotal + shipping + tax;
        
        document.getElementById('subtotal').textContent = subtotal + ' ر.س';
        document.getElementById('shipping').textContent = shipping + ' ر.س';
        document.getElementById('tax').textContent = tax.toFixed(2) + ' ر.س';
        document.getElementById('total').textContent = total.toFixed(2) + ' ر.س';
        
        // عرض رسوم الشحن المجانية
        const freeShippingNote = document.querySelector('.free-shipping-note');
        if (subtotal < 100) {
            const remaining = 100 - subtotal;
            freeShippingNote.textContent = `أنفق ${remaining} ر.س إضافية للحصول على شحن مجاني`;
            freeShippingNote.style.display = 'block';
        } else {
            freeShippingNote.style.display = 'none';
        }
    }

    addEventListeners() {
        // زر متابعة التسوق
        this.elements.continueShoppingBtn.addEventListener('click', () => {
            window.location.href = 'index.html';
        });
        
        // زر الدفع
        this.elements.checkoutBtn.addEventListener('click', () => {
            window.location.href = 'checkout.html';
        });
        
        // تفريغ السلة
        this.elements.clearCartBtn.addEventListener('click', () => {
            this.clearCart();
        });
        
        // الأحداث التفاعلية للعناصر (تتم إضافتها ديناميكياً)
        this.delegateEvents();
    }

    delegateEvents() {
        // استخدام تفويض الأحداث للعناصر الديناميكية
        document.addEventListener('click', async (e) => {
            // زيادة الكمية
            if (e.target.classList.contains('increase')) {
                const itemId = parseInt(e.target.dataset.id);
                await this.updateQuantity(itemId, 1);
            }
            
            // تقليل الكمية
            if (e.target.classList.contains('decrease')) {
                const itemId = parseInt(e.target.dataset.id);
                await this.updateQuantity(itemId, -1);
            }
            
            // إزالة العنصر
            if (e.target.classList.contains('remove-item') || 
                e.target.closest('.remove-item')) {
                const itemId = parseInt(e.target.dataset.id || e.target.closest('.remove-item').dataset.id);
                await this.removeItem(itemId);
            }
        });
        
        // تحديث الكمية يدوياً
        document.addEventListener('change', async (e) => {
            if (e.target.classList.contains('quantity-input')) {
                const itemId = parseInt(e.target.dataset.id);
                const newQuantity = parseInt(e.target.value);
                
                if (newQuantity > 0) {
                    await this.setQuantity(itemId, newQuantity);
                } else {
                    e.target.value = 1;
                }
            }
        });
    }

    async updateQuantity(itemId, change) {
        const item = this.cartItems.find(item => item.id === itemId);
        if (!item) return;
        
        const newQuantity = item.quantity + change;
        
        if (newQuantity < 1) {
            await this.removeItem(itemId);
        } else {
            await this.setQuantity(itemId, newQuantity);
        }
    }

    async setQuantity(itemId, quantity) {
        try {
            await bookStoreDB.updateCartItem(itemId, { quantity });
            
            // تحديث العرض المحلي
            const itemIndex = this.cartItems.findIndex(item => item.id === itemId);
            if (itemIndex !== -1) {
                this.cartItems[itemIndex].quantity = quantity;
            }
            
            this.updateCartDisplay();
            this.showNotification('تم تحديث الكمية', 'success');
            
        } catch (error) {
            console.error('خطأ في تحديث الكمية:', error);
            this.showNotification('حدث خطأ في تحديث الكمية', 'error');
        }
    }

    async removeItem(itemId) {
        if (!confirm('هل تريد إزالة هذا الكتاب من السلة؟')) return;
        
        try {
            await bookStoreDB.removeFromCart(itemId);
            
            // تحديث العرض المحلي
            this.cartItems = this.cartItems.filter(item => item.id !== itemId);
            
            this.updateCartDisplay();
            this.showNotification('تمت إزالة الكتاب من السلة', 'success');
            
        } catch (error) {
            console.error('خطأ في إزالة العنصر:', error);
            this.showNotification('حدث خطأ في إزالة الكتاب', 'error');
        }
    }

    async clearCart() {
        if (!confirm('هل تريد تفريغ السلة بالكامل؟')) return;
        
        try {
            await bookStoreDB.clearCart(this.currentUser.id);
            this.cartItems = [];
            this.updateCartDisplay();
            this.showNotification('تم تفريغ السلة', 'success');
            
        } catch (error) {
            console.error('خطأ في تفريغ السلة:', error);
            this.showNotification('حدث خطأ في تفريغ السلة', 'error');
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

// تشغيل عربة التسوق عند تحميل الصفحة
if (window.location.pathname.includes('cart.html')) {
    document.addEventListener('DOMContentLoaded', () => {
        window.shoppingCart = new ShoppingCart();
    });
}