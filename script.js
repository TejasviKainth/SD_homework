// Global Variables
let cart = [];
let products = [];
let categories = [];
let isCartOpen = false;
const API_BASE_URL = 'http://localhost:3000/api';

// Razorpay configuration
const RAZORPAY_KEY_ID = 'rzp_test_1DP5mmOlF5G5ag'; // Replace with your actual key

// DOM Elements
const cartCount = document.getElementById('cartCount');
const cartSidebar = document.getElementById('cartSidebar');
const cartOverlay = document.getElementById('cartOverlay');
const cartItems = document.getElementById('cartItems');
const cartEmpty = document.getElementById('cartEmpty');
const cartFooter = document.getElementById('cartFooter');
const cartSubtotal = document.getElementById('cartSubtotal');
const cartTotal = document.getElementById('cartTotal');
const categoryGrid = document.getElementById('categoryGrid');
const productGrid = document.getElementById('productGrid');
const searchInput = document.getElementById('searchInput');
const searchSuggestions = document.getElementById('searchSuggestions');
const filterTabs = document.querySelectorAll('.filter-tab');
const checkoutModal = document.getElementById('checkoutModal');
const successModal = document.getElementById('successModal');
const loadingOverlay = document.getElementById('loadingOverlay');

// Utility Functions
function showLoading() {
    loadingOverlay.classList.add('active');
}

function hideLoading() {
    loadingOverlay.classList.remove('active');
}

function formatPrice(price) {
    return `₹${price}`;
}

function generateId() {
    return Math.random().toString(36).substr(2, 9);
}

// API Functions
async function fetchCategories() {
    try {
        const response = await fetch(`${API_BASE_URL}/categories`);
        const data = await response.json();
        categories = data;
        renderCategories();
    } catch (error) {
        console.error('Error fetching categories:', error);
        // Fallback categories
        categories = [
            { name: 'Fruits & Vegetables', icon: '🥬', slug: 'fruits' },
            { name: 'Dairy & Bakery', icon: '🥛', slug: 'dairy' },
            { name: 'Snacks & Beverages', icon: '🍿', slug: 'snacks' },
            { name: 'Personal Care', icon: '🧴', slug: 'personal-care' },
            { name: 'Home & Kitchen', icon: '🏠', slug: 'home-kitchen' },
            { name: 'Baby Care', icon: '👶', slug: 'baby-care' }
        ];
        renderCategories();
    }
}

async function fetchProducts(category = 'all', search = '') {
    try {
        showLoading();
        let url = `${API_BASE_URL}/products?category=${category}`;
        if (search) {
            url += `&search=${encodeURIComponent(search)}`;
        }
        
        const response = await fetch(url);
        const data = await response.json();
        products = data;
        renderProducts();
    } catch (error) {
        console.error('Error fetching products:', error);
        // Fallback products
        products = [
            {
                _id: '1',
                name: 'Fresh Bananas',
                description: 'Fresh yellow bananas, rich in potassium',
                price: 40,
                originalPrice: 50,
                category: 'fruits',
                image: '🍌',
                inStock: true,
                discount: 20
            },
            {
                _id: '2',
                name: 'Red Apples',
                description: 'Crispy red apples, perfect for snacking',
                price: 120,
                originalPrice: 140,
                category: 'fruits',
                image: '🍎',
                inStock: true,
                discount: 14
            },
            {
                _id: '3',
                name: 'Fresh Milk',
                description: 'Full cream fresh milk, 500ml',
                price: 30,
                category: 'dairy',
                image: '🥛',
                inStock: true
            },
            {
                _id: '4',
                name: 'White Bread',
                description: 'Soft white bread, perfect for breakfast',
                price: 35,
                category: 'dairy',
                image: '🍞',
                inStock: true
            },
            {
                _id: '5',
                name: 'Potato Chips',
                description: 'Crispy salted potato chips, 50g',
                price: 20,
                category: 'snacks',
                image: '🍟',
                inStock: true
            },
            {
                _id: '6',
                name: 'Fresh Carrots',
                description: 'Orange carrots, rich in vitamin A',
                price: 60,
                category: 'vegetables',
                image: '🥕',
                inStock: true
            }
        ];
        renderProducts();
    } finally {
        hideLoading();
    }
}

async function fetchSearchSuggestions(query) {
    try {
        const response = await fetch(`${API_BASE_URL}/search-suggestions?q=${encodeURIComponent(query)}`);
        const suggestions = await response.json();
        renderSearchSuggestions(suggestions);
    } catch (error) {
        console.error('Error fetching search suggestions:', error);
    }
}

