// Loads Harborview Hotel data from /api/catalog (same source of truth as /api/mcp),
// handles room category filtering, and toggles light/dark theme tokens.

const THEME_KEY = 'harborview-hotel-theme';
let allRooms = [];

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) {
    node.className = className;
  }
  if (text !== undefined) {
    node.textContent = text;
  }
  return node;
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const toggle = document.getElementById('theme-toggle');
  if (toggle) {
    const isDark = theme === 'dark';
    toggle.textContent = isDark ? 'Light' : 'Dark';
    toggle.setAttribute('aria-pressed', String(isDark));
  }
}

function initTheme() {
  const stored = (() => {
    try {
      return localStorage.getItem(THEME_KEY);
    } catch {
      return null;
    }
  })();
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  applyTheme(stored === 'dark' || stored === 'light' ? stored : prefersDark ? 'dark' : 'light');

  const toggle = document.getElementById('theme-toggle');
  toggle?.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Ignore storage errors in restricted browsing contexts.
    }
  });
}

function renderRooms(category = 'all') {
  const grid = document.getElementById('rooms-grid');
  if (!grid) {
    return;
  }
  const list = category === 'all' ? allRooms : allRooms.filter((room) => room.category === category);
  grid.replaceChildren();

  if (list.length === 0) {
    grid.append(el('p', 'loading-text', 'No rooms match this category.'));
    return;
  }

  for (const room of list) {
    const card = el('article', 'card');
    const img = document.createElement('img');
    img.src = room.image;
    img.alt = room.name;
    img.loading = 'lazy';

    const body = el('div', 'card-body');
    const top = el('div', 'card-top');
    top.append(
      el('h3', 'card-title', room.name),
      el('span', 'price-tag', `$${room.pricePerNightUsd}/night`),
    );

    const meta = el('p', 'card-meta', `Up to ${room.maxGuests} guests · ${room.sizeSqm} m² · ${room.bedType}`);
    const desc = el('p', 'card-desc', room.description);
    const chips = el('div', 'chip-row');
    for (const amenity of room.amenities.slice(0, 4)) {
      chips.append(el('span', 'chip', amenity));
    }

    body.append(top, meta, desc, chips);
    card.append(img, body);
    grid.append(card);
  }
}

function renderSurroundings(places) {
  const grid = document.getElementById('surroundings-grid');
  if (!grid) {
    return;
  }
  grid.replaceChildren();
  for (const place of places) {
    const card = el('article', 'card');
    const img = document.createElement('img');
    img.src = place.image;
    img.alt = place.name;
    img.loading = 'lazy';

    const body = el('div', 'card-body');
    const top = el('div', 'card-top');
    top.append(
      el('h3', 'card-title', place.name),
      el('span', 'price-tag', `${place.distanceKm} km`),
    );
    const meta = el('p', 'card-meta', `${place.type.toUpperCase()} · ${place.travelTime}`);
    const desc = el('p', 'card-desc', place.description);
    body.append(top, meta, desc);
    card.append(img, body);
    grid.append(card);
  }
}

function renderHotelInfo(hotel) {
  const summary = document.getElementById('hotel-summary');
  if (summary) {
    summary.textContent = hotel.summary;
  }
  const tagline = document.getElementById('footer-tagline');
  if (tagline) {
    tagline.textContent = hotel.tagline;
  }

  const amenities = document.getElementById('amenities-list');
  if (amenities) {
    amenities.replaceChildren(...hotel.amenities.map((item) => el('li', '', item)));
  }

  const policies = document.getElementById('policies-list');
  if (policies) {
    policies.replaceChildren(
      el('li', '', `Check-in: ${hotel.policies.checkIn}`),
      el('li', '', `Check-out: ${hotel.policies.checkOut}`),
      el('li', '', hotel.policies.breakfast),
      el('li', '', hotel.policies.parking),
    );
  }

  const contact = document.getElementById('contact-list');
  if (contact) {
    contact.replaceChildren(
      el('li', '', hotel.contact.address),
      el('li', '', `Phone: ${hotel.contact.phone}`),
      el('li', '', `Email: ${hotel.contact.email}`),
      el('li', '', hotel.contact.hours),
    );
  }
}

function initFilters() {
  const group = document.getElementById('room-filters');
  group?.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-category]');
    if (!button) {
      return;
    }
    for (const item of group.querySelectorAll('button[data-category]')) {
      item.classList.toggle('is-active', item === button);
    }
    renderRooms(button.dataset.category);
  });
}

async function loadCatalog() {
  try {
    const response = await fetch('/api/catalog');
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const { hotel, rooms, surroundings } = await response.json();
    allRooms = rooms;
    renderHotelInfo(hotel);
    renderRooms('all');
    renderSurroundings(surroundings);
  } catch (error) {
    console.error('Failed to load catalog:', error);
    const grid = document.getElementById('rooms-grid');
    if (grid) {
      grid.replaceChildren(el('p', 'loading-text', 'Could not load hotel data. Please refresh the page.'));
    }
  }
}

initTheme();
initFilters();
void loadCatalog();
