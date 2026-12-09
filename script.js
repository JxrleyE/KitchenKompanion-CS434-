function openCity(tab) {
  // Hide all elements with class="tabcontent" by default
  var i, tabcontent, tablinks;
  tabcontent = document.getElementsByClassName("tabcontent");

  for (i = 0; i < tabcontent.length; i++) {
    tabcontent[i].style.display = "none";
  }

  // Show the specific tab content
  document.getElementById(tab).style.display = "block";

//Update the recipies
  if (tab === "Recipes") updateRecipeCards();
}

// Get the element with id="defaultOpen" and click on it
document.getElementById("defaultOpen").click();


const buttons = document.querySelectorAll(".tablink");

for (let i = 0; i < buttons.length; i++) {
  buttons[i].addEventListener("click", function() {

    console.log("Clicked: ", buttons[i].innerText);

    const currActive = document.querySelector(".tablink.active");

      currActive.classList.remove("active");

      currIcon = currActive.querySelector("img");
      currIcon.src = currIcon.src.replace("-active.svg", "-inactive.svg")

      buttons[i].classList.add("active");

      newIcon = buttons[i].querySelector("img");
      newIcon.src = newIcon.src.replace("-inactive.svg", "-active.svg")
  });
}
const searchBar = document.getElementById("search_bar")

searchBar.addEventListener("input", function() {
    displayItems()
})

const UNIT_STEP = { g: 50, ml: 50 };
const COOKING_UNITS = ["cup", "tbsp", "tsp"];
const SHORT_UNITS = ["pcs", "oz", "lb", "g", "ml", "L", "tbsp", "tsp"];

const FOOD_UNITS = [
  ["egg", "egg"], ["garlic", "clove"], ["milk", "carton"], ["cream", "carton"], ["juice", "carton"],
  ["cheese", "oz"], ["parmesan", "oz"], ["butter", "stick"],
  ["chicken", "lb"], ["beef", "lb"], ["pork", "lb"], ["fish", "lb"], ["apple", "lb"],
  ["spinach", "bag"], ["lettuce", "bag"], ["peas", "bag"], ["rice", "bag"], ["chips", "bag"],
  ["pasta", "box"], ["cereal", "box"], ["tortilla", "pack"], ["bread", "loaf"],
  ["salsa", "jar"], ["pepper", "jar"], ["sauce", "jar"], ["beans", "can"], ["soup", "can"],
  ["cilantro", "bunch"], ["parsley", "bunch"], ["oil", "bottle"], ["water", "bottle"]
];

function guessUnit(name) {
  let lower = (name || "").toLowerCase();
  let match = FOOD_UNITS.find(pair => lower.includes(pair[0]));
  return match ? match[1] : "pcs";
}

function unitOf(item) {
  return item.unit || guessUnit(item.name);
}

function unitLabel(amount, unit) {
  if (amount === 1 || SHORT_UNITS.includes(unit)) return unit;
  if (unit === "loaf") return "loaves";
  if (unit === "box" || unit === "bunch") return unit + "es";
  return unit + "s";
}

function formatQuantity(amount, unit) {
  let rounded = Math.round(amount * 100) / 100;
  return rounded + " " + unitLabel(rounded, unit);
}

const defaultInventory = [
  { name: "Milk", quantity: 2, unit: "carton", location: "Fridge", expiration: "2026-10-29", owner: "Shared", category: "Dairy & Eggs" },
  { name: "Eggs", quantity: 12, unit: "egg", location: "Fridge", expiration: "2026-11-02", owner: "Mine", category: "Dairy & Eggs" },
  { name: "Cheese", quantity: 8, unit: "oz", location: "Fridge", expiration: "2026-11-10", owner: "Shared", category: "Dairy & Eggs" },
  { name: "Butter", quantity: 2, unit: "stick", location: "Fridge", expiration: "2026-12-01", owner: "Shared", category: "Dairy & Eggs" },
  { name: "Heavy Cream", quantity: 1, unit: "carton", location: "Fridge", expiration: "2026-11-06", owner: "Shared", category: "Dairy & Eggs" },
  { name: "Chicken", quantity: 1, unit: "lb", location: "Fridge", expiration: "2026-11-07", owner: "Mine", category: "Meat" },
  { name: "Spinach", quantity: 1, unit: "bag", location: "Fridge", expiration: "2026-11-05", owner: "Shared", category: "Produce" },
  { name: "Rice", quantity: 2, unit: "bag", location: "Pantry", expiration: "2027-02-15", owner: "Shared", category: "Pantry" },
  { name: "Pasta", quantity: 3, unit: "box", location: "Pantry", expiration: "2027-03-20", owner: "Mine", category: "Pantry" },
  { name: "Garlic", quantity: 6, unit: "clove", location: "Pantry", expiration: "2026-11-20", owner: "Shared", category: "Produce" },
  { name: "Tortillas", quantity: 1, unit: "pack", location: "Pantry", expiration: "2026-11-15", owner: "Shared", category: "Pantry" },
  { name: "Frozen Peas", quantity: 2, unit: "bag", location: "Freezer", expiration: "2027-01-10", owner: "Shared", category: "Frozen" }
];

