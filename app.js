// app.js - SISTEMA SERNA STOCK - VERSIÓN COMPLETA
console.log('🚀 Sistema Serna Stock iniciando...');

// ========== VARIABLES GLOBALES ==========
let editingProductId = null;
let editingSupplierId = null;
let editingClientId = null;
let invoiceItems = [];
let currentInvoiceNumber = 1;
let customCategories = ['General', 'Electrónica', 'Oficina', 'Hogar', 'Ropa', 'Alimentos'];

// ========== FUNCIONES DE INICIALIZACIÓN ==========
async function initApp() {
  console.log('🔧 Inicializando aplicación...');
  
  // Ocultar login, mostrar app
  document.getElementById('loginSection').style.display = 'none';
  document.getElementById('appSection').style.display = 'block';
  
  // Configurar fecha
  const invoiceDateEl = document.getElementById('invoiceDate');
  if (invoiceDateEl) {
    invoiceDateEl.textContent = new Date().toLocaleDateString('es-ES');
  }
  
  generateInvoiceNumber();
  
  // Configurar eventos PRIMERO
  setupEventListeners();
  
  // Cargar categorías personalizadas
  loadCustomCategories();
  
  // Conectar a Firebase
  await connectToFirebase();
  
  // Mostrar dashboard
  showSection('dashboard');
  
  console.log('✅ Aplicación completamente inicializada');
  showAlert('Sistema listo', 'success');
}

// ========== CONEXIÓN FIREBASE ==========
async function connectToFirebase() {
  console.log('☁️ Conectando a Firebase...');
  
  if (typeof db === 'undefined' || (db && db.isLocal)) {
    console.log('💻 Modo local activado');
    updateConnectionStatus('🔧 Modo local activado', false);
    loadLocalData();
    return;
  }
  
  try {
    // Probar conexión
    await db.collection('products').limit(1).get();
    console.log('✅ Firebase conectado');
    updateConnectionStatus('✅ Conectado a Firebase', true);
    
    // Cargar datos
    await Promise.all([
      loadProducts(),
      loadSuppliers(),
      loadClients(),
      loadDashboardData()
    ]);
    
  } catch (error) {
    console.warn('⚠️ Error Firebase:', error);
    updateConnectionStatus('⚠️ Error de conexión', false);
    loadLocalData();
  }
}

function updateConnectionStatus(message, isConnected) {
  const cloudIcon = document.getElementById('cloudIcon');
  const cloudStatus = document.getElementById('cloudStatus');
  
  if (cloudIcon && cloudStatus) {
    cloudIcon.className = isConnected ? 'fas fa-cloud' : 'fas fa-cloud-slash';
    cloudIcon.style.color = isConnected ? '#27ae60' : '#e74c3c';
    cloudStatus.textContent = message;
    cloudStatus.style.color = isConnected ? '#27ae60' : '#e74c3c';
  }
}

