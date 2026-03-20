// 1. سلة التسوق من localStorage
let cart = JSON.parse(localStorage.getItem("cart")) || [];

// -----------------------------------------
// ربط السلة بحساب المستخدم في Firestore
// -----------------------------------------

async function loadUserCart(userId) {
  if (!userId) return;
  try {
    const cartRef = db.collection("carts").doc(userId);
    const cartDoc = await cartRef.get();
    if (cartDoc.exists) {
      cart = cartDoc.data().items || [];
    } else {
      const localCart = JSON.parse(localStorage.getItem("cart")) || [];
      if (localCart.length > 0) {
        await cartRef.set({
          items: localCart,
          updatedAt: new Date().toISOString(),
        });
        cart = localCart;
      }
    }
    updateCartCount();
  } catch (error) {
    console.error("خطأ في تحميل السلة:", error);
  }
}

async function saveUserCart(userId) {
  if (!userId) return;
  try {
    const cartRef = db.collection("carts").doc(userId);
    await cartRef.set({
      items: cart,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("خطأ في حفظ السلة:", error);
  }
}

// -----------------------------------------
// 2. وظائف المنتجات
// -----------------------------------------

function displayProducts(filterData = null) {
  const productsGrid = document.getElementById("productsGrid");
  if (!productsGrid) return;

  productsGrid.innerHTML = Array(8)
    .fill(0)
    .map(
      () => `
    <div class="product-card" style="animation: none;">
      <div style="height: 200px; background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%); background-size: 200% 100%; animation: loading 1.5s infinite;"></div>
      <div style="padding: 15px;">
        <div style="height: 20px; background: #f0f0f0; margin-bottom: 10px; width: 80%;"></div>
        <div style="height: 30px; background: #f0f0f0; margin-bottom: 10px; width: 40%;"></div>
        <div style="height: 20px; background: #f0f0f0; width: 60%;"></div>
      </div>
    </div>
  `,
    )
    .join("");

  db.collection("Products")
    .orderBy("updatedAt", "desc")
    .onSnapshot((snapshot) => {
      let docs = snapshot.docs;

      if (filterData) {
        docs = docs.filter((doc) => doc.data().category === filterData);
      }

      if (docs.length === 0) {
        productsGrid.innerHTML = `
          <div class="empty-cart" style="grid-column: 1/-1;">
            <i class="fas fa-box-open"></i>
            <h3>لا توجد منتجات في هذا القسم حالياً 📦</h3>
            <p>سيكون أول من يضيف منتج هنا!</p>
          </div>`;
        return;
      }

      let featuredHTML = "";
      let normalHTML = "";

      docs.forEach((doc) => {
        const product = doc.data();
        const id = doc.id;
        const isFeatured = product.isFeatured === true;

        const rating = (Math.random() * 1.5 + 3.5).toFixed(1);
        const reviewsCount = Math.floor(Math.random() * 150) + 15;

        const productCardHTML = `
          <div class="product-card ${isFeatured ? "featured-style" : ""}">
            ${isFeatured ? '<div class="featured-badge"><i class="fas fa-crown"></i> مميز</div>' : ""}
            <a href="product.html?id=${id}" style="text-decoration: none; color: inherit;">
            <div class="image-container" style="background: #fff; height: 240px; display: flex; align-items: center; justify-content: center; overflow: hidden; border-radius: 8px 8px 0 0;">
                <img src="${product.images}" 
                    alt="${product.name}" 
                    class="product-image" 
                    loading="lazy"
                    style="max-width: 100%; max-height: 100%; object-fit: contain; transition: transform 0.3s;"
                    onerror="this.src='https://picsum.photos/300/300?random=' + Math.random()">
            </div>
              <div class="product-info">
                <h3 class="product-title">${product.name}</h3>
                
                <div class="product-rating">
                  ${generateStars(Math.floor(rating))}
                  <span>${rating} (${reviewsCount})</span>
                </div>

                <div class="product-price">
                  ${Number(product.price).toLocaleString()} <small>ج.س</small>
                </div>

                <div class="delivery-info">
                  <i class="fas fa-truck"></i>
                  <span>توصيل خلال ${Math.floor(Math.random() * 3) + 1}-${Math.floor(Math.random() * 5) + 5} أيام</span>
                </div>

                ${
                  product.warranty
                    ? `
                  <div style="font-size: 12px; color: #28a745; margin: 5px 0; background: #eafaf1; padding: 4px 8px; border-radius: 4px; display: inline-block;">
                    <i class="fas fa-shield-alt"></i> ${product.warranty}
                  </div>
                `
                    : ""
                }
              </div>
            </a>
            <button class="add-to-cart" onclick="addToCart('${id}')">
              <i class="fas fa-cart-plus"></i> أضف للسلة
            </button>
          </div>`;

        if (isFeatured) {
          featuredHTML += productCardHTML;
        } else {
          normalHTML += productCardHTML;
        }
      });

      productsGrid.innerHTML = featuredHTML + normalHTML;

      document.querySelectorAll(".product-card").forEach((card, index) => {
        card.style.animationDelay = `${index * 0.05}s`;
      });
    });
}

// -----------------------------------------
// 3. وظائف السلة
// -----------------------------------------

async function addToCart(id) {
  try {
    const doc = await db.collection("Products").doc(id).get();
    if (!doc.exists) return;

    const product = doc.data();
    let cart = JSON.parse(localStorage.getItem("cart")) || [];

    const existingItem = cart.find((item) => item.id === id);

    if (existingItem) {
      existingItem.quantity += 1;
      showToast(`تم زيادة الكمية: ${product.name} ✅`, "success");
    } else {
      cart.push({
        id: id,
        name: product.name,
        price: product.price,
        images: product.images,
        warranty: product.warranty || "ضمان زاد",
        sourceUrl: product.sourceUrl || "",
        supplier: product.supplierName || "",
        quantity: 1,
      });
      showToast(`تمت إضافة ${product.name} للسلة ✅`, "success");
    }

    localStorage.setItem("cart", JSON.stringify(cart));
    updateCartCount();

    const btn = event?.target?.closest?.("button");
    if (btn) {
      const originalText = btn.innerHTML;
      btn.innerHTML = '<i class="fas fa-check"></i> تمت الإضافة';
      btn.style.background = "#28a745";
      btn.style.color = "white";
      setTimeout(() => {
        btn.innerHTML = originalText;
        btn.style.background = "";
        btn.style.color = "";
      }, 1500);
    }

    const user = auth.currentUser;
    if (user) saveUserCart(user.uid);
  } catch (error) {
    console.error("خطأ في إضافة المنتج:", error);
    showToast("حدث خطأ أثناء الإضافة ❌", "error");
  }
}

function showToast(msg, type = "success") {
  const toast = document.createElement("div");
  toast.style.cssText = `
    position: fixed; 
    bottom: 30px; 
    left: 50%; 
    transform: translateX(-50%) translateY(100px);
    background: ${type === "success" ? "#232f3e" : "#dc3545"}; 
    color: white; 
    padding: 14px 30px; 
    border-radius: 50px; 
    z-index: 10000; 
    box-shadow: 0 5px 20px rgba(0,0,0,0.3); 
    font-size: 14px;
    display: flex;
    align-items: center;
    gap: 10px;
    transition: all 0.3s ease;
    opacity: 0;
    border-right: 4px solid ${type === "success" ? "#febd69" : "#ff4444"};
  `;

  const icon = type === "success" ? "✅" : "❌";
  toast.innerHTML = `${icon} ${msg}`;

  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.transform = "translateX(-50%) translateY(0)";
    toast.style.opacity = "1";
  }, 100);

  setTimeout(() => {
    toast.style.transform = "translateX(-50%) translateY(100px)";
    toast.style.opacity = "0";
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

function updateCartCount() {
  const cartCount = document.getElementById("cartCount");
  if (cartCount) {
    const currentCart = JSON.parse(localStorage.getItem("cart")) || [];
    const total = currentCart.reduce((sum, item) => sum + item.quantity, 0);
    cartCount.textContent = total;

    cartCount.style.transform = "scale(1.3)";
    setTimeout(() => {
      cartCount.style.transform = "scale(1)";
    }, 200);
  }
}

function checkout() {
  let cart = JSON.parse(localStorage.getItem("cart")) || [];
  if (cart.length === 0) {
    showToast("سلتك فارغة يا هندسة! 🛒", "error");
    return;
  }

  let message = "*🛍️ طلب جديد - زاد* 🇸🇩%0A%0A";

  cart.forEach((item, index) => {
    message += `*${index + 1}. ${item.name}*%0A`;
    message += `🔹 الكمية: ${item.quantity}%0A`;
    message += `🔹 السعر: ${(item.price * item.quantity).toLocaleString()} ج.س%0A`;
    if (item.warranty) message += `🔹 الضمان: ${item.warranty}%0A`;
    if (item.supplier) message += `🔹 المورد: ${item.supplier}%0A`;
    message += `--------------------------%0A`;
  });

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  message += `%0A*💰 الإجمالي: ${total.toLocaleString()} ج.س*%0A`;
  message += `*🚚 التوصيل: حسب الاتفاق*%0A%0A`;
  message += `_شكراً لتسوقك مع زاد!_`;

  window.open(`https://wa.me/249924545560?text=${message}`, "_blank");

  showToast("جاري تحويلك إلى الواتساب 📱", "success");
}

// -----------------------------------------
// 4. إدارة الحالة
// -----------------------------------------

auth.onAuthStateChanged((user) => {
  const authZone = document.getElementById("userAuthZone");
  if (authZone) {
    if (user) {
      loadUserCart(user.uid);
    }

    const cartCountVal = (
      JSON.parse(localStorage.getItem("cart")) || []
    ).reduce((sum, i) => sum + i.quantity, 0);

    if (user) {
      const userEmail = user.email || "";
      const userName = userEmail.split("@")[0] || "مستخدم";

      authZone.innerHTML = `
        <div style="display:flex; align-items:center; gap:15px;">
          <div style="display:flex; align-items:center; gap:20px;">
            <a href="cart.html" id="cartLink" style="color: #febd69; text-decoration: none; position: relative; display: flex; align-items: center;">
              <i class="fas fa-shopping-cart" style="font-size: 24px;"></i>
              <span id="cartCount" class="cart-count">${cartCountVal}</span>
            </a>
            <div style="text-align:right;">
              <div style="font-size:11px; color:#ccc;">مرحباً</div>
              <div style="font-size:13px; color:white; font-weight:bold; max-width:100px; overflow:hidden; text-overflow:ellipsis;">${userName}</div>
              <div style="display:flex; gap:10px; margin-top:5px;">
                <a href="vendor-dashboard.html" style="color: #febd69; font-size: 11px; text-decoration:none;">
                  <i class="fas fa-cog"></i> الإدارة
                </a>
                <a href="#" onclick="auth.signOut(); return false;" style="color: #ff9900; font-size: 11px; text-decoration:none;">
                  <i class="fas fa-sign-out-alt"></i> خروج
                </a>
              </div>
            </div>
          </div>
        </div>`;
    } else {
      authZone.innerHTML = `
        <div style="display:flex; align-items:center; gap:20px;">
          <a href="cart.html" id="cartLink" style="color: #febd69; text-decoration: none; position: relative; display: flex; align-items: center;">
            <i class="fas fa-shopping-cart" style="font-size: 24px;"></i>
            <span id="cartCount" class="cart-count">${cartCountVal}</span>
          </a>
          <a href="login.html" style="color: white; text-decoration: none; font-size: 14px; border: 1px solid #febd69; padding: 6px 15px; border-radius: 6px; transition: all 0.3s; display: flex; align-items: center; gap: 8px;">
            <i class="fas fa-user"></i> تسجيل دخول
          </a>
        </div>`;
    }
  }
});

document.addEventListener("DOMContentLoaded", () => {
  if (document.getElementById("productsGrid")) displayProducts();
  updateCartCount();

  const style = document.createElement("style");
  style.textContent = `
    @keyframes loading {
      0% { background-position: 200% 0; }
      100% { background-position: -200% 0; }
    }
    .cart-count {
      transition: transform 0.2s ease;
    }
  `;
  document.head.appendChild(style);
});

function generateStars(rating) {
  let stars = "";
  for (let i = 1; i <= 5; i++) {
    if (i <= rating) {
      stars += `<i class="fas fa-star"></i>`;
    } else if (i - 0.5 <= rating) {
      stars += `<i class="fas fa-star-half-alt"></i>`;
    } else {
      stars += `<i class="far fa-star"></i>`;
    }
  }
  return stars;
}

window.searchProducts = function() {
  const query = document.getElementById("searchInput")?.value;
  if (query?.trim()) {
    window.location.href = `category.html?search=${encodeURIComponent(query)}`;
  }
};

window.filterByCategory = function(category) {
  displayProducts(category);
};

window.addToCart = addToCart;
window.checkout = checkout;
window.searchProducts = searchProducts;
window.filterByCategory = filterByCategory;

// ============================================
// دالة القائمة الجانبية - تستخدم من HTML
// ============================================

window.toggleSidebar = function() {
    const sidebar = document.getElementById('mobileSidebar');
    const overlay = document.getElementById('overlay');
    
    if (sidebar && overlay) {
        sidebar.classList.toggle('active');
        overlay.classList.toggle('active');
        document.body.style.overflow = sidebar.classList.contains('active') ? 'hidden' : '';
    }
};

// ============================================
// تحسين القوائم المنسدلة للجوال
// ============================================

(function initMobileDropdowns() {
    function setupDropdowns() {
        const dropdowns = document.querySelectorAll('.nav-bottom li.has-dropdown');
        
        dropdowns.forEach(item => {
            const link = item.querySelector('a');
            
            if (link) {
                link.removeEventListener('click', link.clickHandler);
                
                const clickHandler = (e) => {
                    if (window.innerWidth <= 768) {
                        e.preventDefault();
                        e.stopPropagation();
                        
                        dropdowns.forEach(otherItem => {
                            if (otherItem !== item) {
                                otherItem.classList.remove('dropdown-open');
                            }
                        });
                        
                        item.classList.toggle('dropdown-open');
                    }
                };
                
                link.clickHandler = clickHandler;
                link.addEventListener('click', clickHandler);
            }
        });

        document.removeEventListener('click', document.dropdownCloseHandler);
        
        document.dropdownCloseHandler = (e) => {
            if (window.innerWidth <= 768 && !e.target.closest('.has-dropdown')) {
                dropdowns.forEach(item => {
                    item.classList.remove('dropdown-open');
                });
            }
        };
        
        document.addEventListener('click', document.dropdownCloseHandler);
    }

    setupDropdowns();

    window.addEventListener('resize', () => {
        if (window.innerWidth > 768) {
            document.querySelectorAll('.has-dropdown').forEach(item => {
                item.classList.remove('dropdown-open');
            });
        }
        setupDropdowns();
    });
})();