let inventory = loadSavedArray("kk_inventory", defaultInventory);

function loadSavedArray(key, fallback) {
  try {
    const saved = localStorage.getItem(key);

    if (saved !== null) {
      const data = JSON.parse(saved);
      if (Array.isArray(data)) return data;
    }
  } catch (error) {
    console.warn("Could not load saved data:", error);
  }

  return JSON.parse(JSON.stringify(fallback));
}

function saveData() {
  try {
    localStorage.setItem("kk_inventory", JSON.stringify(inventory));
    localStorage.setItem("kk_shopping", JSON.stringify(shoppingItems));
    localStorage.setItem("kk_templates", JSON.stringify(shoppingTemplates));
  } catch (error) {
    console.warn("Could not save data:", error);
  }
}

let currentLocation = "Fridge";

let undoAction = null;
let undoTimer = null;

function showUndo(message, action) {
  undoAction = action;
  document.getElementById("undo_message").textContent = message;
  document.getElementById("undo_toast").style.display = "flex";
  clearTimeout(undoTimer);
  undoTimer = setTimeout(hideUndo, 6000);
}

function hideUndo() {
  document.getElementById("undo_toast").style.display = "none";
  undoAction = null;
}

function undoLast() {
  if (undoAction) undoAction();
  hideUndo();
}

function findDuplicate(name, location, unit) {
  return inventory.find(item =>
    item.name.toLowerCase() === name.toLowerCase() &&
    item.location === location &&
    (!unit || unitOf(item) === unit)
  );
}

function addToInventory(details) {
  let match = inventory.find(item =>
    item.name.toLowerCase() === details.name.toLowerCase() &&
    item.location === details.location &&
    unitOf(item) === details.unit &&
    (!details.expiration || !item.expiration || item.expiration === details.expiration)
  );
  if (!match) {
    inventory.push(details);
    return;
  }
  match.quantity = Math.round((match.quantity + details.quantity) * 100) / 100;
  if (!match.expiration) match.expiration = details.expiration;
  if (!match.category) match.category = details.category;
}

let editingItem = null;

function changeLocation(location) {

  currentLocation = location;

  hideForm();

  document.getElementById("locationTitle").textContent =
    location + " Items";

  let storageButtons = document.querySelectorAll(
    ".storage-buttons button"
  );

  for (let i = 0; i < storageButtons.length; i++) {
    if (storageButtons[i].textContent === location) {
      storageButtons[i].classList.add("active");
    } else {
      storageButtons[i].classList.remove("active");
    }
  }

  displayItems();
}

function expirationText(item) {
  if (!item.expiration) return { text: "No expiration date", status: "" };
  let today = new Date();
  today.setHours(0, 0, 0, 0);
  let parts = item.expiration.split("-");
  let days = Math.round((new Date(parts[0], parts[1] - 1, parts[2]) - today) / 86400000);

  if (days < 0) return { text: "Expired " + item.expiration, status: "expired" };
  if (days <= 3) return { text: "Expires in " + days + (days === 1 ? " day" : " days"), status: "expiring-soon" };
  return { text: "Expires: " + item.expiration, status: "" };
}

