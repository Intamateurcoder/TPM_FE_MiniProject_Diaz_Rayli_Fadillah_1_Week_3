const API_URL = "https://fakestoreapi.com/products";

let productsState = [];
let editingProductId = null;

// DOM Elements
const productsGrid = document.getElementById("productsGrid");
const productCount = document.getElementById("productCount");
const searchInput = document.getElementById("searchInput");
const statusBanner = document.getElementById("statusBanner");

const openAddModalBtn = document.getElementById("openAddModalBtn");
const productModal = document.getElementById("productModal");
const closeModalBtn = document.getElementById("closeModalBtn");
const cancelModalBtn = document.getElementById("cancelModalBtn");
const submitModalBtn = document.getElementById("submitModalBtn");

const modalEyebrow = document.getElementById("modalEyebrow");
const modalTitle = document.getElementById("modalTitle");
const productForm = document.getElementById("productForm");

const productIdInput = document.getElementById("productId");
const titleInput = document.getElementById("productTitle");
const priceInput = document.getElementById("productPrice");
const categoryInput = document.getElementById("productCategory");
const imageInput = document.getElementById("productImage");
const descriptionInput = document.getElementById("productDescription");

const navItems = document.querySelectorAll(".nav-item");
const pageSections = document.querySelectorAll(".page-section");

function showStatus(message, isError = false) {
  statusBanner.textContent = message;
  statusBanner.classList.remove("hidden");
  statusBanner.classList.toggle("error", isError);
}

function hideStatus() {
  statusBanner.classList.add("hidden");
  statusBanner.classList.remove("error");
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = String(text ?? "");
  return div.innerHTML;
}

// READ: Fetch products from Fake Store API
async function fetchProducts() {
  showStatus("Loading products from Fake Store API...");
  try {
    const response = await fetch(API_URL);
    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }
    const data = await response.json();
    productsState = Array.isArray(data) ? data : [];
    hideStatus();
    renderProducts(getFilteredProducts());
  } catch (error) {
    showStatus(`Failed to load products: ${error.message}`, true);
  }
}

function getFilteredProducts() {
  const query = searchInput.value.trim().toLowerCase();
  if (!query) return productsState;

  return productsState.filter((item) => {
    const titleMatch = String(item.title || "").toLowerCase().includes(query);
    const categoryMatch = String(item.category || "").toLowerCase().includes(query);
    const descMatch = String(item.description || "").toLowerCase().includes(query);
    return titleMatch || categoryMatch || descMatch;
  });
}

function renderProducts(list) {
  productCount.textContent = `${list.length} products`;

  if (!list.length) {
    productsGrid.innerHTML = `
      <div class="status-banner" style="grid-column: 1 / -1;">
        No matching products found.
      </div>
    `;
    return;
  }

  productsGrid.innerHTML = list
    .map((product) => {
      const formattedPrice = Number(product.price || 0).toFixed(2);
      const fallbackImg = "https://via.placeholder.com/200x200?text=No+Image";

      return `
        <article class="product-card" data-id="${escapeHtml(product.id)}">
          <span class="category-badge">${escapeHtml(product.category)}</span>

          <div class="product-image-wrap">
            <img
              src="${escapeHtml(product.image)}"
              alt="${escapeHtml(product.title)}"
              onerror="this.onerror=null;this.src='${fallbackImg}';"
            />
          </div>

          <div>
            <h3 class="product-title">${escapeHtml(product.title)}</h3>
            <p class="product-price">$${formattedPrice}</p>
          </div>

          <p class="product-desc">${escapeHtml(product.description)}</p>

          <div class="card-footer">
            <button
              type="button"
              class="edit-btn"
              onclick="openEditModal(${Number(product.id)})"
              aria-label="Edit ${escapeHtml(product.title)}"
            >
              <span>✎</span>
              <span>Edit</span>
            </button>

            <button
              type="button"
              class="delete-btn"
              onclick="deleteProduct(${Number(product.id)})"
              aria-label="Delete ${escapeHtml(product.title)}"
              title="Delete product"
            >
              🗑
            </button>
          </div>
        </article>
      `;
    })
    .join("");
}

// Modal Controls
function openAddModal() {
  editingProductId = null;
  productForm.reset();
  productIdInput.value = "";
  modalEyebrow.textContent = "NEW INVENTORY";
  modalTitle.textContent = "Add product";
  submitModalBtn.textContent = "Add product";
  productModal.classList.remove("hidden");
  titleInput.focus();
}