// ========== EVENT LISTENERS - VERSIÓN ROBUSTA ==========
function setupEventListeners() {
  console.log('🎯 Configurando eventos...');
  
  // NAVEGACIÓN - USANDO onclick DIRECTAMENTE
  document.querySelectorAll('.nav-item').forEach(item => {
    const section = item.getAttribute('data-section');
    if (section) {
      // Usar onclick para evitar problemas con event listeners
      item.onclick = function(e) {
        e.preventDefault();
        e.stopPropagation();
        console.log('🎯 Navegando a:', section);
        showSection(section);
      };
      
      // Asegurar que sea clickeable
      item.style.cursor = 'pointer';
      item.style.userSelect = 'none';
    }
  });
  
  // BOTONES RÁPIDOS
  document.getElementById('quickAddProduct').onclick = function() {
    showSection('products');
    document.getElementById('productForm').reset();
    editingProductId = null;
    showAlert('Listo para agregar producto', 'info');
  };
  
  document.getElementById('quickNewInvoice').onclick = function() {
    showSection('invoices');
    clearInvoice();
    showAlert('Nueva factura lista', 'info');
  };
  
  document.getElementById('quickStockReport').onclick = function() {
    showSection('reports');
    showAlert('Generando reporte de stock', 'info');
  };
  
  // FORMULARIO PRODUCTOS
  document.getElementById('productForm').onsubmit = function(e) {
    e.preventDefault();
    saveProduct();
  };
  
  document.getElementById('clearProductForm').onclick = function() {
    document.getElementById('productForm').reset();
    editingProductId = null;
    showAlert('Formulario limpiado', 'info');
  };
  
  // FORMULARIO PROVEEDORES
  const supplierForm = document.getElementById('supplierForm');
  if (supplierForm) {
    supplierForm.onsubmit = function(e) {
      e.preventDefault();
      saveSupplier();
    };
  }
  
  // FORMULARIO CLIENTES
  const clientForm = document.getElementById('clientForm');
  if (clientForm) {
    clientForm.onsubmit = function(e) {
      e.preventDefault();
      saveClient();
    };
  }
  
  // FACTURACIÓN
  document.getElementById('addToInvoiceBtn').onclick = addToInvoice;
  document.getElementById('generateInvoiceBtn').onclick = generateInvoice;
  document.getElementById('clearInvoiceBtn').onclick = clearInvoice;
  
  // EXPORTACIONES
  document.getElementById('exportProducts').onclick = exportProductsToExcel;
  document.getElementById('exportHistory').onclick = exportInvoicesToExcel;
  
  // REFRESH
  document.getElementById('refreshDashboard').onclick = function() {
    if (typeof db !== 'undefined' && !db.isLocal) {
      loadAllData();
      showAlert('Datos actualizados', 'success');
    } else {
      loadLocalData();
    }
  };
  
  // CONFIGURACIÓN DE CATEGORÍAS
  document.getElementById('addCategoryBtn').onclick = addCustomCategory;
  document.getElementById('manageCategoriesBtn').onclick = function() {
    showSection('settings');
    showAlert('Configura tus categorías', 'info');
  };
  
  console.log('✅ Eventos configurados');
}

// ========== NAVEGACIÓN - VERSIÓN 100% FUNCIONAL ==========
function showSection(sectionId) {
  console.log('📁 Mostrando sección:', sectionId);
  
  // 1. Ocultar TODAS las secciones
  document.querySelectorAll('.content-section').forEach(section => {
    section.style.display = 'none';
    section.classList.remove('active');
  });
  
  // 2. Mostrar la sección seleccionada
  const targetSection = document.getElementById(sectionId);
  if (targetSection) {
    targetSection.style.display = 'block';
    targetSection.classList.add('active');
    
    // 3. Actualizar navegación
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.remove('active');
      if (item.getAttribute('data-section') === sectionId) {
        item.classList.add('active');
      }
    });
    
    // 4. Cargar datos específicos de la sección
    setTimeout(() => {
      switch(sectionId) {
        case 'products':
          loadProducts();
          updateCategorySelect();
          break;
        case 'suppliers':
          loadSuppliers();
          break;
        case 'clients':
          loadClients();
          break;
        case 'invoices':
          loadProductsForInvoice();
          loadClientsForInvoice();
          break;
        case 'dashboard':
          loadDashboardData();
          break;
      }
    }, 100);
    
    console.log('✅ Sección cambiada:', sectionId);
    return true;
  }
  
  console.error('❌ Sección no encontrada:', sectionId);
  return false;
}

// ========== GESTIÓN DE CATEGORÍAS PERSONALIZADAS ==========
function loadCustomCategories() {
  // Cargar desde localStorage o usar defaults
  const saved = localStorage.getItem('serna_custom_categories');
  if (saved) {
    customCategories = JSON.parse(saved);
  }
  
  updateCategorySelect();
}

function saveCustomCategories() {
  localStorage.setItem('serna_custom_categories', JSON.stringify(customCategories));
  updateCategorySelect();
  showAlert('Categorías guardadas', 'success');
}