function displayItems() {

  let list = document.getElementById("inventoryList");
  list.innerHTML = "";
  let user_search = searchBar.value.toLowerCase()
  let count = 0

 
  for (let i = 0; i < inventory.length; i++) {

    let item = inventory[i];

    if (item.location === currentLocation && item.name.toLowerCase().includes(user_search)) {
      count++

      let exp = expirationText(item);

      let card = document.createElement("div");
      card.className = "food-card " + exp.status;  

      let info = document.createElement("div");
      info.className = "food_info";
      info.addEventListener("click", function() { showForm(item); });  

      let nameRow = document.createElement("div");
      nameRow.className = "food_name_row";

      let name = document.createElement("h4");
      name.textContent = item.name;

      let owner = document.createElement("span");

      owner.className = "tag " + item.owner.toLowerCase();

      owner.textContent = item.owner;

      let expiration = document.createElement("p"); 

      expiration.textContent = exp.text;

      if (exp.status === "expiring-soon") expiration.className = "exp-soon";

      if (exp.status === "expired") expiration.className = "exp-expired";

      let quantity = document.createElement("p");

      quantity.className = "food_quantity";
      quantity.textContent = formatQuantity(item.quantity, unitOf(item));   

      nameRow.appendChild(name);
      nameRow.appendChild(owner);

      info.appendChild(nameRow);
      info.appendChild(expiration);
      card.appendChild(info);

      let controls = document.createElement("div");
      controls.className = "qty-controls";

      let step = UNIT_STEP[unitOf(item)] || 1;

      let minus = document.createElement("button");
      minus.textContent = "−";
      minus.setAttribute("aria-label", "Use one " + item.name);
      
      minus.addEventListener("click", function() {
        if (item.quantity <= 0) return;

        if (item.quantity <= step) {
          zeroPrevious = item.quantity;
          item.quantity = 0;
          displayItems();
          setTimeout(function() { showZeroPrompt(item); }, 400);
          return;
        }

        item.quantity -= step;
        saveData();
        displayItems();
      });

      let plus = document.createElement("button");
      plus.textContent = "+";
      plus.setAttribute("aria-label", "Add one " + item.name);
      plus.addEventListener("click", function() {
        item.quantity += step;
        saveData();
        displayItems();
      });

      controls.appendChild(minus);
      controls.appendChild(quantity);
      controls.appendChild(plus);

      card.appendChild(controls);
      list.appendChild(card);
    }
  }

  if (count == 0) {
    list.innerHTML = "<p class='empty-message'>No matching items found</p>"
  }
}

// item running out logic
let zeroItem = null;
let zeroPrevious = 1;

function showZeroPrompt(item) {
  if (item.quantity !== 0) return;
  zeroItem = item;
  document.getElementById("zero_title").textContent = item.name + " ran out";
  document.getElementById("zero_prompt").style.display = "flex";
}

function cancelZero() {
  zeroItem.quantity = zeroPrevious;
  closeZeroPrompt();
  displayItems();
}

function closeZeroPrompt() {
  document.getElementById("zero_prompt").style.display = "none";
  zeroItem = null;
}

function finishZero(addToList) {
  let item = zeroItem;
  let index = inventory.indexOf(item);
  let previous = zeroPrevious;

  if (addToList) {
    addShoppingItem(item.name, UNIT_STEP[unitOf(item)] ? 500 : 1, unitOf(item), item.category || guessCategory(item.location), item.owner, "", item.location);
  }

  inventory.splice(index, 1);
  closeZeroPrompt();
  saveData();
  displayItems();

  if (!addToList) {
    showUndo(item.name + " removed", function() {
      item.quantity = previous;
      inventory.splice(index, 0, item);
      saveData();
      displayItems();
    });
  }
}

const addItem = document.getElementById("add_item");

const tagSelect = document.getElementById("new_owner");
const tagFields = document.getElementById("create_tag_fields");
const tagInput = document.getElementById("custom_tag_name");
let customTags = loadSavedArray("kk_custom_tags", []);

function addTagOption(tag) {
  if (Array.from(tagSelect.options).some(option => option.value.toLowerCase() === tag.toLowerCase())) return;
  let option = document.createElement("option");
  option.value = tag;
  option.textContent = tag;
  tagSelect.add(option, tagSelect.options.length - 1);
}

for (let tag of customTags) addTagOption(tag);
for (let item of inventory) {
  if (item.owner && item.owner !== "Mine" && item.owner !== "Shared") addTagOption(item.owner);
}

tagSelect.addEventListener("change", function() {
  tagFields.style.display = tagSelect.value === "create_tag" ? "block" : "none";
});

function createTag() {
  let tag = tagInput.value.trim();
  if (!tag) return;
  if (tag.toLowerCase() === "create_tag") return;
  addTagOption(tag);
  let option = Array.from(tagSelect.options).find(option => option.value.toLowerCase() === tag.toLowerCase());
  tagSelect.value = option.value;
  if (!customTags.some(saved => saved.toLowerCase() === tag.toLowerCase()) && tagSelect.value !== "Mine" && tagSelect.value !== "Shared") {
    customTags.push(tag);
    try { localStorage.setItem("kk_custom_tags", JSON.stringify(customTags)); }
    catch (error) { console.warn("Could not save tags:", error); }
  }
  tagInput.value = "";
  tagFields.style.display = "none";
}



const newNameInput = document.getElementById("new_name");
const newUnitSelect = document.getElementById("new_unit");
let unitChosen = false;

newUnitSelect.addEventListener("change", function() { unitChosen = true; });
newNameInput.addEventListener("input", function() {
  if (!editingItem && !unitChosen) newUnitSelect.value = guessUnit(newNameInput.value);
});

