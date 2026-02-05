// ============================================
// POS SYSTEM - FULL JAVASCRIPT
// ============================================

// ====== STATE MANAGEMENT ======
const app = {
  products: JSON.parse(localStorage.getItem("products")) || [
    { id: 1, name: "رز عراقي", price: 9500, qty: 0, image: null },
    { id: 2, name: "زيت الزيتون", price: 8900, qty: 0, image: null },
    { id: 3, name: "سكر أبيض", price: 3270, qty: 0, image: null },
    { id: 4, name: "دقيق", price: 2100, qty: 0, image: null },
    { id: 5, name: "حليب", price: 4200, qty: 0, image: null }
  ],
  invoices: JSON.parse(localStorage.getItem("invoices")) || [],
  cart: JSON.parse(localStorage.getItem("cart")) || [],
  searchFilter: "",
  currentImage: null
};

// ====== PERSISTENCE ======
function saveProducts() { localStorage.setItem("products", JSON.stringify(app.products)); }
function saveCart() { localStorage.setItem("cart", JSON.stringify(app.cart)); }
function saveInvoices() { localStorage.setItem("invoices", JSON.stringify(app.invoices)); }

// ====== CART LOGIC ======
function addToCart(productId) {
  const product = app.products.find(p => p.id === productId);
  if (!product) return;

  const cartItem = app.cart.find(item => item.id === productId);
  if (cartItem) {
    cartItem.qty++;
  } else {
    app.cart.push({ id: productId, name: product.name, price: product.price, qty: 1 });
  }
  product.qty++; // Sync display qty
  saveCart();
  saveProducts();
  renderStore();
  renderCart();
}

function removeFromCart(productId) {
  const product = app.products.find(p => p.id === productId);
  if (product && product.qty > 0) product.qty--;
  
  app.cart = app.cart.filter(item => item.id !== productId);
  saveCart();
  saveProducts();
  renderStore();
  renderCart();
}

function updateCartQty(productId, delta) {
  const cartItem = app.cart.find(item => item.id === productId);
  if (!cartItem) return;

  const product = app.products.find(p => p.id === productId);
  cartItem.qty = Math.max(0, cartItem.qty + delta);
  if (product) product.qty = cartItem.qty;
  
  if (cartItem.qty === 0) {
    removeFromCart(productId);
  } else {
    saveCart();
    saveProducts();
    renderStore();
    renderCart();
  }
}

function clearCart() {
  if (app.cart.length === 0) return;
  if (confirm("هل تريد فعلاً مسح السلة؟")) {
    app.products.forEach(p => p.qty = 0);
    app.cart = [];
    saveCart();
    saveProducts();
    renderStore();
    renderCart();
  }
}

function getCartTotal() { return app.cart.reduce((sum, item) => sum + (item.price * item.qty), 0); }
function getCartCount() { return app.cart.reduce((sum, item) => sum + item.qty, 0); }

// ====== PRODUCT ADMIN LOGIC ======
function addProduct() {
  const nameInput = document.getElementById("pname");
  const priceInput = document.getElementById("pprice");
  const name = nameInput.value.trim();
  const price = Number(priceInput.value);

  if (!name || price <= 0 || isNaN(price)) {
    alert("يرجى إدخال بيانات صحيحة");
    return;
  }

  app.products.push({
    id: Date.now(),
    name,
    price,
    qty: 0,
    image: app.currentImage
  });

  saveProducts();
  renderStore();
  renderAdminProducts();
  
  nameInput.value = "";
  priceInput.value = "";
  document.getElementById("image-preview").innerHTML = "";
  app.currentImage = null;
}

function deleteProduct(productId) {
  if (confirm("هل أنت متأكد من الحذف؟")) {
    app.products = app.products.filter(p => p.id !== productId);
    app.cart = app.cart.filter(item => item.id !== productId);
    saveProducts();
    saveCart();
    renderStore();
    renderCart();
    renderAdminProducts();
  }
}