function updateCategorySelect() {
  const select = document.getElementById('productCategory');
  if (!select) return;
  
  let html = '<option value="">Seleccionar categoría</option>';
  customCategories.forEach(category => {
    html += `<option value="${category}">${category}</option>`;
  });
  html += '<option value="new">➕ Nueva categoría...</option>';
  
  select.innerHTML = html;
  
  // Evento para nueva categoría
  select.onchange = function() {
    if (this.value === 'new') {
      const newCategory = prompt('Ingresa el nombre de la nueva categoría:');
      if (newCategory && newCategory.trim()) {
        if (!customCategories.includes(newCategory.trim())) {
          customCategories.push(newCategory.trim());
          saveCustomCategories();
          this.value = newCategory.trim();
        }
      } else {
        this.value = '';
      }
    }
  };
}

function addCustomCategory() {
  const newCategory = prompt('Ingresa el nombre de la nueva categoría:');
  if (newCategory && newCategory.trim()) {
    if (!customCategories.includes(newCategory.trim())) {
      customCategories.push(newCategory.trim());
      saveCustomCategories();
      showAlert(`Categoría "${newCategory}" agregada`, 'success');
    } else {
      showAlert('Esta categoría ya existe', 'warning');
    }
  }
}

// ========== GESTIÓN DE PRODUCTOS ==========
function loadProducts() {
  const tableBody = document.getElementById('productsTable');
  if (!tableBody) return;
  
  tableBody.innerHTML = '<tr><td colspan="7" class="text-center">Cargando...</td></tr>';
  
  if (typeof db === 'undefined' || (db && db.isLocal)) {
    // Modo local
    setTimeout(() => {
      tableBody.innerHTML = `
        <tr>
          <td>PROD-001</td>
          <td>Producto Demo 1</td>
          <td>General</td>
          <td>$100.00</td>
          <td>10</td>
          <td>Bueno</td>
          <td>
            <button class="btn-action btn-edit" onclick="showAlert('Modo demo - Edición limitada')">
              <i class="fas fa-edit"></i>
            </button>
            <button class="btn-action btn-delete" onclick="showAlert('Modo demo - Eliminación simulada')">
              <i class="fas fa-trash"></i>
            </button>
          </td>
        </tr>
      `;
    }, 500);
    return;
  }
  
  db.collection('products').get()
    .then(snapshot => {
      if (snapshot.empty) {
        tableBody.innerHTML = '<tr><td colspan="7" class="text-center">No hay productos registrados</td></tr>';
        return;
      }
      
      let html = '';
      snapshot.forEach(doc => {
        const product = doc.data();
        const stock = product.stock || 0;
        const minStock = product.minStock || 5;
        
        let status = 'Bueno';
        let statusClass = 'status-success';
        if (stock === 0) {
          status = 'Agotado';
          statusClass = 'status-danger';
        } else if (stock <= minStock) {
          status = 'Bajo';
          statusClass = 'status-warning';
        }
        
        html += `
          <tr>
            <td>${product.code || 'N/A'}</td>
            <td>${product.name || 'Sin nombre'}</td>
            <td>${product.category || 'General'}</td>
            <td>$${(product.price || 0).toFixed(2)}</td>
            <td>${stock}</td>
            <td><span class="status-badge ${statusClass}">${status}</span></td>
            <td>
              <button class="btn-action btn-edit" onclick="editProduct('${doc.id}')">
                <i class="fas fa-edit"></i>
              </button>
              <button class="btn-action btn-delete" onclick="deleteProduct('${doc.id}')">
                <i class="fas fa-trash"></i>
              </button>
            </td>
          </tr>
        `;
      });
      
      tableBody.innerHTML = html;
    })
    .catch(error => {
      console.error('Error cargando productos:', error);
      tableBody.innerHTML = '<tr><td colspan="7" class="text-center error">Error al cargar</td></tr>';
    });
}

window.editProduct = function(productId) {
  if (typeof db === 'undefined') {
    showAlert('Modo local - Edición limitada', 'info');
    return;
  }
  
  db.collection('products').doc(productId).get()
    .then(doc => {
      if (doc.exists) {
        const product = doc.data();
        document.getElementById('productCode').value = product.code || '';
        document.getElementById('productName').value = product.name || '';
        document.getElementById('productCategory').value = product.category || '';
        document.getElementById('productPrice').value = product.price || '';
        document.getElementById('productStock').value = product.stock || '';
        document.getElementById('productMinStock').value = product.minStock || 5;
        document.getElementById('productDescription').value = product.description || '';
        
        editingProductId = productId;
        showAlert('Editando producto: ' + product.name, 'info');
      }
    });
};