function showForm(item) {
  editingItem = item || null;
  unitChosen = false;

  if (editingItem) {
    document.getElementById("add_title").textContent = "Edit " + editingItem.name;
    document.getElementById("new_name").value = editingItem.name;
    document.getElementById("new_quantity").value = editingItem.quantity;
    document.getElementById("new_unit").value = unitOf(editingItem);
    document.getElementById("new_expiration").value = editingItem.expiration;
    addTagOption(editingItem.owner);
    document.getElementById("new_owner").value = editingItem.owner;
    document.getElementById("new_category").value =
      editingItem.category || guessCategory(editingItem.location);
    document.getElementById("add_submit").textContent = "Save";
    document.getElementById("delete_item").style.display = "block";
  } else {
    addItem.reset();
    document.getElementById("add_title").textContent =
      "Add to " + currentLocation;
    document.getElementById("add_submit").textContent = "Add";
    document.getElementById("delete_item").style.display = "none";
    document.getElementById("new_category").value = guessCategory(currentLocation);
  }
  tagFields.style.display = "none";
  tagInput.value = "";
  addItem.style.display = "block";
  document.getElementById("form_backdrop").style.display = "block";
}

function hideForm() {
  addItem.style.display = "none";
  document.getElementById("form_backdrop").style.display = "none";
  addItem.reset();
  tagFields.style.display = "none";
  tagInput.value = "";
  editingItem = null;
}

addItem.addEventListener("submit", function(event) {
  event.preventDefault();

  let name = document.getElementById("new_name").value.trim();
  if (name == "") return;

  if (tagSelect.value === "create_tag") {
    createTag();
    if (tagSelect.value === "create_tag") return;
  }

  let details = {
    name: name,
    quantity: Number(document.getElementById("new_quantity").value),
    unit: document.getElementById("new_unit").value,
    location: currentLocation,
    expiration: document.getElementById("new_expiration").value,
    owner: document.getElementById("new_owner").value,
    category: document.getElementById("new_category").value
  };

  if (editingItem) {
    details.location = editingItem.location;
    Object.assign(editingItem, details);  
  } else {
    let duplicate = findDuplicate(name, details.location);
    let where = " is already in your " + details.location + " (" + (duplicate ? formatQuantity(duplicate.quantity, unitOf(duplicate)) : "") + ").";

    if (!duplicate) {
      inventory.push(details);
    } else if (unitOf(duplicate) === details.unit && confirm(duplicate.name + where + " Add to it instead of creating a duplicate?")) {
      addToInventory(details);
    } else if (confirm(duplicate.name + where + " Add this as a separate item?")) {
      inventory.push(details);
    } else {
      return;
    }
  }

  searchBar.value = "";
  hideForm();
  saveData();
  displayItems();
});

function deleteEditingItem() {
  let item = editingItem;
  let index = inventory.indexOf(item);
  inventory.splice(index, 1);
  saveData();
  hideForm();
  displayItems();
  showUndo(item.name + " removed", function() {
    inventory.splice(index, 0, item);
    saveData();
    displayItems();
  });
}
changeLocation("Fridge");

// -----------------------------------
// SHOPPING TAB 
// -----------------------------------

const defaultShoppingItems = [
  { name: "Apples", quantity: 2, unit: "lb", category: "Produce", owner: "Mine", note: "Honeycrisp", checked: false },
  { name: "Milk", quantity: 1, unit: "carton", category: "Dairy & Eggs", owner: "Shared", note: "2%", checked: false },
  { name: "Pasta", quantity: 2, unit: "box", category: "Pantry", owner: "Shared", note: "", checked: false }
];

let shoppingItems = loadSavedArray("kk_shopping", defaultShoppingItems);
let shoppingTemplates = loadSavedArray("kk_templates", []);

const categories = ["Produce", "Dairy & Eggs", "Meat", "Pantry", "Frozen", "Other"];

const categoryToLocation = {
  "Produce": "Fridge", "Dairy & Eggs": "Fridge", "Meat": "Fridge",
  "Pantry": "Pantry", "Frozen": "Freezer", "Other": "Pantry"
};

function guessCategory(location) {
  if (location === "Freezer") return "Frozen";
  if (location === "Pantry") return "Pantry";
  if (location === "Fridge") return "Dairy & Eggs";
  return "Other";
}

const shoppingForm = document.getElementById("shoppingForm");
const shoppingInput = document.getElementById("shoppingInput");
const shoppingList = document.getElementById("shoppingList");
const shoppingUnit = document.getElementById("shoppingUnit");
let shoppingUnitChosen = false;

shoppingUnit.addEventListener("change", () => { shoppingUnitChosen = true; });
shoppingInput.addEventListener("input", () => {
  if (!shoppingUnitChosen) shoppingUnit.value = guessUnit(shoppingInput.value);
});
const shoppingToggle = document.getElementById("shoppingToggle");

let editingShoppingItem = null;