window.openEditModal = function (id) {
  const target = productsState.find((item) => Number(item.id) === Number(id));
  if (!target) return;

  editingProductId = Number(target.id);
  productIdInput.value = target.id;
  titleInput.value = target.title || "";
  priceInput.value = target.price ?? "";
  descriptionInput.value = target.description || "";
  imageInput.value = target.image || "";

  // Ensure category option exists even if API returns an unexpected category
  const hasCategory = Array.from(categoryInput.options).some(
    (opt) => opt.value === target.category
  );
  if (!hasCategory && target.category) {
    const customOption = document.createElement("option");
    customOption.value = target.category;
    customOption.textContent = target.category;
    categoryInput.appendChild(customOption);
  }
  categoryInput.value = target.category || "electronics";

  modalEyebrow.textContent = "PRODUCT EDITOR";
  modalTitle.textContent = "Update product";
  submitModalBtn.textContent = "Save changes";
  productModal.classList.remove("hidden");
  titleInput.focus();
};

function closeModal() {
  productModal.classList.add("hidden");
  productForm.reset();
  editingProductId = null;
}

// CREATE & UPDATE via Fetch API
productForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const payload = {
    title: titleInput.value.trim(),
    price: parseFloat(priceInput.value),
    category: categoryInput.value,
    image: imageInput.value.trim(),
    description: descriptionInput.value.trim(),
  };

  if (!payload.title || Number.isNaN(payload.price) || !payload.image || !payload.description) {
    showStatus("Please fill in all required product fields.", true);
    return;
  }

  submitModalBtn.disabled = true;

  try {
    if (editingProductId !== null) {
      // UPDATE (PUT)
      const response = await fetch(`${API_URL}/${editingProductId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Failed to update product (HTTP ${response.status})`);
      }

      const updatedData = await response.json();
      productsState = productsState.map((item) =>
        Number(item.id) === editingProductId
          ? { ...item, ...payload, ...updatedData, id: editingProductId }
          : item
      );

      closeModal();
      renderProducts(getFilteredProducts());
      showStatus("Product updated successfully.");
    } else {
      // CREATE (POST)
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Failed to add product (HTTP ${response.status})`);
      }

      const createdData = await response.json();
      const maxExistingId = productsState.reduce(
        (max, item) => Math.max(max, Number(item.id) || 0),
        0
      );
      const newProduct = {
        ...payload,
        ...createdData,
        id: createdData?.id && createdData.id <= maxExistingId ? maxExistingId + 1 : createdData?.id || maxExistingId + 1,
      };

      productsState = [newProduct, ...productsState];
      closeModal();
      renderProducts(getFilteredProducts());
      showStatus("New product added successfully.");
    }
  } catch (error) {
    showStatus(error.message, true);
  } finally {
    submitModalBtn.disabled = false;
  }
});

// DELETE via Fetch API
window.deleteProduct = async function (id) {
  const target = productsState.find((item) => Number(item.id) === Number(id));
  const label = target ? `"${target.title}"` : "this product";
  const confirmed = window.confirm(`Are you sure you want to delete ${label}?`);
  if (!confirmed) return;

  try {
    const response = await fetch(`${API_URL}/${id}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      throw new Error(`Failed to delete product (HTTP ${response.status})`);
    }

    productsState = productsState.filter((item) => Number(item.id) !== Number(id));
    renderProducts(getFilteredProducts());
    showStatus("Product deleted successfully.");
  } catch (error) {
    showStatus(error.message, true);
  }
};

// Search & Navigation Listeners
searchInput.addEventListener("input", () => {
  renderProducts(getFilteredProducts());
});

openAddModalBtn.addEventListener("click", openAddModal);
closeModalBtn.addEventListener("click", closeModal);
cancelModalBtn.addEventListener("click", closeModal);

productModal.addEventListener("click", (event) => {
  if (event.target === productModal) {
    closeModal();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !productModal.classList.contains("hidden")) {
    closeModal();
  }
});

navItems.forEach((btn) => {
  btn.addEventListener("click", () => {
    const targetSection = btn.dataset.section;

    navItems.forEach((item) => item.classList.remove("active"));
    btn.classList.add("active");

    pageSections.forEach((section) => {
      section.classList.toggle("active", section.id === `section-${targetSection}`);
    });
  });
});

// Initial load
fetchProducts();