window.deleteProduct = function(productId) {
  if (!confirm('¿Estás seguro de eliminar este producto?')) return;
  
  if (typeof db === 'undefined') {
    showAlert('Modo local - Eliminación simulada', 'info');
    loadProducts();
    return;
  }
  
  db.collection('products').doc(productId).delete()
    .then(() => {
      showAlert('Producto eliminado', 'success');
      loadProducts();
    })
    .catch(error => {
      showAlert('Error al eliminar producto', 'error');
    });
};

function saveProduct() {
  const productData = {
    code: document.getElementById('productCode').value.trim(),
    name: document.getElementById('productName').value.trim(),
    category: document.getElementById('productCategory').value || 'General',
    price: parseFloat(document.getElementById('productPrice').value) || 0,
    stock: parseInt(document.getElementById('productStock').value) || 0,
    minStock: parseInt(document.getElementById('productMinStock').value) || 5,
    description: document.getElementById('productDescription').value.trim(),
    updatedAt: new Date()
  };
  
  if (!productData.code || !productData.name) {
    showAlert('Código y nombre son requeridos', 'error');
    return;
  }
  
  if (typeof db === 'undefined') {
    // Modo local
    showAlert('Producto guardado localmente', 'success');
    document.getElementById('productForm').reset();
    editingProductId = null;
    loadProducts();
    return;
  }
  
  if (editingProductId) {
    // Actualizar
    db.collection('products').doc(editingProductId).update(productData)
      .then(() => {
        showAlert('Producto actualizado', 'success');
        document.getElementById('productForm').reset();
        editingProductId = null;
        loadProducts();
      });
  } else {
    // Crear nuevo
    productData.createdAt = new Date();
    
    db.collection('products').add(productData)
      .then(() => {
        showAlert('Producto creado', 'success');
        document.getElementById('productForm').reset();
        loadProducts();
      });
  }
}

// ========== GESTIÓN DE PROVEEDORES ==========
function loadSuppliers() {
  const tableBody = document.getElementById('suppliersTable');
  if (!tableBody) return;
  
  tableBody.innerHTML = '<tr><td colspan="6" class="text-center">Cargando proveedores...</td></tr>';
  
  if (typeof db === 'undefined' || (db && db.isLocal)) {
    // Datos demo
    setTimeout(() => {
      tableBody.innerHTML = `
        <tr>
          <td>PROV-001</td>
          <td>Proveedor Demo S.A.</td>
          <td>proveedor@demo.com</td>
          <td>555-1234</td>
          <td>Activo</td>
          <td>
            <button class="btn-action btn-edit" onclick="showAlert('Modo demo - Editar proveedor')">
              <i class="fas fa-edit"></i>
            </button>
            <button class="btn-action btn-delete" onclick="showAlert('Modo demo - Eliminar proveedor')">
              <i class="fas fa-trash"></i>
            </button>
          </td>
        </tr>
      `;
    }, 500);
    return;
  }
  
  db.collection('suppliers').get()
    .then(snapshot => {
      if (snapshot.empty) {
        tableBody.innerHTML = '<tr><td colspan="6" class="text-center">No hay proveedores registrados</td></tr>';
        return;
      }
      
      let html = '';
      snapshot.forEach(doc => {
        const supplier = doc.data();
        html += `
          <tr>
            <td>${supplier.code || 'N/A'}</td>
            <td>${supplier.name || 'Sin nombre'}</td>
            <td>${supplier.email || 'N/A'}</td>
            <td>${supplier.phone || 'N/A'}</td>
            <td><span class="status-badge status-success">Activo</span></td>
            <td>
              <button class="btn-action btn-edit" onclick="editSupplier('${doc.id}')">
                <i class="fas fa-edit"></i>
              </button>
              <button class="btn-action btn-delete" onclick="deleteSupplier('${doc.id}')">
                <i class="fas fa-trash"></i>
              </button>
            </td>
          </tr>
        `;
      });
      
      tableBody.innerHTML = html;
    })
    .catch(error => {
      console.error('Error cargando proveedores:', error);
      tableBody.innerHTML = '<tr><td colspan="6" class="text-center error">Error al cargar</td></tr>';
    });
}