document.getElementById("shoppingCategory").addEventListener("change", event => {
  const location = document.getElementById("shoppingLocation");
  if (!location.value) location.value = categoryToLocation[event.target.value] || "Pantry";
});

function resetShoppingForm() {
  editingShoppingItem = null;
  shoppingInput.value = "";
  document.getElementById("shoppingQty").value = 1;
  shoppingUnit.value = "pcs";
  shoppingUnitChosen = false;
  document.getElementById("shoppingNote").value = "";
  document.getElementById("shoppingLocation").value = "";
  document.getElementById("shoppingSubmit").textContent = "Add";
}

function editShoppingItem(item) {
  resetShoppingForm();
  editingShoppingItem = item;
  shoppingInput.value = item.name;
  document.getElementById("shoppingQty").value = item.quantity;
  shoppingUnit.value = unitOf(item);
  shoppingUnitChosen = true;
  document.getElementById("shoppingCategory").value = item.category;
  document.getElementById("shoppingLocation").value = item.location || categoryToLocation[item.category] || "Pantry";
  const owner = document.getElementById("shoppingOwner");
  if (!Array.from(owner.options).some(option => option.value === item.owner)) {
    owner.add(new Option(item.owner, item.owner));
  }
  owner.value = item.owner;
  document.getElementById("shoppingNote").value = item.note || "";
  document.getElementById("shoppingSubmit").textContent = "Save";
  toggleShoppingForm(true);
}

function toggleShoppingForm(forceOpen) {
  const open = typeof forceOpen === "boolean" ? forceOpen : shoppingForm.hidden;
  if (!open) resetShoppingForm();
  shoppingForm.hidden = !open;
  shoppingToggle.setAttribute("aria-expanded", String(open));
  shoppingToggle.textContent = open ? "✕ Close" : "+ Add Item";
  if (open) shoppingInput.focus();
}

function addShoppingItem(name, quantity, unit, category, owner, note, location = categoryToLocation[category] || "Pantry") {
  let existing = shoppingItems.find(item =>
    item.name.toLowerCase() === name.toLowerCase() &&
    !item.checked &&
    unitOf(item) === unit &&
    (item.location || categoryToLocation[item.category] || "Pantry") === location
  );
  if (existing) {
    existing.quantity += quantity;
    existing.location = location;
  } else {
    shoppingItems.push({ name, quantity, unit, category, owner, note, location, checked: false });
  }
  saveData();
  displayShoppingItems();
}

function displayShoppingItems() {
  shoppingList.innerHTML = "";

  let left = shoppingItems.filter(item => !item.checked).length;
  let checked = shoppingItems.length - left;
  document.getElementById("shoppingSummary").textContent =
    left + (left === 1 ? " item" : " items") + " to buy" + (checked ? " · " + checked + " checked" : "");

  categories.forEach(category => {
    let group = shoppingItems.filter(item => item.category === category);
    if (group.length === 0) return;

    const header = document.createElement("li");
    header.className = "category-title";
    header.textContent = category;
    shoppingList.appendChild(header);

    group.forEach(item => {
      const index = shoppingItems.indexOf(item);
      const listItem = document.createElement("li");
      const checkbox = document.createElement("input");
      const label = document.createElement("label");
      const removeButton = document.createElement("button");
      const editButton = document.createElement("button");

      listItem.className = "shopping-item" + (item.checked ? " checked" : "");

      checkbox.type = "checkbox";
      checkbox.id = "shop_" + index;
      checkbox.checked = item.checked;
      checkbox.addEventListener("change", () => {
        item.checked = checkbox.checked;
        saveData();
        displayShoppingItems();
      });

      label.textContent = item.name;
      label.htmlFor = checkbox.id;

      const text = document.createElement("div");
      text.className = "item-text";
      const details = document.createElement("div");
      details.className = "item-details";
      details.innerHTML = "<span class='tag " + item.owner.toLowerCase() + "'>" + item.owner + "</span>";
      if (item.note) details.append(item.note);
      details.append(" · " + (item.location || categoryToLocation[item.category] || "Pantry"));
      text.append(label, details);

      const qty = document.createElement("span");
      qty.className = "item-qty";
      qty.textContent = formatQuantity(item.quantity, unitOf(item));

      removeButton.type = "button";
      removeButton.className = "remove-button";
      removeButton.textContent = "✕";
      removeButton.setAttribute("aria-label", "Remove " + item.name);
      removeButton.addEventListener("click", () => {
        shoppingItems.splice(index, 1);
        saveData();
        displayShoppingItems();
        showUndo(item.name + " removed from list", () => {
          shoppingItems.splice(index, 0, item);
          saveData();
          displayShoppingItems();
        });
      });

      editButton.type = "button";
      editButton.className = "edit-button";
      editButton.textContent = "✎";
      editButton.setAttribute("aria-label", "Edit " + item.name);
      editButton.addEventListener("click", () => editShoppingItem(item));

      listItem.append(checkbox, text, qty, editButton, removeButton);
      shoppingList.appendChild(listItem);
    });
  });

  if (shoppingItems.length === 0) {
    shoppingList.innerHTML = "<p class='empty-message'>Your list is empty.</p>";
  }

  document.getElementById("putAwayButton").style.display = checked ? "block" : "none";
}