async function createRazorpayOrder(amount) {
    try {
        const response = await fetch(`${API_BASE_URL}/create-order`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ amount }),
        });
        return await response.json();
    } catch (error) {
        console.error('Error creating Razorpay order:', error);
        throw error;
    }
}

async function verifyPayment(paymentData) {
    try {
        const response = await fetch(`${API_BASE_URL}/verify-payment`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(paymentData),
        });
        return await response.json();
    } catch (error) {
        console.error('Error verifying payment:', error);
        throw error;
    }
}

// Render Functions
function renderCategories() {
    if (!categoryGrid) return;
    
    categoryGrid.innerHTML = categories.map(category => `
        <div class="category-card" onclick="filterByCategory('${category.slug || category.name.toLowerCase()}')">
            <span class="category-icon">${category.icon}</span>
            <span class="category-name">${category.name}</span>
        </div>
    `).join('');
}

function renderProducts() {
    if (!productGrid) return;
    
    if (products.length === 0) {
        productGrid.innerHTML = `
            <div class="no-products">
                <i class="fas fa-search"></i>
                <p>No products found</p>
                <span>Try searching for something else</span>
            </div>
        `;
        return;
    }
    
    productGrid.innerHTML = products.map(product => {
        const discountPercentage = product.originalPrice 
            ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
            : 0;
            
        return `
            <div class="product-card" data-product-id="${product._id}">
                ${discountPercentage > 0 ? `<div class="discount-badge">${discountPercentage}% OFF</div>` : ''}
                <div class="product-image">${product.image}</div>
                <div class="product-info">
                    <h3 class="product-name">${product.name}</h3>
                    <p class="product-description">${product.description}</p>
                    <div class="product-footer">
                        <div class="price-container">
                            <span class="product-price">${formatPrice(product.price)}</span>
                            ${product.originalPrice ? `<span class="original-price">${formatPrice(product.originalPrice)}</span>` : ''}
                        </div>
                        <button class="add-to-cart-btn" onclick="addToCart('${product._id}')">
                            <i class="fas fa-plus"></i>
                            Add
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function renderCart() {
    if (cart.length === 0) {
        cartEmpty.style.display = 'flex';
        cartItems.innerHTML = '';
        cartFooter.style.display = 'none';
        updateCartUI();
        return;
    }
    
    cartEmpty.style.display = 'none';
    cartFooter.style.display = 'block';
    
    cartItems.innerHTML = cart.map(item => `
        <div class="cart-item" data-item-id="${item.id}">
            <div class="cart-item-image">${item.image}</div>
            <div class="cart-item-info">
                <div class="cart-item-name">${item.name}</div>
                <div class="cart-item-price">${formatPrice(item.price)}</div>
            </div>
            <div class="quantity-controls">
                <button class="qty-btn" onclick="updateQuantity('${item.id}', ${item.quantity - 1})">
                    <i class="fas fa-minus"></i>
                </button>
                <span class="qty-display">${item.quantity}</span>
                <button class="qty-btn" onclick="updateQuantity('${item.id}', ${item.quantity + 1})">
                    <i class="fas fa-plus"></i>
                </button>
            </div>
        </div>
    `).join('');
    
    updateCartUI();
}

function renderSearchSuggestions(suggestions) {
    if (!searchSuggestions) return;
    
    if (suggestions.length === 0) {
        searchSuggestions.style.display = 'none';
        return;
    }
    
    searchSuggestions.innerHTML = suggestions.map(suggestion => `
        <div class="suggestion-item" onclick="selectSuggestion('${suggestion}')">${suggestion}</div>
    `).join('');
    
    searchSuggestions.style.display = 'block';
}

// Cart Functions
function addToCart(productId) {
    const product = products.find(p => p._id === productId);
    if (!product) return;
    
    const existingItem = cart.find(item => item.productId === productId);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            id: generateId(),
            productId: productId,
            name: product.name,
            price: product.price,
            image: product.image,
            quantity: 1
        });
    }
    
    renderCart();
    animateCartButton();
    
    // Show success animation
    const productCard = document.querySelector(`[data-product-id="${productId}"]`);
    if (productCard) {
        productCard.style.transform = 'scale(1.05)';
        setTimeout(() => {
            productCard.style.transform = '';
        }, 200);
    }
}

function updateQuantity(itemId, newQuantity) {
    if (newQuantity <= 0) {
        cart = cart.filter(item => item.id !== itemId);
    } else {
        const item = cart.find(item => item.id === itemId);
        if (item) {
            item.quantity = newQuantity;
        }
    }
    
    renderCart();
}

function calculateCartTotal() {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
}

function updateCartUI() {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    const totalAmount = calculateCartTotal();
    
    cartCount.textContent = totalItems;
    cartSubtotal.textContent = formatPrice(totalAmount);
    cartTotal.textContent = formatPrice(totalAmount);
    
    // Update cart button text
    const cartBtn = document.querySelector('.cart-btn span:last-child');
    if (cartBtn) {
        cartBtn.textContent = formatPrice(totalAmount);
    }
    
    // Animate cart count
    if (totalItems > 0) {
        cartCount.style.transform = 'scale(1.2)';
        setTimeout(() => {
            cartCount.style.transform = '';
        }, 200);
    }
}

function animateCartButton() {
    const cartBtn = document.querySelector('.cart-btn');
    cartBtn.style.transform = 'scale(1.1)';
    setTimeout(() => {
        cartBtn.style.transform = '';
    }, 200);
}

// UI Functions
function toggleCart() {
    if (isCartOpen) {
        closeCart();
    } else {
        openCart();
    }
}

function openCart() {
    cartOverlay.classList.add('active');
    cartSidebar.classList.add('active');
    isCartOpen = true;
    document.body.style.overflow = 'hidden';
}

function closeCart() {
    cartOverlay.classList.remove('active');
    cartSidebar.classList.remove('active');
    isCartOpen = false;
    document.body.style.overflow = '';
}

function filterByCategory(category) {
    // Update active filter tab
    filterTabs.forEach(tab => {
        tab.classList.remove('active');
        if (tab.dataset.category === category) {
            tab.classList.add('active');
        }
    });
    
    fetchProducts(category);
}

function proceedToCheckout() {
    if (cart.length === 0) return;
    
    closeCart();
    openCheckoutModal();
}

function openCheckoutModal() {
    checkoutModal.classList.add('active');
    document.body.style.overflow = 'hidden';
    
    // Populate checkout items
    const checkoutItems = document.getElementById('checkoutItems');
    const checkoutTotal = document.getElementById('checkoutTotal');
    
    checkoutItems.innerHTML = cart.map(item => `
        <div class="checkout-item">
            <span>${item.name} x ${item.quantity}</span>
            <span>${formatPrice(item.price * item.quantity)}</span>
        </div>
    `).join('');
    
    checkoutTotal.textContent = formatPrice(calculateCartTotal());
}

function closeCheckoutModal() {
    checkoutModal.classList.remove('active');
    document.body.style.overflow = '';
}

function openSuccessModal(orderId) {
    successModal.classList.add('active');
    document.getElementById('orderIdDisplay').textContent = orderId;
    document.body.style.overflow = 'hidden';
}

function closeSuccessModal() {
    successModal.classList.remove('active');
    document.body.style.overflow = '';
    
    // Clear cart
    cart = [];
    renderCart();
}

function selectSuggestion(suggestion) {
    searchInput.value = suggestion;
    searchSuggestions.style.display = 'none';
    performSearch(suggestion);
}

function performSearch(query) {
    fetchProducts('all', query);
}

// Payment Functions
async function processPayment(orderData) {
    try {
        showLoading();
        
        // Create Razorpay order
        const razorpayOrder = await createRazorpayOrder(orderData.total);
        
        const options = {
            key: RAZORPAY_KEY_ID,
            amount: razorpayOrder.amount,
            currency: razorpayOrder.currency,
            name: 'QuickMart',
            description: 'Quick grocery delivery',
            order_id: razorpayOrder.id,
            handler: async function (response) {
                try {
                    // Verify payment
                    const verificationData = {
                        razorpay_order_id: response.razorpay_order_id,
                        razorpay_payment_id: response.razorpay_payment_id,
                        razorpay_signature: response.razorpay_signature,
                        orderData: orderData
                    };
                    
                    const verificationResult = await verifyPayment(verificationData);
                    
                    if (verificationResult.success) {
                        hideLoading();
                        closeCheckoutModal();
                        openSuccessModal(verificationResult.orderId);
                    } else {
                        throw new Error('Payment verification failed');
                    }
                } catch (error) {
                    hideLoading();
                    alert('Payment verification failed. Please try again.');
                    console.error('Payment verification error:', error);
                }
            },
            prefill: {
                name: orderData.customer.name,
                email: orderData.customer.email,
                contact: orderData.customer.phone
            },
            theme: {
                color: '#f8312f'
            },
            modal: {
                ondismiss: function() {
                    hideLoading();
                }
            }
        };
        
        const rzp = new Razorpay(options);
        rzp.open();
        
    } catch (error) {
        hideLoading();
        alert('Payment initialization failed. Please try again.');
        console.error('Payment error:', error);
    }
}

// Event Listeners
document.addEventListener('DOMContentLoaded', function() {
    // Initialize app
    fetchCategories();
    fetchProducts();
    
    // Search functionality
    let searchTimeout;
    searchInput.addEventListener('input', function() {
        const query = this.value.trim();
        
        clearTimeout(searchTimeout);
        
        if (query.length >= 2) {
            searchTimeout = setTimeout(() => {
                fetchSearchSuggestions(query);
            }, 300);
        } else {
            searchSuggestions.style.display = 'none';
        }
    });
    
    searchInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            const query = this.value.trim();
            if (query) {
                searchSuggestions.style.display = 'none';
                performSearch(query);
            }
        }
    });
    
    // Hide suggestions when clicking outside
    document.addEventListener('click', function(e) {
        if (!searchInput.contains(e.target) && !searchSuggestions.contains(e.target)) {
            searchSuggestions.style.display = 'none';
        }
    });
    
    // Filter tabs
    filterTabs.forEach(tab => {
        tab.addEventListener('click', function() {
            const category = this.dataset.category;
            filterByCategory(category);
        });
    });
    
    // Checkout form
    const checkoutForm = document.getElementById('checkoutForm');
    checkoutForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        if (cart.length === 0) {
            alert('Your cart is empty');
            return;
        }
        
        const formData = new FormData(this);
        const orderData = {
            customer: {
                name: document.getElementById('customerName').value,
                email: document.getElementById('customerEmail').value,
                phone: document.getElementById('customerPhone').value,
                address: document.getElementById('customerAddress').value
            },
            items: cart.map(item => ({
                productId: item.productId,
                name: item.name,
                price: item.price,
                quantity: item.quantity,
                image: item.image
            })),
            subtotal: calculateCartTotal(),
            deliveryFee: 0,
            total: calculateCartTotal()
        };
        
        // Validate form
        if (!orderData.customer.name || !orderData.customer.email || 
            !orderData.customer.phone || !orderData.customer.address) {
            alert('Please fill in all required fields');
            return;
        }
        
        // Process payment
        processPayment(orderData);
    });
    
    // Keyboard shortcuts
    document.addEventListener('keydown', function(e) {
        // Escape key closes modals
        if (e.key === 'Escape') {
            if (checkoutModal.classList.contains('active')) {
                closeCheckoutModal();
            } else if (successModal.classList.contains('active')) {
                closeSuccessModal();
            } else if (isCartOpen) {
                closeCart();
            }
        }
        
        // Ctrl/Cmd + K opens search
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            searchInput.focus();
        }
    });
    
    // Smooth scrolling for navigation
    const navLinks = document.querySelectorAll('a[href^="#"]');
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            const targetSection = document.querySelector(targetId);
            if (targetSection) {
                targetSection.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
    
    // Intersection Observer for animations
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-in');
            }
        });
    }, observerOptions);
    
    // Observe elements for animation
    const animateElements = document.querySelectorAll('.product-card, .category-card, .hero-title, .hero-subtitle, .delivery-promise');
    animateElements.forEach(el => observer.observe(el));
});

// Additional utility functions
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function throttle(func, limit) {
    let inThrottle;
    return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

// Error handling
window.addEventListener('error', function(e) {
    console.error('Global error:', e.error);
    // You can add error reporting here
});

window.addEventListener('unhandledrejection', function(e) {
    console.error('Unhandled promise rejection:', e.reason);
    // You can add error reporting here
});

// Service worker registration (optional)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', function() {
        navigator.serviceWorker.register('/sw.js')
            .then(function(registration) {
                console.log('ServiceWorker registration successful');
            })
            .catch(function(err) {
                console.log('ServiceWorker registration failed');
            });
    });
}

// Export functions for testing (if needed)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        addToCart,
        updateQuantity,
        calculateCartTotal,
        formatPrice
    };
}