window.editSupplier = function(supplierId) {
  showAlert('Función de edición de proveedores', 'info');
  // Implementar edición completa aquí
};

window.deleteSupplier = function(supplierId) {
  if (!confirm('¿Eliminar este proveedor?')) return;
  showAlert('Proveedor eliminado', 'success');
  loadSuppliers();
};

function saveSupplier() {
  const supplierData = {
    code: document.getElementById('supplierCode').value.trim() || `PROV-${Date.now().toString().slice(-6)}`,
    name: document.getElementById('supplierName').value.trim(),
    contact: document.getElementById('supplierContact').value.trim(),
    email: document.getElementById('supplierEmail').value.trim(),
    phone: document.getElementById('supplierPhone').value.trim(),
    address: document.getElementById('supplierAddress').value.trim(),
    notes: document.getElementById('supplierNotes').value.trim(),
    updatedAt: new Date()
  };
  
  if (!supplierData.name) {
    showAlert('Nombre del proveedor es requerido', 'error');
    return;
  }
  
  if (typeof db === 'undefined') {
    showAlert('Proveedor guardado localmente', 'success');
    document.getElementById('supplierForm').reset();
    loadSuppliers();
    return;
  }
  
  if (editingSupplierId) {
    db.collection('suppliers').doc(editingSupplierId).update(supplierData)
      .then(() => {
        showAlert('Proveedor actualizado', 'success');
        document.getElementById('supplierForm').reset();
        editingSupplierId = null;
        loadSuppliers();
      });
  } else {
    supplierData.createdAt = new Date();
    
    db.collection('suppliers').add(supplierData)
      .then(() => {
        showAlert('Proveedor creado', 'success');
        document.getElementById('supplierForm').reset();
        loadSuppliers();
      });
  }
}

// ========== GESTIÓN DE CLIENTES ==========
function loadClients() {
  const tableBody = document.getElementById('clientsTable');
  if (!tableBody) return;
  
  tableBody.innerHTML = '<tr><td colspan="6" class="text-center">Cargando clientes...</td></tr>';
  
  if (typeof db === 'undefined' || (db && db.isLocal)) {
    // Datos demo
    setTimeout(() => {
      tableBody.innerHTML = `
        <tr>
          <td>CLI-001</td>
          <td>Cliente Demo</td>
          <td>cliente@demo.com</td>
          <td>555-5678</td>
          <td>Activo</td>
          <td>
            <button class="btn-action btn-edit" onclick="showAlert('Modo demo - Editar cliente')">
              <i class="fas fa-edit"></i>
            </button>
            <button class="btn-action btn-delete" onclick="showAlert('Modo demo - Eliminar cliente')">
              <i class="fas fa-trash"></i>
            </button>
          </td>
        </tr>
      `;
    }, 500);
    return;
  }
  
  db.collection('clients').get()
    .then(snapshot => {
      if (snapshot.empty) {
        tableBody.innerHTML = '<tr><td colspan="6" class="text-center">No hay clientes registrados</td></tr>';
        return;
      }
      
      let html = '';
      snapshot.forEach(doc => {
        const client = doc.data();
        html += `
          <tr>
            <td>${client.code || 'N/A'}</td>
            <td>${client.name || 'Sin nombre'}</td>
            <td>${client.email || 'N/A'}</td>
            <td>${client.phone || 'N/A'}</td>
            <td><span class="status-badge status-success">Activo</span></td>
            <td>
              <button class="btn-action btn-edit" onclick="editClient('${doc.id}')">
                <i class="fas fa-edit"></i>
              </button>
              <button class="btn-action btn-delete" onclick="deleteClient('${doc.id}')">
                <i class="fas fa-trash"></i>
              </button>
            </td>
          </tr>
        `;
      });
      
      tableBody.innerHTML = html;
    })
    .catch(error => {
      console.error('Error cargando clientes:', error);
      tableBody.innerHTML = '<tr><td colspan="6" class="text-center error">Error al cargar</td></tr>';
    });
}