let putAwayRows = [];

function putAwayItems() {
  const rows = document.getElementById("putawayRows");
  rows.replaceChildren();
  putAwayRows = [];

  shoppingItems.filter(item => item.checked).forEach(item => {
    const row = document.createElement("div");
    row.className = "putaway-row";

    const title = document.createElement("h4");
    title.textContent = item.name;

    const fields = document.createElement("div");
    fields.className = "putaway-fields";

    const amountLabel = document.createElement("label");
    amountLabel.append("Bought");
    const amountWrap = document.createElement("span");
    amountWrap.className = "putaway-amount";
    const amount = document.createElement("input");
    amount.type = "number";
    amount.min = "0";
    amount.max = item.quantity;
    amount.step = "any";
    amount.value = item.quantity;
    amountWrap.append(amount, "of " + formatQuantity(item.quantity, unitOf(item)));
    amountLabel.append(amountWrap);

    const locationLabel = document.createElement("label");
    locationLabel.append("Store in");
    const location = document.createElement("select");
    ["Fridge", "Pantry", "Freezer"].forEach(place => location.add(new Option(place, place)));
    location.value = item.location || categoryToLocation[item.category] || "Pantry";
    locationLabel.append(location);

    const expirationLabel = document.createElement("label");
    expirationLabel.append("Expires");
    const expiration = document.createElement("input");
    expiration.type = "date";
    expirationLabel.append(expiration);

    fields.append(amountLabel, locationLabel, expirationLabel);
    row.append(title, fields);
    rows.appendChild(row);
    putAwayRows.push({ item, amount, location, expiration });
  });

  document.getElementById("putaway_prompt").style.display = "flex";
}

function closePutAway() {
  document.getElementById("putaway_prompt").style.display = "none";
  putAwayRows = [];
}

function confirmPutAway() {
  putAwayRows.forEach(row => {
    const item = row.item;
    const quantity = Math.min(Math.max(Number(row.amount.value) || 0, 0), item.quantity);

    if (quantity > 0) {
      addToInventory({
        name: item.name,
        quantity: quantity,
        unit: unitOf(item),
        location: row.location.value,
        expiration: row.expiration.value,
        owner: item.owner,
        category: item.category
      });
    }

    const remaining = Math.round((item.quantity - quantity) * 100) / 100;
    if (remaining > 0) {
      item.quantity = remaining;
      item.checked = false;
    } else {
      shoppingItems.splice(shoppingItems.indexOf(item), 1);
    }
  });

  closePutAway();
  saveData();
  displayShoppingItems();
  displayItems();
}

shoppingForm.addEventListener("submit", event => {
  event.preventDefault();

  const item = shoppingInput.value.trim();
  if (!item) return;

  if (editingShoppingItem) {
    Object.assign(editingShoppingItem, {
      name: item,
      quantity: Number(document.getElementById("shoppingQty").value) || 1,
      unit: shoppingUnit.value,
      category: document.getElementById("shoppingCategory").value,
      owner: document.getElementById("shoppingOwner").value,
      note: document.getElementById("shoppingNote").value.trim(),
      location: document.getElementById("shoppingLocation").value
    });
    saveData();
    displayShoppingItems();
    toggleShoppingForm(false);
    return;
  }

  addShoppingItem(
    item,
    Number(document.getElementById("shoppingQty").value) || 1,
    document.getElementById("shoppingUnit").value,
    document.getElementById("shoppingCategory").value,
    document.getElementById("shoppingOwner").value,
    document.getElementById("shoppingNote").value.trim(),
    document.getElementById("shoppingLocation").value
  );

  resetShoppingForm();
});

displayShoppingItems();

