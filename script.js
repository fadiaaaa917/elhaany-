// ELHAANY - plain JavaScript (no React)

// ---------- 1. PAGE NAVIGATION ----------
const pages = document.querySelectorAll(".page");
const navLinks = document.querySelectorAll(".nav-link");
const menuButton = document.getElementById("menuButton");
const mainNav = document.getElementById("mainNav");

function showPage(pageName) {
  pages.forEach(function(page) {
    page.classList.remove("active-page");
  });

  const selectedPage = document.getElementById(pageName);
  if (selectedPage) selectedPage.classList.add("active-page");

  navLinks.forEach(function(link) {
    link.classList.toggle("active", link.dataset.page === pageName);
  });

  mainNav.classList.remove("open");
  window.scrollTo(0, 0);

  // Leaflet maps need to recalculate their size after their page becomes visible.
  if (pageName === "nearby" && nearbyMap) {
    setTimeout(function() { nearbyMap.invalidateSize(); }, 100);
  }
}

document.querySelectorAll("[data-page]").forEach(function(button) {
  button.addEventListener("click", function(event) {
    event.preventDefault();
    showPage(button.dataset.page);
  });
});

menuButton.addEventListener("click", function() {
  mainNav.classList.toggle("open");
});

// ---------- 2. F1: SOS AND TOW TRUCK (MARIAM) ----------
let userLatitude = null;
let userLongitude = null;

function getCurrentLocation(messageElement) {
  if (!navigator.geolocation) {
    messageElement.textContent = "Geolocation is not supported by this browser.";
    return;
  }

  messageElement.textContent = "Getting your location...";
  navigator.geolocation.getCurrentPosition(
    function(position) {
      userLatitude = position.coords.latitude;
      userLongitude = position.coords.longitude;
      messageElement.textContent =
        "Location found: " + userLatitude.toFixed(4) + ", " + userLongitude.toFixed(4);
    },
    function() {
      messageElement.textContent = "Location permission was not granted. You can still use the demo.";
    }
  );
}

document.getElementById("getSosLocation").addEventListener("click", function() {
  getCurrentLocation(document.getElementById("sosLocation"));
});

const towDistance = document.getElementById("towDistance");
const towFare = document.getElementById("towFare");

function calculateTowFare() {
  const distance = Number(towDistance.value);
  if (distance <= 0 || !Number.isFinite(distance)) {
    towFare.textContent = "Enter a valid distance";
    return;
  }
  const total = 98 + (distance * 30);
  towFare.textContent = total.toFixed(2) + " EGP";
}

towDistance.addEventListener("input", calculateTowFare);
document.getElementById("towDestination").addEventListener("change", calculateTowFare);

document.getElementById("confirmTow").addEventListener("click", function() {
  const destination = document.getElementById("towDestination").value;
  document.getElementById("towMessage").textContent =
    "Demo request prepared for " + destination + ". No real tow truck was contacted.";
});

// ---------- 3. F2: ROADSIDE REPAIR (ALIA) ----------
const repairType = document.getElementById("repairType");
const fuelFields = document.getElementById("fuelFields");

repairType.addEventListener("change", function() {
  if (repairType.value === "fuel") {
    fuelFields.classList.remove("hidden");
  } else {
    fuelFields.classList.add("hidden");
  }
});

document.getElementById("calculateRepair").addEventListener("click", function() {
  let total = 0;
  const message = document.getElementById("repairMessage");

  if (repairType.value === "tire") {
    total = 210;
  } else if (repairType.value === "battery") {
    total = 180;
  } else {
    const litres = Number(document.getElementById("fuelLiters").value);
    if (!Number.isInteger(litres) || litres < 5 || litres > 30) {
      message.textContent = "Please enter a whole number between 5 and 30 litres.";
      document.getElementById("repairTotal").textContent = "—";
      return;
    }
    total = (litres * 17) + 60;
  }

  document.getElementById("repairTotal").textContent = total.toFixed(2) + " EGP";
  message.textContent = "Estimated price calculated successfully.";
});

// ---------- 4. F3: NEARBY SERVICES USING OPENSTREETMAP (KENZY) ----------
let nearbyMap = null;
let nearbyMarkers = [];
let nearbyPlaces = [];

function createNearbyMap(latitude, longitude) {
  if (!nearbyMap) {
    nearbyMap = L.map("nearbyMap").setView([latitude, longitude], 14);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(nearbyMap);
  } else {
    nearbyMap.setView([latitude, longitude], 14);
  }

  nearbyMarkers.forEach(function(marker) { marker.remove(); });
  nearbyMarkers = [];
  const userMarker = L.marker([latitude, longitude]).addTo(nearbyMap);
  userMarker.bindPopup("Your current location").openPopup();
  nearbyMarkers.push(userMarker);
}