// ====== INVOICE GENERATOR (STRICT LAYOUT) ======
function generateInvoiceHTML() {
  // 1. Gather Data from Input Fields
  const repName = document.getElementById('rep-name')?.value || '';
  const dateVal = document.getElementById('invoice-date')?.value;
  const date = dateVal ? new Date(dateVal).toLocaleDateString('ar-IQ') : new Date().toLocaleDateString('ar-IQ');
  const custSeq = document.getElementById('customer-seq')?.value || '';
  const custPhone = document.getElementById('customer-phone')?.value || '';
  const shopName = document.getElementById('shop-name')?.value || '';
  const address = document.getElementById('address-details')?.value || '';
  const note = document.getElementById('extra-note')?.value || '';
  const invoiceId = Date.now().toString().slice(-6); // Short ID

  const totalAmount = getCartTotal();
  
  // 2. Build Item Rows
  let itemsHTML = "";
  let itemCount = 0;

  app.cart.forEach((item, index) => {
    const lineTotal = item.qty * item.price;
    itemCount++;
    itemsHTML += `
      <tr>
        <td class="text-center">${index + 1}</td>
        <td class="text-right">${item.name}</td>
        <td class="text-center">${item.qty}</td>
        <td class="text-center">${item.price.toLocaleString()}</td>
        <td class="text-center">${lineTotal.toLocaleString()}</td>
        <td class="text-right"></td>
      </tr>
    `;
  });

  // 3. Fill Empty Rows (Target 20 rows for full page look)
  for (let i = itemCount; i < 20; i++) {
    itemsHTML += `
      <tr>
        <td class="text-center">${i + 1}</td>
        <td></td>
        <td></td>
        <td></td>
        <td></td>
        <td></td>
      </tr>
    `;
  }

  // 4. Return Final HTML with Embedded CSS for Printing
  return `
    <div class="print-container" dir="rtl">
      <style>
        .print-container { font-family: 'Tajawal', 'Arial', sans-serif; padding: 20px; direction: rtl; color: #000; background: #fff; width: 100%; box-sizing: border-box; }
        .header-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 15px; border: 2px solid #000; padding: 15px; }
        .row-field { display: flex; margin-bottom: 8px; align-items: center; }
        .label { font-weight: bold; width: 110px; font-size: 14px; }
        .value { border-bottom: 1px dotted #000; flex: 1; text-align: right; padding-right: 5px; min-height: 20px;}
        
        table { width: 100%; border-collapse: collapse; margin-top: 10px; border: 2px solid #000; font-size: 14px; }
        th { background: #e0e0e0; border: 1px solid #000; padding: 8px; font-weight: bold; text-align: center; }
        td { border: 1px solid #000; padding: 5px; height: 28px; }
        
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        
        .footer-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 15px; margin-top: 20px; border-top: 2px solid #000; padding-top: 15px; }
        .box { border: 1px solid #000; padding: 10px; min-height: 90px; position: relative; }
        .box h4 { margin: 0 0 10px 0; font-size: 14px; border-bottom: 1px solid #ccc; padding-bottom: 5px; }
        .checkbox-group { display: flex; flex-direction: column; gap: 8px; font-size: 13px; }
        .cb-item { display: flex; align-items: center; gap: 8px; }
        .square { width: 16px; height: 16px; border: 1px solid #000; display: inline-block; background: #fff; }
        
        .total-box { margin-top: 15px; text-align: left; padding-left: 20px; font-size: 1.4em; font-weight: bold; }
        .company-header { text-align: center; margin-bottom: 20px; }
        .company-header h2 { margin: 0; font-size: 24px; }
      </style>

      <div class="company-header">
        <h2>فاتورة بيع</h2>
        <p>Invoice #${invoiceId}</p>
      </div>

      <div class="header-grid">
        <div>
          <div class="row-field"><span class="label">اسم المندوب:</span> <span class="value">${repName}</span></div>
          <div class="row-field"><span class="label">تاريخ الارسال:</span> <span class="value">${date}</span></div>
          <div class="row-field"><span class="label">تسلسل الزبون:</span> <span class="value">${custSeq}</span></div>
        </div>
        <div>
          <div class="row-field"><span class="label">رقم الهاتف:</span> <span class="value">${custPhone}</span></div>
          <div class="row-field"><span class="label">اسم المحل:</span> <span class="value">${shopName}</span></div>
          <div class="row-field"><span class="label">العنوان:</span> <span class="value">${address}</span></div>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th width="5%">ت</th>
            <th width="35%">اسم المادة</th>
            <th width="10%">العدد</th>
            <th width="15%">السعر</th>
            <th width="15%">المبلغ الكلي</th>
            <th width="20%">ملاحظات</th>
          </tr>
        </thead>
        <tbody>
          ${itemsHTML}
        </tbody>
      </table>

      <div class="total-box">
        المجموع النهائي: ${totalAmount.toLocaleString()} د.ع
      </div>

      <div class="footer-grid">
        <div class="box">
          <h4>وقت التسليم</h4>
          <div class="checkbox-group">
            <div class="cb-item"><span class="square"></span> صباحاً</div>
            <div class="cb-item"><span class="square"></span> مساءً</div>
            <div class="cb-item"><span class="square"></span> مفتوح</div>
          </div>
        </div>

        <div class="box">
          <h4>طريقة الدفع</h4>
          <div class="checkbox-group">
            <div class="cb-item"><span class="square"></span> نقداً</div>
            <div class="cb-item"><span class="square"></span> آجل</div>
            <div class="cb-item"><span class="square"></span> واصل</div>
          </div>
        </div>

        <div class="box">
          <h4>الحساب السابق</h4>
          <div style="height: 40px; border-bottom: 1px dotted #000; margin-top: 20px;"></div>
        </div>
      </div>
      
      <div style="margin-top: 20px; font-size: 13px; text-align: center; border-top: 1px solid #ccc; padding-top: 10px;">
         ${note ? `ملاحظات: ${note}` : 'شكراً لتعاملكم معنا'}
      </div>
    </div>
  `;
}