const recipes = {
  alfredo: {
    title: "Alfredo Pasta", time: 30,
    dietary: ["Vegetarian"],
    ingredients: [
      { name: "Pasta", amount: 1, unit: "box" },
      { name: "Butter", amount: 1, unit: "stick" },
      { name: "Heavy Cream", amount: 1, unit: "carton" },
      { name: "Parmesan", amount: 2, unit: "oz" },
      { name: "Garlic", amount: 2, unit: "clove" },
      { name: "Black Pepper", amount: 1, unit: "tsp" }
    ],
    steps: ["Boil pasta until al dente.", "Melt butter and cook garlic for 1 minute.",
            "Add cream and simmer 3–4 minutes.", "Stir in parmesan and toss with pasta."]
  },
  omelet: {
    title: "Cheese Omelet", time: 15,
    dietary: ["Vegetarian", "Gluten-Free"],
    ingredients: [
      { name: "Eggs", amount: 3, unit: "egg" },
      { name: "Cheese", amount: 2, unit: "oz" },
      { name: "Butter", amount: 1, unit: "tbsp" },
      { name: "Milk", amount: 2, unit: "tbsp" },
      { name: "Spinach", amount: 1, unit: "cup" }
    ],
    steps: ["Whisk eggs with milk.", "Melt butter in a pan.",
            "Pour in eggs, add spinach and cheese.", "Fold and cook until set."]
  },
  tacos: {
    title: "Chicken Tacos", time: 25,
    dietary: [],
    ingredients: [
      { name: "Chicken", amount: 1, unit: "lb" },
      { name: "Tortillas", amount: 1, unit: "pack" },
      { name: "Onion", amount: 1, unit: "pcs" },
      { name: "Salsa", amount: 0.5, unit: "cup" },
      { name: "Lime", amount: 1, unit: "pcs" },
      { name: "Cilantro", amount: 1, unit: "bunch" },
      { name: "Cheese", amount: 4, unit: "oz" }
    ],
    steps: ["Cook the chicken 6–7 minutes per side.", "Slice chicken and dice onion.",
            "Warm the tortillas.", "Fill with chicken, salsa, cheese, cilantro and lime."]
  }
};

function findInventoryItem(name) {
  return inventory.find(item => item.name.toLowerCase() === name.toLowerCase() && item.quantity > 0);
}

function amountToBuy(ingredient) {
  let item = findInventoryItem(ingredient.name);
  if (!item) {
    if (COOKING_UNITS.includes(ingredient.unit)) return { amount: 1, unit: guessUnit(ingredient.name) };
    return { amount: ingredient.amount, unit: ingredient.unit };
  }
  if (unitOf(item) !== ingredient.unit) return { amount: 0, unit: ingredient.unit };
  return { amount: Math.max(0, Math.round((ingredient.amount - item.quantity) * 100) / 100), unit: ingredient.unit };
}

function getMissingIngredients(key) {
  return recipes[key].ingredients.filter(ingredient => amountToBuy(ingredient).amount > 0);
}

function updateRecipeCards() {
  document.querySelectorAll("#recipeList .recipe-card").forEach(card => {
    let key = card.getAttribute("onclick").match(/'(.+)'/)[1];
    let total = recipes[key].ingredients.length;
    let missing = getMissingIngredients(key);
    let status = card.querySelector(".ready, .almost-ready");

    if (missing.length === 0) {
      status.className = "ready";
      status.textContent = "✓ You have everything";
    } else {
      status.className = "almost-ready";
      status.textContent = "You have " + (total - missing.length) + " of " + total + " ingredients";
    }
  });
}

function searchRecipes() {
  const search = document.getElementById("recipeSearch")
    .value.trim().toLowerCase();

  const filter = document.getElementById("dietaryFilter").value;

  let visible = 0;

  document.querySelectorAll("#recipeList .recipe-card").forEach(card => {
    const title = card.querySelector("h4").textContent;
    const recipe = Object.values(recipes).find(r => r.title === title);

    const matchesSearch = title.toLowerCase().includes(search);

    const matchesDiet =
      filter === "All" ||
      (recipe && recipe.dietary.includes(filter));

    if (matchesSearch && matchesDiet) {
      card.style.display = "flex";
      visible++;
    } else {
      card.style.display = "none";
    }
  });

  document.getElementById("noRecipesMessage").style.display =
    visible === 0 ? "block" : "none";

  document.getElementById("clearRecipeFilters").hidden = !search && filter === "All";
}

function clearRecipeFilters() {
  document.getElementById("recipeSearch").value = "";
  document.getElementById("dietaryFilter").value = "All";
  searchRecipes();
  document.getElementById("recipeSearch").focus();
}

