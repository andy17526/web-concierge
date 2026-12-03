(() => {
  'use strict';
  const COPY = {
    en: {
      skip: 'Skip to main content', back: 'Back to the collection', loading: 'Loading your experience…',
      enquire: 'Request information', availability: 'Availability confirmed personally, on request.',
      details_label: 'A closer look', about: 'About this experience', facts: 'At a glance',
      privacy: 'We show areas, never private addresses. Final details are confirmed before booking.',
      area: 'Approximate area', port: 'Approximate home port area', pending: 'To be confirmed',
      guests: 'Guest capacity', bedrooms: 'Bedrooms', car_class: 'Vehicle class', status: 'Availability',
      request: 'On request', fallback: 'Tell us your plans. We will confirm the features and arrangements for your dates personally.',
      not_found: 'We could not find this experience.', not_found_body: 'It may no longer be part of the collection. You can return to explore our current options.',
      error: 'We could not load this experience.', error_body: 'Please try again, or contact hello@vedara.eu.',
      retry: 'Try again', photo: 'Photo', type_villa: 'Private villa', type_yacht: 'Boat charter',
      type_watersport: 'Water experience', type_car_rental: 'Car rental',
      type_concierge_package: 'Concierge package', type_concierge_individual: 'Concierge service',
      standard: 'Standard', premium: 'Premium', luxury: 'Luxury'
    },
    es: {
      skip: 'Saltar al contenido principal', back: 'Volver a la colección', loading: 'Cargando tu experiencia…',
      enquire: 'Solicitar información', availability: 'Disponibilidad confirmada personalmente, bajo consulta.',
      details_label: 'Un poco más cerca', about: 'Sobre esta experiencia', facts: 'De un vistazo',
      privacy: 'Mostramos zonas, nunca direcciones privadas. Confirmamos los detalles antes de reservar.',
      area: 'Zona aproximada', port: 'Zona aproximada del puerto base', pending: 'Por confirmar',
      guests: 'Capacidad de huéspedes', bedrooms: 'Habitaciones', car_class: 'Clase de vehículo', status: 'Disponibilidad',
      request: 'A consultar', fallback: 'Cuéntanos tus planes. Confirmaremos personalmente las características y los detalles para tus fechas.',
      not_found: 'No encontramos esta experiencia.', not_found_body: 'Puede que ya no forme parte de la colección. Puedes volver para explorar las opciones actuales.',
      error: 'No pudimos cargar esta experiencia.', error_body: 'Inténtalo de nuevo o escríbenos a hello@vedara.eu.',
      retry: 'Reintentar', photo: 'Fotografía', type_villa: 'Villa privada', type_yacht: 'Chárter de barco',
      type_watersport: 'Experiencia acuática', type_car_rental: 'Alquiler de coche',
      type_concierge_package: 'Paquete concierge', type_concierge_individual: 'Servicio concierge',
      standard: 'Estándar', premium: 'Premium', luxury: 'Alta gama'
    },
    ar: {
      skip: 'انتقل إلى المحتوى الرئيسي', back: 'العودة إلى المجموعة', loading: 'جارٍ تحميل تجربتك…',
      enquire: 'طلب معلومات', availability: 'نؤكد التوافر شخصيًا عند الطلب.',
      details_label: 'نظرة أقرب', about: 'عن هذه التجربة', facts: 'لمحة سريعة',
      privacy: 'نعرض مناطق تقريبية وليس عناوين خاصة. نؤكد التفاصيل قبل الحجز.',
      area: 'منطقة تقريبية', port: 'منطقة الميناء التقريبية', pending: 'بانتظار التأكيد',
      guests: 'سعة الضيوف', bedrooms: 'غرف النوم', car_class: 'فئة السيارة', status: 'التوافر',
      request: 'عند الاستفسار', fallback: 'أخبرنا بخططك. سنؤكد شخصيًا المواصفات والترتيبات لتواريخك.',
      not_found: 'لم نعثر على هذه التجربة.', not_found_body: 'قد لا تكون ضمن المجموعة حاليًا. يمكنك العودة لاستكشاف الخيارات الحالية.',
      error: 'تعذر تحميل هذه التجربة.', error_body: 'حاول مجددًا أو تواصل عبر hello@vedara.eu.',
      retry: 'حاول مجددًا', photo: 'صورة', type_villa: 'فيلا خاصة', type_yacht: 'رحلة بالقارب',
      type_watersport: 'تجربة مائية', type_car_rental: 'تأجير سيارة',
      type_concierge_package: 'باقة كونسيرج', type_concierge_individual: 'خدمة كونسيرج',
      standard: 'عادية', premium: 'بريميوم', luxury: 'فاخرة'
    }
  };
  const params = new URLSearchParams(location.search);
  let lang = Object.hasOwn(COPY, params.get('lang')) ? params.get('lang') : 'en';
  let product = null;
  let failure = null;
  let loading = true;
  const match = location.pathname.match(/^\/experiencias\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/);
  const slug = match ? match[1] : '';
  const byId = id => document.getElementById(id);
  const localized = value => typeof value === 'string' ? value : value && (value[lang] || value.en);

  function safeImage(value) {
    if (typeof value !== 'string' || !value) return null;
    try {
      const url = new URL(value, location.origin);
      if (url.protocol === 'https:' || (url.origin === location.origin && url.protocol === location.protocol)) return url.href;
    } catch (_) { /* Invalid source: leave the photograph hidden. */ }
    return null;
  }

  function render() {
    const copy = COPY[lang];
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-detail]').forEach(element => {
      element.textContent = copy[element.dataset.detail];
    });
    document.querySelectorAll('[data-lang]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.lang === lang));
    });
    const home = new URL('/', location.origin);
    home.searchParams.set('lang', lang);
    byId('brandLink').href = home.pathname + home.search;
    if (product) home.hash = product.category === 'villa' ? 'villas' : product.category === 'yacht' ? 'yachts' : 'services';
    byId('backLink').href = home.pathname + home.search + home.hash;
    byId('pageStatus').hidden = !loading;
    byId('errorState').hidden = !failure;
    byId('product').hidden = !product || loading || Boolean(failure);
    if (failure) {
      const missing = failure === 'not_found';
      byId('errorTitle').textContent = missing ? copy.not_found : copy.error;
      byId('errorMessage').textContent = missing ? copy.not_found_body : copy.error_body;
      byId('retryButton').hidden = missing;
      document.title = `${missing ? copy.not_found : copy.error} · VEDARA`;
      return;
    }
    if (!product) return;
    document.title = `${product.title} · VEDARA`;
    const summary = localized(product.summary) || copy.fallback;
    document.querySelector('meta[name="description"]').content = summary;
    byId('productTitle').textContent = product.title;
    byId('productCategory').textContent = copy[`type_${product.category}`] || 'VEDARA';
    byId('productSummary').textContent = summary;
    byId('productDescription').textContent = localized(product.description) || summary;
    const areaLabel = product.category === 'yacht' ? copy.port : copy.area;
    byId('productArea').textContent = `${areaLabel} · ${product.zone || copy.pending}`;
    byId('imageCaption').textContent = `${copy.photo} · ${product.title}`;
    const image = safeImage(product.featured_image);
    byId('productImage').hidden = !image;
    byId('imageCaption').hidden = !image;
    if (image) {
      byId('productImage').src = image;
      byId('productImage').alt = product.title;
    }
    const request = new URL('/', location.origin);
    request.searchParams.set('product', product.slug);
    request.searchParams.set('lang', lang);
    request.hash = 'booking';
    byId('requestLink').href = request.pathname + request.search + request.hash;
    const facts = byId('productFacts');
    facts.replaceChildren();
    const addFact = (label, value) => {
      const row = document.createElement('div');
      row.className = 'fact';
      const term = document.createElement('dt');
      term.textContent = label;
      const detail = document.createElement('dd');
      detail.textContent = value;
      row.append(term, detail);
      facts.appendChild(row);
    };
    addFact(areaLabel, product.zone || copy.pending);
    addFact(copy.guests, product.max_guests || copy.request);
    if (product.bedrooms) addFact(copy.bedrooms, product.bedrooms);
    if (product.car_class) addFact(copy.car_class, copy[product.car_class] || product.car_class);
    addFact(copy.status, copy.request);
  }

  async function loadProduct() {
    loading = true;
    failure = null;
    render();
    if (!slug || slug.length > 100) {
      loading = false;
      failure = 'not_found';
      render();
      return;
    }
    try {
      const response = await fetch(`/api/search?listing=${encodeURIComponent(slug)}`);
      if (response.status === 404 || response.status === 400) {
        failure = 'not_found';
      } else {
        if (!response.ok) throw new Error('Listing unavailable');
        const json = await response.json();
        if (!json.ok || !json.data || json.data.slug !== slug) throw new Error('Invalid listing response');
        product = json.data;
      }
    } catch (_) {
      failure = 'network';
    }
    loading = false;
    render();
  }

  document.querySelectorAll('[data-lang]').forEach(button => {
    button.addEventListener('click', () => {
      lang = button.dataset.lang;
      const url = new URL(location.href);
      url.searchParams.set('lang', lang);
      history.replaceState(null, '', url.pathname + url.search);
      render();
    });
  });
  byId('retryButton').addEventListener('click', loadProduct);
  const canonical = document.createElement('link');
  canonical.rel = 'canonical';
  canonical.href = `https://www.vedara.eu/experiencias/${encodeURIComponent(slug)}`;
  document.head.appendChild(canonical);
  loadProduct();
})();
