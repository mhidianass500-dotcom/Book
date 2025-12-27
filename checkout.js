// صفحة الدفع والتأكيد
class CheckoutPage {
    constructor() {
        this.currentUser = null;
        this.cartItems = [];
        this.orderData = {};
        this.initializeCheckout();
    }

    async initializeCheckout() {
        // التحقق من تسجيل الدخول
        await this.checkUserAccess();
        
        // تحميل عربة التسوق
        await this.loadCart();
        
        // تهيئة واجهة المستخدم
        this.initUI();
        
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

    async loadCart() {
        try {
            this.cartItems = await bookStoreDB.getCart(this.currentUser.id);
            
            if (this.cartItems.length === 0) {
                window.location.href = 'cart.html';
                return;
            }
            
        } catch (error) {
            console.error('خطأ في تحميل عربة التسوق:', error);
        }
    }

    initUI() {
        // تهيئة عناصر الواجهة
        this.elements = {
            checkoutForm: document.getElementById('checkoutForm'),
            orderSummary: document.getElementById('orderSummary'),
            paymentMethods: document.querySelectorAll('input[name="paymentMethod"]'),
            placeOrderBtn: document.getElementById('placeOrderBtn'),
            backToCartBtn: document.getElementById('backToCartBtn')
        };
        
        // تحديث ملخص الطلب
        this.updateOrderSummary();
    }

    updateOrderSummary() {
        const container = this.elements.orderSummary;
        const subtotal = this.cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const shipping = subtotal > 100 ? 0 : 15;
        const tax = subtotal * 0.15;
        const total = subtotal + shipping + tax;
        
        container.innerHTML = '';
        
        // إضافة العناصر
        this.cartItems.forEach(item => {
            const itemElement = document.createElement('div');
            itemElement.className = 'order-summary-item';
            itemElement.innerHTML = `
                <span>${item.title} × ${item.quantity}</span>
                <span>${item.price * item.quantity} ر.س</span>
            `;
            container.appendChild(itemElement);
        });
        
        // إضافة التكاليف
        const costsElement = document.createElement('div');
        costsElement.className = 'order-summary-costs';
        costsElement.innerHTML = `
            <div class="cost-row">
                <span>المجموع الفرعي</span>
                <span>${subtotal} ر.س</span>
            </div>
            <div class="cost-row">
                <span>الشحن</span>
                <span>${shipping} ر.س</span>
            </div>
            <div class="cost-row">
                <span>الضريبة (15%)</span>
                <span>${tax.toFixed(2)} ر.س</span>
            </div>
            <div class="cost-row total">
                <span>الإجمالي</span>
                <span>${total.toFixed(2)} ر.س</span>
            </div>
        `;
        container.appendChild(costsElement);
        
        // حفظ بيانات الطلب
        this.orderData = {
            items: this.cartItems,
            subtotal,
            shipping,
            tax,
            total
        };
    }

    addEventListeners() {
        // زر العودة للسلة
        this.elements.backToCartBtn.addEventListener('click', () => {
            window.location.href = 'cart.html';
        });
        
        // زر تأكيد الطلب
        this.elements.placeOrderBtn.addEventListener('click', (e) => {
            e.preventDefault();
            this.handlePlaceOrder();
        });
        
        // إظهار/إخفاء تفاصيل البطاقة الائتمانية
        this.elements.paymentMethods.forEach(method => {
            method.addEventListener('change', (e) => {
                this.toggleCardDetails(e.target.value === 'creditCard');
            });
        });
        
        // التحقق من صحة النموذج
        this.elements.checkoutForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handlePlaceOrder();
        });
    }

    toggleCardDetails(show) {
        const cardDetails = document.getElementById('cardDetails');
        if (cardDetails) {
            cardDetails.style.display = show ? 'block' : 'none';
            
            if (show) {
                // جعل الحقول مطلوبة
                cardDetails.querySelectorAll('input').forEach(input => {
                    input.required = true;
                });
            } else {
                // إزالة الشرطية من الحقول
                cardDetails.querySelectorAll('input').forEach(input => {
                    input.required = false;
                });
            }
        }
    }

    async handlePlaceOrder() {
        // جمع بيانات النموذج
        const formData = new FormData(this.elements.checkoutForm);
        const formValues = Object.fromEntries(formData.entries());
        
        // التحقق من صحة البيانات
        if (!this.validateFormData(formValues)) {
            this.showNotification('يرجى ملء جميع الحقول المطلوبة بشكل صحيح', 'error');
            return;
        }
        
        // إنشاء بيانات الطلب
        const orderData = {
            userId: this.currentUser.id,
            customerName: formValues.fullName,
            customerEmail: formValues.email,
            customerPhone: formValues.phone,
            shippingAddress: {
                street: formValues.address,
                city: formValues.city,
                country: formValues.country,
                postalCode: formValues.postalCode
            },
            paymentMethod: formValues.paymentMethod,
            ...this.orderData,
            status: 'pending'
        };
        
        // إضافة تفاصيل البطاقة إذا كانت الدفع بالبطاقة
        if (formValues.paymentMethod === 'creditCard') {
            orderData.cardDetails = {
                lastFour: formValues.cardNumber.slice(-4),
                expiry: formValues.expiryDate
            };
        }
        
        try {
            // إنشاء الطلب
            const orderId = await bookStoreDB.createOrder(orderData);
            
            // تفريغ عربة التسوق
            await bookStoreDB.clearCart(this.currentUser.id);
            
            // إظهار تأكيد الطلب
            this.showOrderConfirmation(orderId, orderData);
            
        } catch (error) {
            console.error('خطأ في إنشاء الطلب:', error);
            this.showNotification('حدث خطأ في تأكيد الطلب', 'error');
        }
    }

    validateFormData(data) {
        // التحقق من الحقول المطلوبة
        const requiredFields = ['fullName', 'email', 'phone', 'address', 'city', 'country', 'paymentMethod'];
        
        for (const field of requiredFields) {
            if (!data[field] || data[field].trim() === '') {
                return false;
            }
        }
        
        // التحقق من صحة البريد الإلكتروني
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(data.email)) {
            return false;
        }
        
        // التحقق من صحة الهاتف
        const phoneRegex = /^[0-9]{10,15}$/;
        if (!phoneRegex.test(data.phone.replace(/\D/g, ''))) {
            return false;
        }
        
        // التحقق من تفاصيل البطاقة إذا كانت الدفع بالبطاقة
        if (data.paymentMethod === 'creditCard') {
            const cardRegex = /^[0-9]{16}$/;
            const expiryRegex = /^(0[1-9]|1[0-2])\/[0-9]{2}$/;
            const cvvRegex = /^[0-9]{3,4}$/;
            
            if (!cardRegex.test(data.cardNumber.replace(/\D/g, '')) ||
                !expiryRegex.test(data.expiryDate) ||
                !cvvRegex.test(data.cvv)) {
                return false;
            }
        }
        
        return true;
    }

    showOrderConfirmation(orderId, orderData) {
        // إخفاء النموذج
        this.elements.checkoutForm.style.display = 'none';
        this.elements.placeOrderBtn.style.display = 'none';
        this.elements.backToCartBtn.style.display = 'none';
        
        // إظهار تأكيد الطلب
        const confirmationHTML = `
            <div class="order-confirmation">
                <div class="confirmation-icon">
                    <i class="fas fa-check-circle"></i>
                </div>
                <h2>شكراً لك على طلبك!</h2>
                <p class="confirmation-message">
                    تم استلام طلبك بنجاح وسيتم تجهيزه قريباً.
                </p>
                
                <div class="order-details">
                    <div class="detail-row">
                        <span>رقم الطلب:</span>
                        <span>#${orderId}</span>
                    </div>
                    <div class="detail-row">
                        <span>التاريخ:</span>
                        <span>${new Date().toLocaleDateString('ar-SA')}</span>
                    </div>
                    <div class="detail-row">
                        <span>طريقة الدفع:</span>
                        <span>${this.getPaymentMethodText(orderData.paymentMethod)}</span>
                    </div>
                    <div class="detail-row">
                        <span>المبلغ الإجمالي:</span>
                        <span>${orderData.total.toFixed(2)} ر.س</span>
                    </div>
                </div>
                
                <div class="shipping-info">
                    <h3>عنوان الشحن</h3>
                    <p>${orderData.customerName}</p>
                    <p>${orderData.shippingAddress.street}</p>
                    <p>${orderData.shippingAddress.city}, ${orderData.shippingAddress.country}</p>
                    <p>${orderData.shippingAddress.postalCode}</p>
                </div>
                
                <div class="confirmation-actions">
                    <button id="printReceiptBtn" class="btn btn-secondary">
                        <i class="fas fa-print"></i> طباعة الإيصال
                    </button>
                    <button id="continueShoppingBtn" class="btn btn-primary">
                        <i class="fas fa-shopping-cart"></i> مواصلة التسوق
                    </button>
                </div>
                
                <p class="order-note">
                    سيتم إرسال تأكيد بالبريد الإلكتروني إلى ${orderData.customerEmail}
                </p>
            </div>
        `;
        
        const main = document.querySelector('main');
        main.insertAdjacentHTML('beforeend', confirmationHTML);
        
        // إضافة أحداث للأزرار الجديدة
        document.getElementById('printReceiptBtn').addEventListener('click', () => {
            window.print();
        });
        
        document.getElementById('continueShoppingBtn').addEventListener('click', () => {
            window.location.href = 'index.html';
        });
    }

    getPaymentMethodText(method) {
        const methods = {
            'creditCard': 'بطاقة ائتمانية',
            'cash': 'الدفع عند الاستلام',
            'bankTransfer': 'تحويل بنكي'
        };
        return methods[method] || method;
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

// تشغيل صفحة الدفع عند تحميل الصفحة
if (window.location.pathname.includes('checkout.html')) {
    document.addEventListener('DOMContentLoaded', () => {
        window.checkoutPage = new CheckoutPage();
    });
}