// ====== PREVIEW & PRINT LOGIC ======

function showInvoicePreview() {
  if (app.cart.length === 0) {
    alert("❌ السلة فارغة");
    return;
  }

  const modal = document.getElementById("invoice-modal");
  const previewDiv = document.getElementById("invoice-preview");
  
  // Set default date if empty
  const dateInput = document.getElementById('invoice-date');
  if (dateInput && !dateInput.value) {
    dateInput.valueAsDate = new Date();
  }

  // Initial Render
  previewDiv.innerHTML = generateInvoiceHTML();
  modal.classList.add("active");

  // Add Live Listeners to Inputs
  const inputIds = [
    'rep-name', 'invoice-date', 'customer-seq', 
    'customer-phone', 'shop-name', 'address-details', 'extra-note'
  ];

  inputIds.forEach(id => {
    const el = document.getElementById(id);
    if(el) {
      el.oninput = () => {
         previewDiv.innerHTML = generateInvoiceHTML();
      };
    }
  });
}

function closeInvoicePreview() {
  document.getElementById("invoice-modal").classList.remove("active");
}

function printInvoice() {
  const printWindow = window.open("", "", "height=800,width=1000");
  const content = document.getElementById("invoice-preview").innerHTML;
  
  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="ar" dir="rtl">
    <head>
      <title>طباعة الفاتورة</title>
      <style>body{margin:0; padding:0;}</style>
    </head>
    <body>
      ${content}
    </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.focus();
  
  // Wait for content to load then print
  setTimeout(() => {
    printWindow.print();
    printWindow.close();
  }, 500);

  // Save to history after print
  const total = getCartTotal();
  app.invoices.push({
    date: new Date().toLocaleString("ar-IQ"),
    total: total,
    itemCount: app.cart.length
  });
  saveInvoices();
  renderHistory();
}

function downloadInvoicePDF() {
  if (app.cart.length === 0) return;

  const element = document.createElement("div");
  element.innerHTML = generateInvoiceHTML();
  // Ensure the element is visible for html2pdf to capture it correctly
  element.style.width = "800px";
  document.body.appendChild(element);

  const opt = {
    margin: 10,
    filename: `invoice_${Date.now()}.pdf`,
    image: { type: "jpeg", quality: 0.98 },
    html2canvas: { scale: 2 },
    jsPDF: { orientation: "portrait", unit: "mm", format: "a4" }
  };

  html2pdf().set(opt).from(element).save().then(() => {
    document.body.removeChild(element); // Clean up
  });
}