function showRecipe(key) {
  let recipe = recipes[key];
  let missing = getMissingIngredients(key);

  let html = "<button class='back-button' onclick='hideRecipe()'>‹ Back to recipes</button>";
  html += "<h2>" + recipe.title + "</h2>";
  html += "<p class='recipe-meta'>" + recipe.time + " min • " +
          (recipe.ingredients.length - missing.length) + " of " + recipe.ingredients.length + " ingredients in your kitchen</p>";

  html += "<h3>Ingredients</h3><ul class='ingredient-list'>";
  recipe.ingredients.forEach(ingredient => {
    let item = findInventoryItem(ingredient.name);
    let buy = amountToBuy(ingredient);
    let need = "Need " + formatQuantity(ingredient.amount, ingredient.unit);

    if (!item) {
      html += "<li class='missing-ingredient'>✕ " + ingredient.name + "<small>" + need + " · Not in your kitchen</small></li>";
    } else if (buy.amount > 0) {
      html += "<li class='partial-ingredient'>! " + ingredient.name + "<small>" + need + " · You have " +
              formatQuantity(item.quantity, unitOf(item)) + " · Buy " + formatQuantity(buy.amount, buy.unit) + "</small></li>";
    } else {
      html += "<li class='have-ingredient'>✓ " + ingredient.name + "<small>" + need + " · You have " +
              formatQuantity(item.quantity, unitOf(item)) + " in your " + item.location.toLowerCase() + "</small></li>";
    }
  });
  html += "</ul>";

  if (missing.length > 0) {
    html += "<button class='shopping-button' id='addMissingButton' onclick=\"addMissingToList('" + key + "')\">" +
            "Add " + missing.length + " missing to shopping list</button>";
  }

  html += "<h3>Steps</h3><ol class='recipe-steps'>";
  recipe.steps.forEach(step => { html += "<li>" + step + "</li>"; });
  html += "</ol>";

  document.getElementById("recipeDetails").innerHTML = html;
  document.getElementById("recipeList").style.display = "none";
  document.getElementById("recipeDetails").style.display = "block";
  document.getElementById("Recipes").scrollTop = 0;
}

function hideRecipe() {
  document.getElementById("recipeDetails").style.display = "none";
  document.getElementById("recipeList").style.display = "block";
}

function addMissingToList(key) {
  getMissingIngredients(key).forEach(ingredient => {
    let buy = amountToBuy(ingredient);
    let item = inventory.find(i => i.name.toLowerCase() === ingredient.name.toLowerCase());
    addShoppingItem(ingredient.name, buy.amount, buy.unit,
      item ? item.category || guessCategory(item.location) : "Other", "Shared",
      "For " + recipes[key].title, item ? item.location : undefined);
  });
  let button = document.getElementById("addMissingButton");
  button.outerHTML = "<div class='success-message'>✓ Added to your shopping list</div>";
}

updateRecipeCards();

// SAVED SHOPPING LISTS

function renderShoppingTemplates() {
  const picker = document.getElementById("templateSelect");
  picker.replaceChildren();

  const option = document.createElement("option");
  option.value = "";
  option.textContent = "Choose a saved list";
  picker.appendChild(option);

  shoppingTemplates.forEach((template, index) => {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = template.name;
    picker.appendChild(option);
  });
}

function saveShoppingTemplate() {
  const name = document.getElementById("templateName").value.trim();

  if (!name) {
    alert("Enter a name for your saved list.");
    return;
  }

  if (shoppingItems.length === 0) {
    alert("Add some groceries before saving a list.");
    return;
  }

  const items = shoppingItems.map(item => ({
    ...item,
    checked: false
  }));

  const existing = shoppingTemplates.findIndex(
    template => template.name.toLowerCase() === name.toLowerCase()
  );

  if (existing !== -1 &&
      !confirm("Replace the saved list named " + name + "?")) {
    return;
  }

  if (existing === -1) {
    shoppingTemplates.push({ name, items });
  } else {
    shoppingTemplates[existing] = { name, items };
  }

  saveData();
  renderShoppingTemplates();

  document.getElementById("templateName").value = "";
  alert("Shopping list saved!");
}

function loadShoppingTemplate() {
  const selected = document.getElementById("templateSelect").value;

  if (selected === "") {
    alert("Choose a saved list first.");
    return;
  }

  const template = shoppingTemplates[Number(selected)];

  if (!template) return;

  if (shoppingItems.length > 0 &&
      !confirm("Replace your current list (" + shoppingItems.length + " items) with \"" + template.name + "\"?")) {
    return;
  }

  const previous = shoppingItems;
  shoppingItems = template.items.map(item => ({
    ...item,
    checked: false
  }));

  saveData();
  displayShoppingItems();
  showUndo("Loaded " + template.name, () => {
    shoppingItems = previous;
    saveData();
    displayShoppingItems();
  });
}

function deleteShoppingTemplate() {
  const selected = document.getElementById("templateSelect").value;

  if (selected === "") {
    alert("Choose a saved list first.");
    return;
  }

  const index = Number(selected);
  const template = shoppingTemplates[index];

  if (!template ||
      !confirm("Delete saved list " + template.name + "?")) {
    return;
  }

  shoppingTemplates.splice(index, 1);

  saveData();
  renderShoppingTemplates();
}

renderShoppingTemplates();
