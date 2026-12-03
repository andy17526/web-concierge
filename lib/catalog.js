// Public, reviewed brochure data. No prices, private addresses or supplier contacts.
// Coordinates are shared area centres, never property coordinates.
const descriptions = require('./catalog-descriptions');

const zones = {
  santRafel: ['Sant Rafel', 38.961, 1.399],
  santJordi: ['Sant Jordi de ses Salines', 38.891, 1.395],
  canFurnet: ['Can Furnet', 38.947, 1.462],
  saCaleta: ['Sa Caleta', 38.869, 1.332],
  puigDenValls: ['Puig d’en Valls', 38.927, 1.432],
  capMartinet: ['Cap Martinet / Talamanca', 38.922, 1.467],
  sanJoseKm4: ['Carretera de Sant Josep · km 4', 38.9, 1.37],
  jesus: ['Jesús / Can Furnet', 38.94, 1.456],
  canBellotera: ['Can Bellotera / Sant Jordi', 38.899, 1.388],
  botafoch: ['Marina Botafoch · Ibiza', 38.916, 1.448]
};

const sources = [
  ['amazonico', 'Amazónico', 'AMAZONICO PDF .pdf', 'villa', 'santJordi', null, null,
    ['Mediterranean garden', 'Jardín mediterráneo', 'حديقة متوسطية']],
  ['can-goi', 'Can Goi', 'CAN GOI PDF .pdf', 'villa', null, 16, null,
    ['Pool, garden and tennis court', 'Piscina, jardín y pista de tenis', 'مسبح وحديقة وملعب تنس']],
  ['can-serra', 'Can Serra', 'Can_Serra_new_pictures_2027.pdf', 'villa', 'canFurnet', null, 6,
    ['Infinity pool and sea views', 'Piscina infinity y vistas al mar', 'مسبح لا متناهٍ وإطلالات بحرية']],
  ['villa-alen', 'Villa Alén', 'ELEN PDF.pdf', 'villa', 'santRafel', null, null,
    ['Infinity pool, guest house and gym', 'Piscina infinity, casa de invitados y gimnasio', 'مسبح لا متناهٍ وبيت ضيافة وصالة رياضية']],
  ['finca-ama', 'Finca Ama', 'finca-ama_compressed.pdf', 'villa', 'saCaleta', null, 4,
    ['Garden, pool and outdoor dining', 'Jardín, piscina y comedor al aire libre', 'حديقة ومسبح ومنطقة طعام خارجية']],
  ['paradise-puig-den-valls', 'Paradise · Puig d’en Valls', 'Paradise a Puig den Valls  4  EN.pdf', 'villa', 'puigDenValls', 6, 3,
    ['Private pool near Ibiza Town', 'Piscina privada cerca de Ibiza ciudad', 'مسبح خاص بالقرب من مدينة إيبيزا']],
  ['villa-valeria', 'Villa Valeria', 'VALERIA PDF .pdf', 'villa', 'capMartinet', 12, 6,
    ['Sea views, pool and terraces', 'Vistas al mar, piscina y terrazas', 'إطلالات بحرية ومسبح وتراسات']],
  ['villa-bali', 'Villa Bali', 'VILLA BALI PDF .pdf', 'villa', 'sanJoseKm4', null, 6,
    ['Pool, gym and private padel court', 'Piscina, gimnasio y pista de pádel privada', 'مسبح وصالة رياضية وملعب بادل خاص']],
  ['villa-boutique', 'Villa Boutique Ibiza', 'Villa Boutique ibiza_20240520_202835_0000.pdf', 'villa', 'jesus', 6, 3,
    ['Saltwater pool in a natural setting', 'Piscina de agua salada en un entorno natural', 'مسبح بمياه مالحة في بيئة طبيعية']],
  ['can-bellotera', 'Can Bellotera', 'VILLA CAN BELLOTERA .pdf', 'villa', 'canBellotera', null, 3,
    ['Pool, covered terraces and outdoor kitchen', 'Piscina, terrazas cubiertas y cocina exterior', 'مسبح وتراسات مغطاة ومطبخ خارجي']],
  ['villa-wave', 'Villa Wave', 'Villa Wave 2025.pdf', 'villa', 'capMartinet', null, 5,
    ['Sea views and outdoor living', 'Vistas al mar y espacios al aire libre', 'إطلالات بحرية ومساحات خارجية']],
  ['aqa-rebel-47', 'AQA Rebel 47', '8.1.- SACS AQA REBEL 47.pdf', 'yacht', null, 11, null,
    ['14.5 m · sun decks and swim platform', '14,5 m · solárium y plataforma de baño', '14.5 م · سطح شمسي ومنصة سباحة']],
  ['cnm-43', 'CNM Continental GT 43', 'CNM 43  Charter.pdf', 'yacht', 'botafoch', 11, null,
    ['13.15 m · cabin and bathroom', '13,15 m · cabina y baño', '13.15 م · مقصورة وحمام']],
  ['cranchi-50', 'Cranchi 50', 'Cranchi 50 .pdf', 'yacht', null, null, null,
    ['Ask us about this boat', 'Consulta las características de este barco', 'استفسر عن مواصفات هذا القارب']],
  ['fjord-41-xl', 'Fjord 41 XL', 'Fjord41XL-2026.pdf', 'yacht', null, null, null,
    ['Ask us about this boat', 'Consulta las características de este barco', 'استفسر عن مواصفات هذا القارب']],
  ['lukas-off-white', 'Lukas Off-White · Mangusta 72', 'LUKAS OFF WHITE.pdf new  (1).pdf', 'yacht', 'botafoch', 12, null,
    ['23 m · three cabins and three bathrooms', '23 m · tres cabinas y tres baños', '23 م · ثلاث مقصورات وثلاثة حمامات']],
  ['tranquility-iii', 'Tranquility III · Sunseeker Predator 68', 'TRANQUILITY sunseeker predator 68 eng.pdf', 'yacht', null, null, null,
    ['Outdoor relaxation and an en-suite master cabin', 'Descanso al aire libre y cabina principal con baño', 'استرخاء في الهواء الطلق ومقصورة رئيسية بحمام']]
];

const catalog = sources.map(([slug, title, sourceFile, category, zoneKey, maxGuests, bedrooms, summary], index) => {
  const zone = zones[zoneKey];
  return {
    id: `brochure-${index + 1}`,
    slug,
    title,
    category,
    zone: zone ? zone[0] : null,
    latitude: zone ? zone[1] : null,
    longitude: zone ? zone[2] : null,
    location_precision: zone ? 'area' : 'pending',
    availability_status: 'on_request',
    max_guests: maxGuests,
    bedrooms,
    featured_image: `/assets/catalog/${slug}.jpg`,
    summary: { en: summary[0], es: summary[1], ar: summary[2] },
    description: { en: descriptions[slug][0], es: descriptions[slug][1], ar: descriptions[slug][2] },
    sourceFile
  };
});

function publicCatalog() {
  return catalog.map(({ sourceFile, ...row }) => row);
}

module.exports = { catalog, publicCatalog };