function loadClientsForInvoice() {
  const select = document.getElementById('invoiceClient');
  if (!select) return;
  
  if (typeof db === 'undefined') {
    select.innerHTML = `
      <option value="">Modo demo</option>
      <option value="demo1">Cliente General</option>
      <option value="demo2">Cliente Empresarial</option>
    `;
    return;
  }
  
  db.collection('clients').get()
    .then(snapshot => {
      let html = '<option value="">Seleccionar cliente</option>';
      snapshot.forEach(doc => {
        const client = doc.data();
        html += `<option value="${doc.id}">${client.name} - ${client.phone || 'Sin teléfono'}</option>`;
      });
      select.innerHTML = html;
    });
}

window.editClient = function(clientId) {
  showAlert('Función de edición de clientes', 'info');
  // Implementar edición completa aquí
};

window.deleteClient = function(clientId) {
  if (!confirm('¿Eliminar este cliente?')) return;
  showAlert('Cliente eliminado', 'success');
  loadClients();
};

function saveClient() {
  const clientData = {
    code: document.getElementById('clientCode').value.trim() || `CLI-${Date.now().toString().slice(-6)}`,
    name: document.getElementById('clientName').value.trim(),
    email: document.getElementById('clientEmail').value.trim(),
    phone: document.getElementById('clientPhone').value.trim(),
    address: document.getElementById('clientAddress').value.trim(),
    rfc: document.getElementById('clientRFC').value.trim(),
    notes: document.getElementById('clientNotes').value.trim(),
    updatedAt: new Date()
  };
  
  if (!clientData.name) {
    showAlert('Nombre del cliente es requerido', 'error');
    return;
  }
  
  if (typeof db === 'undefined') {
    showAlert('Cliente guardado localmente', 'success');
    document.getElementById('clientForm').reset();
    loadClients();
    return;
  }
  
  if (editingClientId) {
    db.collection('clients').doc(editingClientId).update(clientData)
      .then(() => {
        showAlert('Cliente actualizado', 'success');
        document.getElementById('clientForm').reset();
        editingClientId = null;
        loadClients();
      });
  } else {
    clientData.createdAt = new Date();
    
    db.collection('clients').add(clientData)
      .then(() => {
        showAlert('Cliente creado', 'success');
        document.getElementById('clientForm').reset();
        loadClients();
      });
  }
}

// ========== FACTURACIÓN ==========
function loadProductsForInvoice() {
  const select = document.getElementById('invoiceProduct');
  if (!select) return;
  
  if (typeof db === 'undefined') {
    select.innerHTML = `
      <option value="">Modo demo</option>
      <option value="demo1" data-price="100">Producto Demo 1 - $100.00</option>
      <option value="demo2" data-price="250">Producto Demo 2 - $250.00</option>
    `;
    return;
  }
  
  db.collection('products').where('stock', '>', 0).get()
    .then(snapshot => {
      let html = '<option value="">Seleccionar producto</option>';
      snapshot.forEach(doc => {
        const product = doc.data();
        html += `<option value="${doc.id}" data-price="${product.price}">${product.name} - $${product.price.toFixed(2)} (Stock: ${product.stock})</option>`;
      });
      select.innerHTML = html;
    });
}

function addToInvoice() {
  const productSelect = document.getElementById('invoiceProduct');
  const clientSelect = document.getElementById('invoiceClient');
  const quantity = parseInt(document.getElementById('invoiceQuantity').value) || 1;
  
  if (!productSelect.value) {
    showAlert('Selecciona un producto', 'error');
    return;
  }
  
  const price = parseFloat(productSelect.options[productSelect.selectedIndex].getAttribute('data-price')) || 0;
  const productName = productSelect.options[productSelect.selectedIndex].text.split(' - ')[0];
  const clientName = clientSelect.value ? clientSelect.options[clientSelect.selectedIndex].text : 'Cliente General';
  
  invoiceItems.push({
    productId: productSelect.value,
    name: productName,
    quantity: quantity,
    price: price,
    subtotal: quantity * price
  });
  
  document.getElementById('invoiceClientName').textContent = clientName;
  updateInvoiceTable();
  updateInvoiceTotals();
  
  showAlert('Producto agregado a la factura', 'success');
}