function displayNearbyPlaces() {
  const searchText = document.getElementById("nearbySearch").value.toLowerCase();
  const category = document.getElementById("nearbyCategory").value;
  const resultsBox = document.getElementById("nearbyResults");
  resultsBox.innerHTML = "";

  const filteredPlaces = nearbyPlaces.filter(function(place) {
    const name = (place.tags.name || "Unnamed service").toLowerCase();
    const tagsText = JSON.stringify(place.tags).toLowerCase();
    const matchesSearch = name.includes(searchText) || tagsText.includes(searchText);

    let matchesCategory = true;
    if (category === "fuel") matchesCategory = place.tags.amenity === "fuel";
    if (category === "workshop") matchesCategory =
      place.tags.shop === "car_repair" || place.tags.amenity === "car_repair" ||
      place.tags.shop === "car" || place.tags.amenity === "vehicle_inspection";
    if (category === "tyres") matchesCategory =
      place.tags.shop === "tyres" || tagsText.includes("tyre") || tagsText.includes("tire");

    return matchesSearch && matchesCategory;
  });

  filteredPlaces.forEach(function(place) {
    const name = place.tags.name || "Unnamed service";
    const type = place.tags.amenity || place.tags.shop || "Local service";
    const card = document.createElement("article");
    card.className = "result-card";

    const title = document.createElement("b");
    title.textContent = name;
    const details = document.createElement("p");
    details.textContent = "Type: " + type;
    const address = document.createElement("p");
    address.textContent = place.tags["addr:street"] || "Address not listed in OpenStreetMap";

    card.appendChild(title);
    card.appendChild(details);
    card.appendChild(address);
    resultsBox.appendChild(card);

    const marker = L.marker([place.lat, place.lon]).addTo(nearbyMap);
    marker.bindPopup(name + " — " + type);
    nearbyMarkers.push(marker);
  });

  if (filteredPlaces.length === 0) {
    resultsBox.textContent = "No matching services found. Try another search or category.";
  }
}

document.getElementById("findNearby").addEventListener("click", function() {
  const status = document.getElementById("nearbyStatus");
  if (!navigator.geolocation) {
    status.textContent = "Your browser does not support location.";
    return;
  }

  status.textContent = "Finding your location...";
  navigator.geolocation.getCurrentPosition(async function(position) {
    const latitude = position.coords.latitude;
    const longitude = position.coords.longitude;
    createNearbyMap(latitude, longitude);
    status.textContent = "Searching OpenStreetMap for services within 5 km...";

    // Overpass API queries OpenStreetMap community data around the user's location.
    const query = `[out:json][timeout:25];(node(around:5000,${latitude},${longitude})[shop~"car|tyres|car_repair"];node(around:5000,${latitude},${longitude})[amenity~"fuel|car_repair"];way(around:5000,${latitude},${longitude})[shop~"car|tyres|car_repair"];way(around:5000,${latitude},${longitude})[amenity~"fuel|car_repair"];);out center tags;`;
    try {
      const response = await fetch("https://overpass-api.de/api/interpreter", {
        method: "POST",
        body: "data=" + encodeURIComponent(query)
      });
      if (!response.ok) throw new Error("Map service is busy.");
      const data = await response.json();

      nearbyPlaces = data.elements.map(function(element) {
        return {
          lat: element.lat || element.center.lat,
          lon: element.lon || element.center.lon,
          tags: element.tags || {}
        };
      });

      displayNearbyPlaces();
      status.textContent = "Found " + nearbyPlaces.length + " OpenStreetMap results. Search and filter below.";
    } catch (error) {
      status.textContent = "Could not load live results right now. Please try again later.";
    }
  }, function() {
    status.textContent = "Location permission was not granted. Please allow location access.";
  });
});

document.getElementById("nearbySearch").addEventListener("input", displayNearbyPlaces);
document.getElementById("nearbyCategory").addEventListener("change", displayNearbyPlaces);

// ---------- 5. F4: TRACKING AND CHAT DEMO (LILLY) ----------
document.getElementById("updateTracking").addEventListener("click", function() {
  const status = document.getElementById("trackingStatus");
  const eta = document.getElementById("eta");

  if (status.textContent.includes("assigned")) {
    status.textContent = "Technician is nearby (demo)";
    eta.textContent = "5 minutes";
  } else if (status.textContent.includes("nearby")) {
    status.textContent = "Technician has arrived (demo)";
    eta.textContent = "Arrived";
  } else {
    status.textContent = "Technician assigned (demo)";
    eta.textContent = "12 minutes";
  }
});

function sendChatMessage(messageText) {
  const cleanMessage = messageText.trim();
  if (cleanMessage === "") return;

  const message = document.createElement("p");
  message.className = "chat sent";
  message.textContent = cleanMessage;
  document.getElementById("chatMessages").appendChild(message);
  document.getElementById("chatMessages").scrollTop =
    document.getElementById("chatMessages").scrollHeight;
}

document.getElementById("sendChat").addEventListener("click", function() {
  const input = document.getElementById("chatInput");
  sendChatMessage(input.value);
  input.value = "";
});

document.getElementById("chatInput").addEventListener("keydown", function(event) {
  if (event.key === "Enter") document.getElementById("sendChat").click();
});

