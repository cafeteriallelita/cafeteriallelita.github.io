// Interacciones para menú móvil y dropdown accesible
document.addEventListener('DOMContentLoaded', () => {
	const nav = document.getElementById('primary-nav');
	const menuToggle = document.querySelector('.menu-toggle');
	const dropdownToggle = document.querySelector('.dropdown-toggle');
	const submenu = document.getElementById('submenu-carta');
	const accordionToggles = document.querySelectorAll('.accordion-toggle');
	const header = document.querySelector('.site-header');
	// Solo enlaces (excluye el botón .dropdown-toggle)
	const links = document.querySelectorAll('a.nav-link, a.submenu-link');
	const root = document.documentElement;
	const galleries = document.querySelectorAll('[data-gallery]');
	const body = document.body;

	// Redirige a Lunch solo la primera vez; si vuelven a Inicio ya no fuerza redirect
	const isHomePage = body?.classList.contains('page-home');
	const params = new URLSearchParams(window.location.search);
	const skipRedirect = params.get('redir') === 'off';
	const alreadyRedirected = sessionStorage.getItem('home-redirected') === 'true';
	if (isHomePage && !skipRedirect && !alreadyRedirected) {
		sessionStorage.setItem('home-redirected', 'true');
		window.location.replace('lunch.html');
		return;
	}

	const updateHeaderHeight = () => {
		if (!header) return;
		const height = header.offsetHeight;
		root.style.setProperty('--header-height', `${height}px`);
	};

	updateHeaderHeight();
	window.addEventListener('load', updateHeaderHeight, { once: true });

	// ---- Feedback táctil: pressed state ----
	const pressables = document.querySelectorAll('.pill-link, .nav-link, .submenu-link, .menu-toggle, .dropdown-toggle, .accordion-toggle');
	const addPressedHandlers = (el) => {
		const add = () => el.classList.add('is-pressed');
		const remove = () => el.classList.remove('is-pressed');
		el.addEventListener('pointerdown', add);
		el.addEventListener('pointerup', remove);
		el.addEventListener('pointerleave', remove);
		el.addEventListener('pointercancel', remove);
	};
	pressables.forEach(addPressedHandlers);

	const setNavOpen = (open) => {
		menuToggle?.setAttribute('aria-expanded', String(open));
		nav?.classList.toggle('nav--open', open);
		body?.classList.toggle('has-nav-open', open);
		if (!open) {
			dropdownToggle?.setAttribute('aria-expanded', 'false');
			submenu?.classList.remove('submenu--open');
		}
	};

	// Menú móvil: abrir/cerrar
	if (menuToggle && nav) {
		menuToggle.addEventListener('click', () => {
			const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
			setNavOpen(!expanded);
		});

		document.addEventListener('keydown', (event) => {
			if (event.key === 'Escape') {
				setNavOpen(false);
			}
		});
	}

	// Dropdown opcional de Carta
	if (dropdownToggle && submenu) {
		dropdownToggle.addEventListener('click', (event) => {
			event.preventDefault();
			const expanded = dropdownToggle.getAttribute('aria-expanded') === 'true';
			const next = !expanded;
			dropdownToggle.setAttribute('aria-expanded', String(next));
			submenu.classList.toggle('submenu--open', next);
		});
	}

	galleries.forEach((gallery) => {
		const track = gallery.querySelector('[data-gallery-track]');
		if (!track) return;
		const folder = (gallery.dataset.galleryFolder || '').replace(/\/$/, '');
		const startFile = (gallery.dataset.galleryStart || '').trim();
		let files = (gallery.dataset.galleryFiles || '')
			.split(',')
			.map((name) => name.trim())
			.filter(Boolean);
		const alts = (gallery.dataset.galleryAlts || '')
			.split(',')
			.map((alt) => alt.trim());

		if (!files.length) {
			gallery.setAttribute('hidden', '');
			return;
		}

		track.innerHTML = '';
		const slotCount = files.length >= 3 ? 3 : files.length;
		const slots = [];

		const createSlot = () => {
			const li = document.createElement('li');
			li.className = 'gallery-slide';
			const figure = document.createElement('figure');
			figure.className = 'gallery-figure';
			const img = document.createElement('img');
			img.loading = 'lazy';
			figure.appendChild(img);
			li.appendChild(figure);
			track.appendChild(li);
			slots.push({ li, img });
		};

		for (let i = 0; i < slotCount; i += 1) {
			createSlot();
		}

		const getImageData = (idx) => {
			const fileName = files[idx];
			const src = folder ? `${folder}/${fileName}` : fileName;
			const alt = (alts[idx] || fileName.replace(/[-_]/g, ' ').replace(/\.[^/.]+$/, '')).trim();
			return { src, alt };
		};

		let index = files.length === 1 ? 0 : files.length === 2 ? 0 : 1;
		if (startFile) {
			const found = files.indexOf(startFile);
			if (found >= 0) {
				index = files.length <= 2 ? 0 : found;
			}
		}

		const assignSlot = (slot, fileIndex, role) => {
			const { li, img } = slots[slot];
			const { src, alt } = getImageData(fileIndex);
			img.src = src;
			img.alt = alt;
			li.classList.remove('is-active', 'is-prev', 'is-next');
			if (role) li.classList.add(role);
		};

		const applyIndex = () => {
			const total = files.length;
			if (total === 1) {
				assignSlot(0, 0, 'is-active');
				return;
			}

			if (total === 2) {
				assignSlot(0, index, 'is-active');
				assignSlot(1, (index + 1) % total, 'is-next');
				return;
			}

			const prevIndex = (index - 1 + total) % total;
			const nextIndex = (index + 1) % total;
			assignSlot(0, prevIndex, 'is-prev');
			assignSlot(1, index, 'is-active');
			assignSlot(2, nextIndex, 'is-next');
		};

		const prevButton = gallery.querySelector('[data-gallery-prev]');
		const nextButton = gallery.querySelector('[data-gallery-next]');

		const step = (delta) => {
			if (files.length === 1) return;
			index = (index + delta + files.length) % files.length;
			if (files.length === 2) {
				index = index % files.length;
			}
			applyIndex();
		};

		prevButton?.addEventListener('click', () => step(-1));
		nextButton?.addEventListener('click', () => step(1));

		gallery.addEventListener('keydown', (event) => {
			if (event.key === 'ArrowLeft') {
				event.preventDefault();
				step(-1);
			} else if (event.key === 'ArrowRight') {
				event.preventDefault();
				step(1);
			}
		});

		applyIndex();
	});

	document.addEventListener('click', (e) => {
		if (!submenu || !dropdownToggle) return;
		const target = e.target;
		const clickedInside = submenu.contains(target) || dropdownToggle.contains(target);
		if (!clickedInside) {
			dropdownToggle.setAttribute('aria-expanded', 'false');
			submenu.classList.remove('submenu--open');
		}
	});

	// Cerrar menú móvil al seleccionar una opción
	if (nav && links.length) {
		links.forEach((a) => {
			a.addEventListener('click', () => {
				// Solo aplica en móvil
				if (window.innerWidth < 768) {
					setNavOpen(false);
				}
			});
		});
	}

	// Reset al cambiar a desktop
	window.addEventListener('resize', () => {
		if (window.innerWidth >= 768) {
			setNavOpen(false);
		}
		updateHeaderHeight();
	});

	// Acordeones de la carta
	accordionToggles.forEach((toggle) => {
		const panelId = toggle.getAttribute('aria-controls');
		const panel = panelId ? document.getElementById(panelId) : null;
		if (!panel) return;

		const closeToggle = (otherToggle) => {
			const otherPanelId = otherToggle.getAttribute('aria-controls');
			const otherPanel = otherPanelId ? document.getElementById(otherPanelId) : null;
			otherToggle.setAttribute('aria-expanded', 'false');
			otherPanel?.classList.remove('accordion--open');
			if (otherPanel) otherPanel.style.maxHeight = '0px';
		};

		const setState = (expanded) => {
			toggle.setAttribute('aria-expanded', String(expanded));
			panel.classList.toggle('accordion--open', expanded);
			panel.style.maxHeight = expanded ? `${panel.scrollHeight}px` : '0px';
		};

		// Mantener estado inicial si viene expandido en el HTML
		const initiallyOpen = toggle.getAttribute('aria-expanded') === 'true';
		if (initiallyOpen) {
			setState(true);
		}

		toggle.addEventListener('click', () => {
			const expanded = toggle.getAttribute('aria-expanded') === 'true';
			if (!expanded) {
				accordionToggles.forEach((other) => {
					if (other !== toggle) closeToggle(other);
				});
				setState(true);
			} else {
				setState(false);
			}
		});
	});

	// Imagen superior opcional para platos sólidos (usar data-image="...")
	const dishCardsWithImages = document.querySelectorAll('.dish-card[data-image]');
	dishCardsWithImages.forEach((card) => {
		const dishType = (card.dataset.dishType || 'solid').toLowerCase();
		if (dishType === 'liquid') return; // evitar aplicar a bebidas/comidas líquidas

		const imageSrc = (card.dataset.image || '').trim();
		if (!imageSrc) return;

		const nameFallback = card.querySelector('.dish-name')?.textContent?.trim() || 'Plato de la carta';
		const imageAlt = (card.dataset.imageAlt || nameFallback).trim();

		const media = document.createElement('div');
		media.className = 'dish-media';
		const img = document.createElement('img');
		img.loading = 'lazy';
		img.src = imageSrc;
		img.alt = imageAlt;
		media.appendChild(img);

		card.insertBefore(media, card.firstChild);
		card.classList.add('has-image');
		card.classList.remove('no-image');
	});

// Segundo bloque duplicado eliminado: la galería ya se gestiona con slots arriba.
});