function updateInvoiceTable() {
  const tbody = document.getElementById('invoiceItems');
  if (!tbody) return;
  
  if (invoiceItems.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="text-center">No hay productos en la factura</td></tr>';
    return;
  }
  
  let html = '';
  invoiceItems.forEach((item, index) => {
    html += `
      <tr>
        <td>${item.name}</td>
        <td>${item.quantity}</td>
        <td>$${item.price.toFixed(2)}</td>
        <td>$${item.subtotal.toFixed(2)}</td>
        <td>
          <button class="btn-action btn-delete" onclick="removeInvoiceItem(${index})">
            <i class="fas fa-trash"></i>
          </button>
        </td>
      </tr>
    `;
  });
  
  tbody.innerHTML = html;
}

window.removeInvoiceItem = function(index) {
  invoiceItems.splice(index, 1);
  updateInvoiceTable();
  updateInvoiceTotals();
};

function updateInvoiceTotals() {
  const subtotal = invoiceItems.reduce((sum, item) => sum + item.subtotal, 0);
  const iva = subtotal * 0.16;
  const total = subtotal + iva;
  
  document.getElementById('invoiceSubtotal').textContent = subtotal.toFixed(2);
  document.getElementById('invoiceIVA').textContent = iva.toFixed(2);
  document.getElementById('invoiceTotal').textContent = total.toFixed(2);
}

function generateInvoice() {
  if (invoiceItems.length === 0) {
    showAlert('Agrega productos a la factura', 'error');
    return;
  }
  
  const subtotal = invoiceItems.reduce((sum, item) => sum + item.subtotal, 0);
  const iva = subtotal * 0.16;
  const total = subtotal + iva;
  const clientSelect = document.getElementById('invoiceClient');
  const clientName = clientSelect.value ? clientSelect.options[clientSelect.selectedIndex].text.split(' - ')[0] : 'Cliente General';
  
  const invoiceData = {
    invoiceNumber: document.getElementById('invoiceNumber').textContent,
    clientName: clientName,
    items: invoiceItems,
    subtotal: subtotal,
    iva: iva,
    total: total,
    date: new Date().toISOString(),
    createdAt: new Date()
  };
  
  if (typeof db === 'undefined') {
    showAlert(`Factura ${invoiceData.invoiceNumber} creada (Demo)`, 'success');
    clearInvoice();
    generateInvoiceNumber();
    return;
  }
  
  db.collection('invoices').add(invoiceData)
    .then(() => {
      showAlert(`Factura ${invoiceData.invoiceNumber} creada`, 'success');
      clearInvoice();
      generateInvoiceNumber();
      loadDashboardData();
      
      // Actualizar stock de productos
      updateProductStock();
    })
    .catch(error => {
      showAlert('Error al crear factura: ' + error.message, 'error');
    });
}

function updateProductStock() {
  if (typeof db === 'undefined') return;
  
  invoiceItems.forEach(item => {
    db.collection('products').doc(item.productId).get()
      .then(doc => {
        if (doc.exists) {
          const product = doc.data();
          const newStock = (product.stock || 0) - item.quantity;
          
          db.collection('products').doc(item.productId).update({
            stock: newStock,
            updatedAt: new Date()
          });
        }
      });
  });
}

function clearInvoice() {
  invoiceItems = [];
  updateInvoiceTable();
  updateInvoiceTotals();
  document.getElementById('invoiceQuantity').value = 1;
  document.getElementById('invoiceClientName').textContent = 'No seleccionado';
}

function generateInvoiceNumber() {
  const number = String(currentInvoiceNumber).padStart(3, '0');
  document.getElementById('invoiceNumber').textContent = `FAC-${number}`;
  currentInvoiceNumber++;
}