document.querySelectorAll(".chip").forEach(function(button) {
  button.addEventListener("click", function() {
    sendChatMessage(button.textContent);
  });
});

// ---------- 6. F5: MOBILE CAR WASH (HABIBA) ----------
const washPackage = document.getElementById("washPackage");
const washPromo = document.getElementById("washPromo");

function updateWashPrice() {
  let price = Number(washPackage.value);
  if (washPromo.value.trim().toUpperCase() === "ELHAANY20") price = price * 0.8;
  document.getElementById("washPrice").textContent = price.toFixed(2) + " EGP";
}

washPackage.addEventListener("change", updateWashPrice);
washPromo.addEventListener("input", updateWashPrice);

document.getElementById("bookWash").addEventListener("click", function() {
  const date = document.getElementById("washDate").value;
  const time = document.getElementById("washTime").value;
  const today = new Date().toISOString().split("T")[0];
  const message = document.getElementById("washMessage");

  if (!date || !time) {
    message.textContent = "Please select both a date and a time.";
  } else if (date < today) {
    message.textContent = "Please select today or a future date.";
  } else {
    message.textContent = "Your demo car wash booking is confirmed for " + date + " at " + time + ".";
  }
});

// ---------- 7. F5: MAINTENANCE BOOKING (JOUDY) ----------
document.getElementById("bookMaintenance").addEventListener("click", function() {
  const date = document.getElementById("maintenanceDate").value;
  const time = document.getElementById("maintenanceTime").value;
  const today = new Date().toISOString().split("T")[0];
  const message = document.getElementById("maintenanceMessage");

  if (!date || !time) {
    message.textContent = "Please select a date and time.";
  } else if (date < today) {
    message.textContent = "Please select a future date.";
  } else {
    message.textContent = "Demo maintenance booking confirmed for " + date + " at " + time + ".";
  }
});

// ---------- 8. F6: MY GARAGE (YOUSSEF AND FADIA) ----------
let vehicles = JSON.parse(localStorage.getItem("elhaanyVehicles")) || [
  { make: "SEAT", model: "Ibiza", year: 2025, plate: "4589" }
];

let serviceRecords = JSON.parse(localStorage.getItem("elhaanyServices")) || [
  { name: "Car wash", price: 144, date: "Previous service" },
  { name: "Battery jump-start", price: 120, date: "Previous service" }
];

function saveGarageData() {
  localStorage.setItem("elhaanyVehicles", JSON.stringify(vehicles));
  localStorage.setItem("elhaanyServices", JSON.stringify(serviceRecords));
}

function displayGarage() {
  const vehicleList = document.getElementById("vehicleList");
  vehicleList.innerHTML = "";
  document.getElementById("carCount").textContent =
    vehicles.length + (vehicles.length === 1 ? " vehicle" : " vehicles");

  vehicles.forEach(function(vehicle) {
    const card = document.createElement("div");
    card.className = "vehicle-card";
    const title = document.createElement("b");
    title.textContent = vehicle.year + " " + vehicle.make + " " + vehicle.model;
    const plate = document.createElement("p");
    plate.textContent = "License plate: " + vehicle.plate;
    card.appendChild(title);
    card.appendChild(plate);
    vehicleList.appendChild(card);
  });

  const history = document.getElementById("serviceHistory");
  history.innerHTML = "";
  serviceRecords.forEach(function(record) {
    const card = document.createElement("div");
    card.className = "history-card";
    const title = document.createElement("b");
    title.textContent = record.name;
    const details = document.createElement("p");
    details.textContent = record.price + " EGP · " + record.date;
    card.appendChild(title);
    card.appendChild(details);
    history.appendChild(card);
  });

  if (vehicles.length > 0) {
    document.getElementById("homeVehicle").textContent =
      vehicles[0].year + " " + vehicles[0].make + " " + vehicles[0].model;
    document.getElementById("homePlate").textContent = "Plate: " + vehicles[0].plate;
  }
}

document.getElementById("vehicleForm").addEventListener("submit", function(event) {
  event.preventDefault();

  const make = document.getElementById("carMake").value.trim();
  const model = document.getElementById("carModel").value.trim();
  const year = Number(document.getElementById("carYear").value);
  const plate = document.getElementById("carPlate").value.trim();
  const message = document.getElementById("garageMessage");

  if (!make || !model || !plate || !Number.isInteger(year) || year < 1990 || year > 2026) {
    message.textContent = "Enter all details and a valid year (1990–2026).";
    return;
  }

  vehicles.push({ make: make, model: model, year: year, plate: plate });
  saveGarageData();
  displayGarage();
  this.reset();
  message.textContent = "Vehicle saved successfully!";
});

document.getElementById("addDemoService").addEventListener("click", function() {
  serviceRecords.push({
    name: "Basic vehicle checkup",
    price: 250,
    date: new Date().toLocaleDateString()
  });
  saveGarageData();
  displayGarage();
});

// ---------- 9. FIRST PAGE LOAD ----------
displayGarage();
calculateTowFare();