// ====== UI RENDERING ======
function renderStore() {
  const container = document.getElementById("products");
  const filter = app.searchFilter.toLowerCase();
  const filtered = app.products.filter(p => p.name.includes(filter));

  if (!filtered.length) {
    container.innerHTML = '<p class="empty-message">لا توجد منتجات</p>';
    return;
  }

  container.innerHTML = filtered.map(p => `
    <div class="product">
      ${p.image ? `<img src="${p.image}" class="product-image">` : '<div class="product-image-placeholder">📦</div>'}
      <h3>${p.name}</h3>
      <p>${p.price.toLocaleString()} د.ع</p>
      <div class="qty-controls">
        <button class="qty-btn" onclick="addToCart(${p.id})">+</button>
        <span class="qty-display">${p.qty}</span>
        <button class="qty-btn" onclick="removeFromCart(${p.id})" style="background:#ff6b6b;">−</button>
      </div>
    </div>
  `).join("");
}

function renderCart() {
  const container = document.getElementById("cart-items");
  const totalEl = document.getElementById("total");
  const countEl = document.getElementById("cart-count");
  const checkoutBtn = document.getElementById("checkout-btn");

  const total = getCartTotal();
  const count = getCartCount();

  countEl.textContent = count;
  totalEl.textContent = `${total.toLocaleString()} د.ع`;
  checkoutBtn.disabled = app.cart.length === 0;

  if (!app.cart.length) {
    container.innerHTML = '<p class="empty-message">السلة فارغة</p>';
    return;
  }

  container.innerHTML = app.cart.map(item => `
    <div class="cart-item">
      <div class="cart-item-info">
        <h4>${item.name}</h4>
        <p>${item.price.toLocaleString()} د.ع</p>
      </div>
      <div class="cart-item-actions">
        <div class="cart-item-qty">
          <button onclick="updateCartQty(${item.id}, -1)">−</button>
          <span>${item.qty}</span>
          <button onclick="updateCartQty(${item.id}, 1)">+</button>
        </div>
        <div class="cart-item-total">${(item.price * item.qty).toLocaleString()}</div>
        <button class="remove-btn" onclick="removeFromCart(${item.id})">×</button>
      </div>
    </div>
  `).join("");
}

function renderAdminProducts() {
  const container = document.getElementById("admin-products");
  if (!app.products.length) {
    container.innerHTML = '<p>لا توجد منتجات</p>';
    return;
  }
  container.innerHTML = app.products.map(p => `
    <div class="admin-product-item">
      <div>${p.name} - ${p.price} د.ع</div>
      <button class="remove-btn" onclick="deleteProduct(${p.id})">حذف</button>
    </div>
  `).join("");
}

function renderHistory() {
  const container = document.getElementById("history");
  if (!app.invoices.length) {
    container.innerHTML = '<p class="history-empty">لا توجد فواتير</p>';
    return;
  }
  container.innerHTML = app.invoices.slice().reverse().map(inv => `
    <div class="history-item">
      <div>${inv.date}</div>
      <div class="history-total">${inv.total.toLocaleString()} د.ع</div>
    </div>
  `).join("");
}

// ====== NAVIGATION & INIT ======
function navigateTo(section) {
  document.querySelectorAll(".section").forEach(s => s.classList.remove("active"));
  document.getElementById(`${section}-section`)?.classList.add("active");
  document.querySelectorAll(".nav-btn").forEach(btn => 
    btn.classList.toggle("active", btn.dataset.section === section)
  );
}

document.addEventListener("DOMContentLoaded", () => {
  // Navigation
  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.addEventListener("click", () => navigateTo(btn.dataset.section));
  });

  // Search
  document.getElementById("search")?.addEventListener("input", (e) => {
    app.searchFilter = e.target.value;
    renderStore();
  });

  // Admin Image Upload
  document.getElementById("pimage")?.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        app.currentImage = ev.target.result;
        document.getElementById("image-preview").innerHTML = `<img src="${app.currentImage}" style="max-height:100px;">`;
      };
      reader.readAsDataURL(file);
    }
  });

  // Admin Add Button
  document.getElementById("add-product-btn")?.addEventListener("click", addProduct);
  
  // Checkout Button
  document.getElementById("checkout-btn")?.addEventListener("click", () => showInvoicePreview());

  // Clear Cart
  document.getElementById("clear-cart-btn")?.addEventListener("click", clearCart);

  // Initial Renders
  renderStore();
  renderCart();
  renderAdminProducts();
  renderHistory();
});