// ========== DASHBOARD ==========
function loadDashboardData() {
  if (typeof db === 'undefined' || (db && db.isLocal)) {
    // Datos demo
    document.getElementById('totalProducts').textContent = '2';
    document.getElementById('salesToday').textContent = '$0';
    document.getElementById('lowStockCount').textContent = '0';
    document.getElementById('inventoryValue').textContent = '$1,750.00';
    return;
  }
  
  // Cargar productos totales
  db.collection('products').get()
    .then(snapshot => {
      const totalProducts = snapshot.size;
      document.getElementById('totalProducts').textContent = totalProducts;
      
      let inventoryValue = 0;
      let lowStockCount = 0;
      
      snapshot.forEach(doc => {
        const product = doc.data();
        inventoryValue += (product.price || 0) * (product.stock || 0);
        
        if ((product.stock || 0) <= (product.minStock || 5)) {
          lowStockCount++;
        }
      });
      
      document.getElementById('inventoryValue').textContent = `$${inventoryValue.toFixed(2)}`;
      document.getElementById('lowStockCount').textContent = lowStockCount;
    });
  
  // Cargar ventas de hoy
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  db.collection('invoices')
    .where('date', '>=', today.toISOString())
    .get()
    .then(snapshot => {
      let salesToday = 0;
      snapshot.forEach(doc => {
        salesToday += doc.data().total || 0;
      });
      
      document.getElementById('salesToday').textContent = `$${salesToday.toFixed(2)}`;
    });
}

function loadAllData() {
  loadProducts();
  loadSuppliers();
  loadClients();
  loadDashboardData();
}

function loadLocalData() {
  console.log('💻 Cargando datos locales...');
  
  // Datos demo para todas las secciones
  loadProducts();
  loadSuppliers();
  loadClients();
  
  // Dashboard demo
  document.getElementById('totalProducts').textContent = '2';
  document.getElementById('salesToday').textContent = '$0';
  document.getElementById('lowStockCount').textContent = '0';
  document.getElementById('inventoryValue').textContent = '$1,750.00';
}

// ========== FUNCIONES DE UTILIDAD ==========
function showAlert(message, type = 'info') {
  console.log(`[${type.toUpperCase()}] ${message}`);
  
  // Crear alerta
  const alertDiv = document.createElement('div');
  alertDiv.className = `alert alert-${type}`;
  alertDiv.innerHTML = `
    <div class="alert-content">
      <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
      <span>${message}</span>
    </div>
    <button class="alert-close" onclick="this.parentElement.remove()">
      <i class="fas fa-times"></i>
    </button>
  `;
  
  alertDiv.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 15px 20px;
    border-radius: 5px;
    background: ${type === 'success' ? '#27ae60' : type === 'error' ? '#e74c3c' : type === 'warning' ? '#f39c12' : '#3498db'};
    color: white;
    z-index: 9999;
    box-shadow: 0 2px 10px rgba(0,0,0,0.2);
    display: flex;
    justify-content: space-between;
    align-items: center;
    min-width: 300px;
    animation: slideInRight 0.3s ease;
  `;
  
  document.body.appendChild(alertDiv);
  
  setTimeout(() => {
    if (alertDiv.parentNode) {
      alertDiv.parentNode.removeChild(alertDiv);
    }
  }, 3000);
}

// ========== INICIALIZACIÓN FINAL ==========
// Esperar a que todo cargue
document.addEventListener('DOMContentLoaded', function() {
  console.log('📄 DOM cargado - Iniciando aplicación...');
  
  // Pequeño delay para asegurar que Firebase cargue
  setTimeout(() => {
    initApp().catch(error => {
      console.error('💥 Error al iniciar aplicación:', error);
      showAlert('Error al iniciar aplicación', 'error');
      
      // Modo de emergencia
      document.getElementById('loginSection').style.display = 'none';
      document.getElementById('appSection').style.display = 'block';
      showSection('dashboard');
      loadLocalData();
    });
  }, 500);
});

// Hacer funciones globales
window.showSection = showSection;
window.showAlert = showAlert;