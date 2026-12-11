import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';

const { Client } = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const ENV_PATH = path.join(ROOT_DIR, '.env');
const DEMO_DIR = path.join(ROOT_DIR, 'public', 'images', 'demo');

const IMAGE_FILES = [
  {
    target: 'academic-books-bundle.jpg',
    title: 'Academic Textbook & Exam Guide Bundle',
    source: 'C:\\Users\\AL AMIN\\.gemini\\antigravity\\brain\\59bb72c4-a66a-443d-9def-e09a78bc8c99\\academic_books_bundle_1796977420937.jpg',
  },
  {
    target: 'premium-notebook-pen.jpg',
    title: 'Premium Navy Hardcover Notebook & Gold Pen',
    source: 'C:\\Users\\AL AMIN\\.gemini\\antigravity\\brain\\59bb72c4-a66a-443d-9def-e09a78bc8c99\\premium_notebook_pen_1796977440509.jpg',
  },
  {
    target: 'geometry-stationery-kit.jpg',
    title: 'Complete Student Geometry & Highlighter Kit',
    source: 'C:\\Users\\AL AMIN\\.gemini\\antigravity\\brain\\59bb72c4-a66a-443d-9def-e09a78bc8c99\\geometry_stationery_kit_1796977458150.jpg',
  },
  {
    target: 'led-study-lamp.jpg',
    title: 'Foldable Eye-Care LED Study Desk Lamp',
    source: 'C:\\Users\\AL AMIN\\.gemini\\antigravity\\brain\\59bb72c4-a66a-443d-9def-e09a78bc8c99\\led_study_lamp_1796977419638.jpg',
  },
  {
    target: 'scientific-calculator.jpg',
    title: 'Scientific Multi-Function Engineering Calculator',
    source: 'C:\\Users\\AL AMIN\\.gemini\\antigravity\\brain\\59bb72c4-a66a-443d-9def-e09a78bc8c99\\scientific_calculator_1796977432880.jpg',
  },
  {
    target: 'student-backpack.jpg',
    title: 'Water-Resistant Student Laptop Backpack',
    source: 'C:\\Users\\AL AMIN\\.gemini\\antigravity\\brain\\59bb72c4-a66a-443d-9def-e09a78bc8c99\\student_backpack_1796977459966.jpg',
  },
  {
    target: 'wireless-headphones.jpg',
    title: 'Wireless Over-Ear Study Headphones',
    source: 'C:\\Users\\AL AMIN\\.gemini\\antigravity\\brain\\59bb72c4-a66a-443d-9def-e09a78bc8c99\\wireless_headphones_1796977513894.jpg',
  },
  {
    target: 'insulated-bottle.jpg',
    title: 'Insulated Stainless Steel Thermal Bottle',
    source: 'C:\\Users\\AL AMIN\\.gemini\\antigravity\\brain\\59bb72c4-a66a-443d-9def-e09a78bc8c99\\insulated_bottle_1796977529047.jpg',
  },
  {
    target: 'smart-watch.jpg',
    title: 'Smart Fitness & Study Timer Watch',
    source: 'C:\\Users\\AL AMIN\\.gemini\\antigravity\\brain\\59bb72c4-a66a-443d-9def-e09a78bc8c99\\smart_watch_1796977421627.jpg',
  },
  {
    target: 'mechanical-keyboard.jpg',
    title: 'Compact 75% Wireless Mechanical Keyboard',
    source: 'C:\\Users\\AL AMIN\\.gemini\\antigravity\\brain\\59bb72c4-a66a-443d-9def-e09a78bc8c99\\mechanical_keyboard_1796977443711.jpg',
  },
  {
    target: 'hero-banner-1.jpg',
    title: 'Shikkha Nova Shop Hero Banner',
    source: 'C:\\Users\\AL AMIN\\.gemini\\antigravity\\brain\\59bb72c4-a66a-443d-9def-e09a78bc8c99\\hero_banner_1_1796977460192.jpg',
  },
  {
    target: 'hero-banner-2.jpg',
    title: 'Shikkha Nova Mega Flash Sale Banner',
    source: 'C:\\Users\\AL AMIN\\.gemini\\antigravity\\brain\\59bb72c4-a66a-443d-9def-e09a78bc8c99\\hero_banner_2_1796977475647.jpg',
  },
  {
    target: 'hero-banner-3.jpg',
    title: 'Shikkha Nova Stationery & Notebook Banner',
    source: 'C:\\Users\\AL AMIN\\.gemini\\antigravity\\brain\\59bb72c4-a66a-443d-9def-e09a78bc8c99\\hero_banner_3_1796978917102.jpg',
  },
  {
    target: 'hero-banner-4.jpg',
    title: 'Shikkha Nova Campus & Study Gear Banner',
    source: 'C:\\Users\\AL AMIN\\.gemini\\antigravity\\brain\\59bb72c4-a66a-443d-9def-e09a78bc8c99\\hero_banner_4_1796978934083.jpg',
  },
];

function loadEnv(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  const result = {};
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
    result[key] = val;
  }
  return result;
}

function buildDescription(summaryEn, summaryBn, bulletsEn, bulletsBn) {
  return {
    description: {
      summary: summaryBn,
      blocks: [
        { id: 'b1', type: 'paragraph', content: summaryBn },
        { id: 'b2', type: 'bullet', content: bulletsBn },
      ],
    },
    description_en: {
      summary: summaryEn,
      blocks: [
        { id: 'b1', type: 'paragraph', content: summaryEn },
        { id: 'b2', type: 'bullet', content: bulletsEn },
      ],
    },
    description_bn: {
      summary: summaryBn,
      blocks: [
        { id: 'b1', type: 'paragraph', content: summaryBn },
        { id: 'b2', type: 'bullet', content: bulletsBn },
      ],
    },
  };
}

function syncImagesToPublic() {
  fs.mkdirSync(DEMO_DIR, { recursive: true });
  const mediaMeta = [];
  let copied = 0;

  for (const item of IMAGE_FILES) {
    const destPath = path.join(DEMO_DIR, item.target);
    if (fs.existsSync(item.source)) {
      fs.copyFileSync(item.source, destPath);
      copied++;
    } else if (!fs.existsSync(destPath)) {
      throw new Error(`Missing image file: neither ${item.source} nor ${destPath} exists.`);
    }
    const stats = fs.statSync(destPath);
    mediaMeta.push({
      title: item.title,
      filename: item.target,
      url: `/images/demo/${item.target}`,
      type: 'image/jpeg',
      size: `${Math.max(1, Math.round(stats.size / 1024))} KB`,
    });
  }

  return { copied, mediaMeta };
}

async function main() {
  loadEnv(ENV_PATH);
  const databaseUrl = process.env.DATABASE_URL;
  const companyId = process.env.NEXT_PUBLIC_COMPANY_ID || 'COMP-000001';

  if (!databaseUrl) {
    throw new Error('DATABASE_URL is missing in .env');
  }

  console.log(`Copying generated images to ${DEMO_DIR}...`);
  const { copied, mediaMeta } = syncImagesToPublic();
  console.log(`Prepared ${mediaMeta.length} studio images (${copied} copied).`);

  const client = new Client({
    connectionString: databaseUrl,
    ssl: { rejectUnauthorized: false },
  });

  await client.connect();
  console.log(`Connected to PostgreSQL. Seeding demo catalog for companyId=${companyId}...`);

  try {
    await client.query('BEGIN');

    // 1. Seed Categories (10 categories)
    const categories = [
      { name: 'Books & Guides', slug: 'books-and-guides', photo: '/images/demo/academic-books-bundle.jpg' },
      { name: 'Stationery & Pens', slug: 'stationery-and-pens', photo: '/images/demo/premium-notebook-pen.jpg' },
      { name: 'Study Gadgets', slug: 'study-gadgets', photo: '/images/demo/led-study-lamp.jpg' },
      { name: 'Bags & Accessories', slug: 'bags-and-accessories', photo: '/images/demo/student-backpack.jpg' },
      { name: 'Electronics', slug: 'electronics', photo: '/images/demo/wireless-headphones.jpg' },
      { name: 'Daily Essentials', slug: 'daily-essentials', photo: '/images/demo/insulated-bottle.jpg' },
      { name: 'Exam Essentials', slug: 'exam-essentials', photo: '/images/demo/geometry-stationery-kit.jpg' },
      { name: 'Smart Wearables', slug: 'smart-wearables', photo: '/images/demo/smart-watch.jpg' },
      { name: 'Office & Desk', slug: 'office-and-desk', photo: '/images/demo/mechanical-keyboard.jpg' },
      { name: 'Gift Combos', slug: 'gift-combos', photo: '/images/demo/scientific-calculator.jpg' },
    ];

    const categoryMap = new Map();
    for (const cat of categories) {
      const res = await client.query(
        `INSERT INTO "tbl_categories" ("name", "slug", "isActive", "photo", "companyId", "createdAt", "updatedAt", "deletedAt")
         VALUES ($1, $2, true, $3, $4, NOW(), NOW(), NULL)
         ON CONFLICT ("slug") DO UPDATE SET
           "name" = EXCLUDED."name",
           "photo" = EXCLUDED."photo",
           "isActive" = true,
           "companyId" = EXCLUDED."companyId",
           "deletedAt" = NULL,
           "updatedAt" = NOW()
         RETURNING "id", "slug"`,
        [cat.name, cat.slug, cat.photo, companyId],
      );
      categoryMap.set(res.rows[0].slug, res.rows[0].id);
    }

    // 2. Seed 11 Products across all 10 categories (including 5 Flash Sale items)
    const now = new Date();
    const flashEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const products = [
      {
        sku: 'SN-BOOK-001',
        name: 'Academic Textbook & Exam Guide Bundle',
        name_en: 'Academic Textbook & Exam Guide Bundle',
        name_bn: 'একাডেমিক টেক্সটবুক ও এক্সাম গাইড বান্ডেল',
        categorySlug: 'books-and-guides',
        image: '/images/demo/academic-books-bundle.jpg',
        price: 850,
        discountPrice: 720,
        isFlashSell: true,
        flashSellPrice: 620,
        stock: 60,
        sold: 84,
        ...buildDescription(
          'Comprehensive hardcover academic textbooks and curated exam guide collection designed for university and board exam preparation.',
          'বোর্ড পরীক্ষা ও বিশ্ববিদ্যালয় প্রস্তুতির জন্য প্রিমিয়াম হার্ডকভার একাডেমিক বই এবং সাজানো এক্সাম গাইড বান্ডেল।',
          ['Premium hardcover binding', 'Updated syllabus & practice sets', 'Clear print & diagrams'],
          ['মজবুত হার্ডকভার বাইন্ডিং', 'আপডেটেড সিলেবাস ও প্র্যাকটিস সেট', 'ঝকঝকে প্রিন্ট ও স্পষ্ট ডায়াগ্রাম'],
        ),
      },
      {
        sku: 'SN-STAT-002',
        name: 'Premium Navy Hardcover Notebook & Gold Pen',
        name_en: 'Premium Navy Hardcover Notebook & Gold Pen',
        name_bn: 'প্রিমিয়াম নেভি হার্ডকভার নোটবুক ও ফাউন্টেন পেন',
        categorySlug: 'stationery-and-pens',
        image: '/images/demo/premium-notebook-pen.jpg',
        price: 650,
        discountPrice: 520,
        isFlashSell: false,
        flashSellPrice: null,
        stock: 75,
        sold: 62,
        ...buildDescription(
          'Textured deep navy A5 hardcover notebook paired with a balanced brushed-gold fountain pen and satin ribbon bookmark.',
          'দৃষ্টিনন্দন গভীর নেভি ব্লু হার্ডকভার নোটবুক সাথে স্যাটিন বুকমার্ক ও গোল্ড-অ্যাকসেন্টেড ফাউন্টেন পেন।',
          ['120 GSM bleed-proof cream paper', 'Smooth-flow nib pen included', 'Ribbon bookmark & elastic closure'],
          ['১২০ জিএসএম কালি-নিরোধক উন্নত কাগজ', 'মসৃণ লেখা উপযোগী ফাউন্টেন পেন', 'রিবন বুকমার্ক ও ইলাস্টিক ক্লোজার'],
        ),
      },
      {
        sku: 'SN-STAT-003',
        name: 'Complete Student Geometry & Highlighter Kit',
        name_en: 'Complete Student Geometry & Highlighter Kit',
        name_bn: 'সম্পূর্ণ স্টুডেন্ট জ্যামিতি ও হাইলাইটার কিট',
        categorySlug: 'exam-essentials',
        image: '/images/demo/geometry-stationery-kit.jpg',
        price: 420,
        discountPrice: 340,
        isFlashSell: false,
        flashSellPrice: null,
        stock: 80,
        sold: 51,
        ...buildDescription(
          'All-in-one precision stainless steel compass, acrylic scale, mechanical pencils, eraser, and pastel highlighters in a durable navy case.',
          'মজবুত নেভি কেসে স্টেইনলেস স্টিল কম্পাস, স্কেল, মেকানিক্যাল পেন্সিল, ইরেজার ও প্যাস্টেল হাইলাইটারের পূর্ণাঙ্গ সেট।',
          ['Rust-proof metal compass & divider', 'Shatter-resistant clear ruler', 'Dual-tip soft highlighters'],
          ['মরিচারোধী স্টিল কম্পাস ও ডিভাইডার', 'মজবুত স্বচ্ছ অ্যাক্রিলিক স্কেল', 'চোখ-আরামদায়ক প্যাস্টেল হাইলাইটার'],
        ),
      },
      {
        sku: 'SN-TECH-004',
        name: 'Foldable Eye-Care LED Study Desk Lamp',
        name_en: 'Foldable Eye-Care LED Study Desk Lamp',
        name_bn: 'ফোল্ডেবল আই-কেয়ার এলইডি স্টাডি ডেস্ক ল্যাম্প',
        categorySlug: 'study-gadgets',
        image: '/images/demo/led-study-lamp.jpg',
        price: 1450,
        discountPrice: 1190,
        isFlashSell: true,
        flashSellPrice: 990,
        stock: 45,
        sold: 95,
        ...buildDescription(
          'Flicker-free adjustable LED study lamp with 3 color temperatures, touch dimming, and USB rechargeable battery for late-night study sessions.',
          'রাতের পড়াশোনার জন্য ফ্লিকার-মুক্ত ৩টি কালার মোড, টাচ ডিমিং এবং ইউএসবি রিচার্জেবল আই-কেয়ার ডেস্ক ল্যাম্প।',
          ['Eye-care flicker-free illumination', '3 brightness & color modes', 'Foldable portable design'],
          ['চোখের সুরক্ষায় ফ্লিকার-মুক্ত আলো', '৩টি ব্রাইটনেস ও কালার মোড', 'সহজে ভাঁজযোগ্য পোর্টেবল ডিজাইন'],
        ),
      },
      {
        sku: 'SN-TECH-005',
        name: 'Scientific Multi-Function Engineering Calculator',
        name_en: 'Scientific Multi-Function Engineering Calculator',
        name_bn: 'সায়েন্টিফিক মাল্টি-ফাংশন ইঞ্জিনিয়ারিং ক্যালকুলেটর',
        categorySlug: 'exam-essentials',
        image: '/images/demo/scientific-calculator.jpg',
        price: 1650,
        discountPrice: 1390,
        isFlashSell: false,
        flashSellPrice: null,
        stock: 40,
        sold: 47,
        ...buildDescription(
          'High-precision 417+ function natural textbook display scientific calculator ideal for SSC, HSC, and university engineering exams.',
          'এসএসসি, এইচএসসি ও ইঞ্জিনিয়ারিং পরীক্ষার উপযোগী ৪১৭+ ফাংশন সমৃদ্ধ ন্যাচারাল ডিসপ্লে সায়েন্টিফিক ক্যালকুলেটর।',
          ['Natural textbook equation display', '417+ scientific & matrix functions', 'Slide-on protective hard case'],
          ['ন্যাচারাল টেক্সটবুক ইকুয়েশন ডিসপ্লে', '৪১৭+ সায়েন্টিফিক ও ম্যাট্রিক্স ফাংশন', 'সুরক্ষামূলক হার্ড স্লাইড কেস'],
        ),
      },
      {
        sku: 'SN-BAG-006',
        name: 'Water-Resistant Student Laptop Backpack',
        name_en: 'Water-Resistant Student Laptop Backpack',
        name_bn: 'ওয়াটার-রেজিস্ট্যান্ট স্টুডেন্ট ল্যাপটপ ব্যাকপ্যাক',
        categorySlug: 'bags-and-accessories',
        image: '/images/demo/student-backpack.jpg',
        price: 2200,
        discountPrice: 1850,
        isFlashSell: true,
        flashSellPrice: 1690,
        stock: 35,
        sold: 76,
        ...buildDescription(
          'Ergonomic deep navy campus & laptop backpack featuring padded 15.6-inch sleeve, splash-proof Oxford fabric, and multiple book compartments.',
          '১৫.৬ ইঞ্চি প্যাডেড ল্যাপটপ স্লিভ ও ওয়াটার-রেজিস্ট্যান্ট অক্সফোর্ড ফ্যাব্রিকের তৈরি আরামদায়ক ক্যাম্পাস ব্যাকপ্যাক।',
          ['Fits laptops up to 15.6 inches', 'Water-repellent durable Oxford fabric', 'Breathable padded shoulder straps'],
          ['১৫.৬ ইঞ্চি পর্যন্ত ল্যাপটপ ধারণক্ষমতা', 'পানি-নিরোধক টেকসই অক্সফোর্ড কাপড়', 'আরামদায়ক প্যাডেড শোল্ডার স্ট্র্যাপ'],
        ),
      },
      {
        sku: 'SN-ELEC-007',
        name: 'Wireless Over-Ear Study Headphones',
        name_en: 'Wireless Over-Ear Study Headphones',
        name_bn: 'ওয়্যারলেস ওভার-ইয়ার স্টাডি হেডফোন',
        categorySlug: 'electronics',
        image: '/images/demo/wireless-headphones.jpg',
        price: 3200,
        discountPrice: 2650,
        isFlashSell: true,
        flashSellPrice: 2350,
        stock: 30,
        sold: 68,
        ...buildDescription(
          'Noise-isolating Bluetooth 5.3 over-ear headphones built for focused online classes, lectures, and distraction-free studying.',
          'অনলাইন ক্লাস ও মনোযোগী পড়াশোনার জন্য নয়েজ-আইসোলেশন সুবিধাযুক্ত ব্লুটুথ ৫.৩ ওভার-ইয়ার হেডফোন।',
          ['40-hour battery life per charge', 'Soft memory-foam ear cushions', 'Built-in clear lecture mic'],
          ['এক চার্জে ৪০ ঘণ্টা পর্যন্ত ব্যাটারি', 'নরম মেমোরি-ফোম ইয়ার কুশন', 'স্পষ্ট কথা বলার বিল্ট-ইন মাইক'],
        ),
      },
      {
        sku: 'SN-LIFE-008',
        name: 'Insulated Stainless Steel Thermal Bottle 750ml',
        name_en: 'Insulated Stainless Steel Thermal Bottle 750ml',
        name_bn: 'ইনসুলেটেড স্টেইনলেস স্টিল থার্মাল বোতল ৭৫০মিলি',
        categorySlug: 'daily-essentials',
        image: '/images/demo/insulated-bottle.jpg',
        price: 950,
        discountPrice: 780,
        isFlashSell: false,
        flashSellPrice: null,
        stock: 55,
        sold: 39,
        ...buildDescription(
          'Double-wall vacuum insulated 304 stainless steel bottle that keeps beverages hot for 12 hours and cold for 24 hours on campus.',
          'ক্যাম্পাস বা অফিসে ১২ ঘণ্টা গরম ও ২৪ ঘণ্টা ঠান্ডা পানি রাখার জন্য ডাবল-ওয়াল ৩০৪ স্টেইনলেস স্টিল থার্মাল বোতল।',
          ['Food-grade 304 stainless steel', 'Leak-proof matte navy powder coat', '750ml everyday capacity'],
          ['ফুড-গ্রেড ৩০৪ স্টেইনলেস স্টিল', 'লিক-প্রুফ ম্যাট নেভি ফিনিশ', '৭৫০ মিলি আদর্শ ধারণক্ষমতা'],
        ),
      },
      {
        sku: 'SN-ELEC-009',
        name: 'Smart Fitness & Study Timer Watch',
        name_en: 'Smart Fitness & Study Timer Watch',
        name_bn: 'স্মার্ট ফিটনেস ও স্টাডি টাইমার ওয়াচ',
        categorySlug: 'smart-wearables',
        image: '/images/demo/smart-watch.jpg',
        price: 2850,
        discountPrice: 2390,
        isFlashSell: true,
        flashSellPrice: 1990,
        stock: 28,
        sold: 44,
        ...buildDescription(
          'Minimalist AMOLED smartwatch with Pomodoro focus timers, daily step tracking, smart notifications, and 10-day battery endurance.',
          'পমোডোরো স্টাডি টাইমার, হেলথ ট্র্যাকিং এবং ১০ দিনের ব্যাটারি ব্যাকআপসহ প্রিমিয়াম অ্যামোলেড স্মার্টওয়াচ।',
          ['Crisp AMOLED touch display', 'Focus timer & class reminders', 'IP68 splash resistance'],
          ['উজ্জ্বল অ্যামোলেড টাচ ডিসপ্লে', 'ফোকাস টাইমার ও রিমাইন্ডার সুবিধা', 'আইপি৬৮ ওয়াটার রেজিস্ট্যান্স'],
        ),
      },
      {
        sku: 'SN-ELEC-010',
        name: 'Compact 75% Wireless Mechanical Keyboard',
        name_en: 'Compact 75% Wireless Mechanical Keyboard',
        name_bn: 'কম্প্যাক্ট ৭৫% ওয়্যারলেস মেকানিক্যাল কিবোর্ড',
        categorySlug: 'office-and-desk',
        image: '/images/demo/mechanical-keyboard.jpg',
        price: 4200,
        discountPrice: 3650,
        isFlashSell: false,
        flashSellPrice: null,
        stock: 25,
        sold: 53,
        ...buildDescription(
          'Space-saving 75% dual-mode wireless mechanical keyboard with quiet tactile switches and crisp navy-crimson PBT keycaps for coding and writing.',
          'কোডিং ও অ্যাসাইনমেন্ট টাইপিংয়ের জন্য ডুয়াল-মোড ওয়্যারলেস মেকানিক্যাল কিবোর্ড, আরামদায়ক সুইচ ও পিবিটি কিক্যাপস।',
          ['Bluetooth & 2.4GHz wireless modes', 'Hot-swappable quiet switches', 'Dual-shot PBT keycaps'],
          ['ব্লুটুথ ও ২.৪ গিগাহার্জ ওয়্যারলেস মোড', 'হট-সোয়াপেবল আরামদায়ক সুইচ', 'টেকসই ডুয়াল-শট পিবিটি কিক্যাপ'],
        ),
      },
      {
        sku: 'SN-GIFT-011',
        name: 'Student Success Premium Gift Combo',
        name_en: 'Student Success Premium Gift Combo',
        name_bn: 'স্টুডেন্ট সাকসেস প্রিমিয়াম গিফট কম্বো',
        categorySlug: 'gift-combos',
        image: '/images/demo/premium-notebook-pen.jpg',
        price: 1550,
        discountPrice: 1290,
        isFlashSell: false,
        flashSellPrice: null,
        stock: 40,
        sold: 36,
        ...buildDescription(
          'Curated academic gift box featuring our deep navy hardcover journal, signature fountain pen, and precision geometry essentials—perfect for students and achievers.',
          'শিক্ষার্থী ও প্রিয়জনকে উপহার দেওয়ার জন্য নেভি হার্ডকভার জার্নাল, ফাউন্টেন পেন ও স্টাডি এক্সেসরিজের প্রিমিয়াম গিফট কম্বো বক্স।',
          ['Gift-ready executive presentation', 'Premium hardcover journal + pen', 'Ideal for awards & milestones'],
          ['আকর্ষণীয় গিফট-রেডি প্যাকেজিং', 'প্রিমিয়াম হার্ডকভার জার্নাল ও পেন', 'পুরস্কার ও বিশেষ দিনের সেরা উপহার'],
        ),
      },
    ];

    for (const p of products) {
      const categoryId = categoryMap.get(p.categorySlug);
      const imagesJson = JSON.stringify([
        { url: p.image, alt: p.name, isPrimary: true },
      ]);

      await client.query(
        `INSERT INTO "tbl_products" (
           "name", "name_en", "name_bn", "sku", "price", "discountPrice",
           "description", "description_en", "description_bn",
           "images", "thumbnail", "isActive", "status",
           "isFlashSell", "flashSellStartTime", "flashSellEndTime", "flashSellPrice",
           "stock", "newStock", "sold", "totalIncome", "isLowStock",
           "hasVariants", "unit", "companyId", "categoryId",
           "createdAt", "updatedAt", "deletedAt"
         )
         VALUES (
           $1, $2, $3, $4, $5, $6,
           $7::jsonb, $8::jsonb, $9::jsonb,
           $10, $11, true, 'published',
           $12, $13, $14, $15,
           $16, $16, $17, $18, false,
           false, 'Piece', $19, $20,
           NOW(), NOW(), NULL
         )
         ON CONFLICT ("sku") DO UPDATE SET
           "name" = EXCLUDED."name",
           "name_en" = EXCLUDED."name_en",
           "name_bn" = EXCLUDED."name_bn",
           "price" = EXCLUDED."price",
           "discountPrice" = EXCLUDED."discountPrice",
           "description" = EXCLUDED."description",
           "description_en" = EXCLUDED."description_en",
           "description_bn" = EXCLUDED."description_bn",
           "images" = EXCLUDED."images",
           "thumbnail" = EXCLUDED."thumbnail",
           "isActive" = true,
           "status" = 'published',
           "isFlashSell" = EXCLUDED."isFlashSell",
           "flashSellStartTime" = EXCLUDED."flashSellStartTime",
           "flashSellEndTime" = EXCLUDED."flashSellEndTime",
           "flashSellPrice" = EXCLUDED."flashSellPrice",
           "stock" = EXCLUDED."stock",
           "sold" = EXCLUDED."sold",
           "companyId" = EXCLUDED."companyId",
           "categoryId" = EXCLUDED."categoryId",
           "deletedAt" = NULL,
           "updatedAt" = NOW()`,
        [
          p.name,
          p.name_en,
          p.name_bn,
          p.sku,
          p.price,
          p.discountPrice,
          JSON.stringify(p.description),
          JSON.stringify(p.description_en),
          JSON.stringify(p.description_bn),
          imagesJson,
          p.image,
          p.isFlashSell,
          p.isFlashSell ? now : null,
          p.isFlashSell ? flashEnd : null,
          p.flashSellPrice,
          p.stock,
          p.sold,
          p.sold * (p.flashSellPrice || p.discountPrice || p.price),
          companyId,
          categoryId,
        ],
      );
    }

    // 3. Seed 4 Hero Banners
    const banners = [
      {
        title: 'Shikkha Nova Shop – বই ও শিক্ষা সামগ্রী',
        subtitle: 'একাডেমিক বই, প্রিমিয়াম স্টেশনারি ও স্টাডি গ্যাজেট এখন এক ঠিকানায়',
        imageUrl: '/images/demo/hero-banner-1.jpg',
        buttonText: 'এখনই কিনুন',
        buttonLink: '/products',
        order: 1,
      },
      {
        title: 'মেগা ফ্ল্যাশ সেল – ৪০% পর্যন্ত ছাড়!',
        subtitle: 'সীমিত সময়ের জন্য সেরা স্টাডি গ্যাজেট ও এক্সেসরিজ-এ বিশাল ডিসকাউন্ট',
        imageUrl: '/images/demo/hero-banner-2.jpg',
        buttonText: 'অফার দেখুন',
        buttonLink: '/flashSell',
        order: 2,
      },
      {
        title: 'প্রিমিয়াম স্টেশনারি ও নোটবুক কালেকশন',
        subtitle: 'মানসম্মত নোটবুক, কলম ও জ্যামিতি সেটে পড়াশোনা হোক আরও গুছানো',
        imageUrl: '/images/demo/hero-banner-3.jpg',
        buttonText: 'কালেকশন দেখুন',
        buttonLink: '/products?categories=Stationery%20%26%20Pens',
        order: 3,
      },
      {
        title: 'স্মার্ট ক্যাম্পাস ও স্টাডি গিয়ার',
        subtitle: 'ল্যাপটপ ব্যাকপ্যাক, আই-কেয়ার ডেস্ক ল্যাম্প ও ডেইলি এসেনশিয়ালস একসাথে',
        imageUrl: '/images/demo/hero-banner-4.jpg',
        buttonText: 'শপিং করুন',
        buttonLink: '/products?categories=Study%20Gadgets',
        order: 4,
      },
    ];

    for (const b of banners) {
      const existing = await client.query(
        `SELECT "id" FROM "tbl_banners" WHERE "companyId" = $1 AND "imageUrl" = $2 LIMIT 1`,
        [companyId, b.imageUrl],
      );
      if (existing.rows.length > 0) {
        await client.query(
          `UPDATE "tbl_banners"
           SET "title" = $1, "subtitle" = $2, "buttonText" = $3, "buttonLink" = $4,
               "isActive" = true, "order" = $5, "updatedAt" = NOW()
           WHERE "id" = $6`,
          [b.title, b.subtitle, b.buttonText, b.buttonLink, b.order, existing.rows[0].id],
        );
      } else {
        await client.query(
          `INSERT INTO "tbl_banners" ("title", "subtitle", "imageUrl", "buttonText", "buttonLink", "isActive", "order", "companyId", "createdAt", "updatedAt")
           VALUES ($1, $2, $3, $4, $5, true, $6, $7, NOW(), NOW())`,
          [b.title, b.subtitle, b.imageUrl, b.buttonText, b.buttonLink, b.order, companyId],
        );
      }
    }

    // 4. Seed Top Products Section & Carousel Items
    await client.query(
      `INSERT INTO "tbl_top_products_section" ("leftImageUrl", "rightImageUrl", "companyId", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, NOW(), NOW())
       ON CONFLICT ("companyId") DO UPDATE SET
         "leftImageUrl" = EXCLUDED."leftImageUrl",
         "rightImageUrl" = EXCLUDED."rightImageUrl",
         "updatedAt" = NOW()`,
      ['/images/demo/academic-books-bundle.jpg', '/images/demo/student-backpack.jpg', companyId],
    );

    const topItems = [
      {
        title: 'Foldable Eye-Care LED Study Lamp',
        desc: 'Flicker-free 3-mode rechargeable desk lamp for focused study sessions.',
        imageUrl: '/images/demo/led-study-lamp.jpg',
        order: 1,
      },
      {
        title: 'Wireless Over-Ear Study Headphones',
        desc: 'Crystal-clear lecture audio with 40-hour battery backup.',
        imageUrl: '/images/demo/wireless-headphones.jpg',
        order: 2,
      },
      {
        title: 'Compact 75% Wireless Mechanical Keyboard',
        desc: 'Dual-mode wireless tactile keyboard built for coding & notes.',
        imageUrl: '/images/demo/mechanical-keyboard.jpg',
        order: 3,
      },
    ];

    for (const item of topItems) {
      const existing = await client.query(
        `SELECT "id" FROM "tbl_top_products_items" WHERE "companyId" = $1 AND "imageUrl" = $2 LIMIT 1`,
        [companyId, item.imageUrl],
      );
      if (existing.rows.length > 0) {
        await client.query(
          `UPDATE "tbl_top_products_items"
           SET "title" = $1, "desc" = $2, "isActive" = true, "order" = $3, "updatedAt" = NOW()
           WHERE "id" = $4`,
          [item.title, item.desc, item.order, existing.rows[0].id],
        );
      } else {
        await client.query(
          `INSERT INTO "tbl_top_products_items" ("title", "desc", "imageUrl", "isActive", "order", "companyId", "createdAt", "updatedAt")
           VALUES ($1, $2, $3, true, $4, $5, NOW(), NOW())`,
          [item.title, item.desc, item.imageUrl, item.order, companyId],
        );
      }
    }

    // 5. Seed Media Library Records
    for (const m of mediaMeta) {
      const existing = await client.query(
        `SELECT "id" FROM "tbl_media" WHERE "companyId" = $1 AND "url" = $2 LIMIT 1`,
        [companyId, m.url],
      );
      if (existing.rows.length > 0) {
        await client.query(
          `UPDATE "tbl_media"
           SET "title" = $1, "type" = $2, "size" = $3, "filename" = $4, "updatedAt" = NOW()
           WHERE "id" = $5`,
          [m.title, m.type, m.size, m.filename, existing.rows[0].id],
        );
      } else {
        await client.query(
          `INSERT INTO "tbl_media" ("title", "type", "size", "url", "companyId", "filename", "createdAt", "updatedAt")
           VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())`,
          [m.title, m.type, m.size, m.url, companyId, m.filename],
        );
      }
    }

    // 6. Seed Storefront Policies (Terms, Privacy Policy, Refund & Return Policy)
    const policyDocs = [
      {
        table: 'tbl_terms_conditions',
        content: `
          <h2>১. একাউন্ট তৈরি ও গুগল সাইন-ইন</h2>
          <p><strong>Shikkha Nova Shop (শিক্ষা নোভা শপ)</strong>-এ একাউন্ট তৈরি বা Google Sign-In ব্যবহার করার সময় সঠিক ও হালনাগাদ তথ্য প্রদান করুন। লগইন তথ্য নিরাপদ রাখা আপনার দায়িত্ব।</p>
          <h2>২. অর্ডার, প্রাইস ও স্টক</h2>
          <p>সাইটে প্রদর্শিত মূল্য, ফ্ল্যাশ সেল ও স্টক তথ্য পরিবর্তনশীল। অর্ডার কনফার্মেশন SMS, ইমেইল বা ড্যাশবোর্ডের মাধ্যমে জানানো হবে।</p>
          <h2>৩. পেমেন্ট ও ডেলিভারি</h2>
          <p>ক্যাশ অন ডেলিভারি (COD), বিকাশ, নগদ ও অনুমোদিত অনলাইন পেমেন্ট গেটওয়ে সমর্থিত। নীলফামারী সদরসহ সারাদেশে ২৪–৭২ ঘণ্টা থেকে ২–৫ কর্মদিবসের মধ্যে ডেলিভারি করা হয়।</p>
          <h2>৪. রিটার্ন, রিফান্ড ও বই/গ্যাজেট শর্ত</h2>
          <p>বইয়ের প্রিন্টিং ত্রুটি, ভুল এডিশন বা ক্ষতিগ্রস্ত গ্যাজেটের ক্ষেত্রে ডেলিভারির ৩–৭ কর্মদিবসের মধ্যে রিটার্ন ও রিপ্লেসমেন্ট/রিফান্ড সুবিধা প্রযোজ্য।</p>
          <h2>৫. যোগাযোগ</h2>
          <p><strong>Shikkha Nova Shop</strong> — জুম্মাপাড়া, নীলফামারী সদর, নীলফামারী | হেল্পলাইন: ০১৭১২৫৯২৫১৯ | ইমেইল: shikkhanova@gmail.com</p>
        `.trim(),
      },
      {
        table: 'tbl_privacy_policy',
        content: `
          <h2>১. সংগৃহীত তথ্য ও Google Sign-In</h2>
          <p><strong>Shikkha Nova Shop</strong> অর্ডার ডেলিভারি ও অ্যাকাউন্ট পরিচালনার জন্য আপনার নাম, মোবাইল নম্বর, ইমেইল ও ডেলিভারি ঠিকানা সংগ্রহ করে। Google Sign-In ব্যবহার করলে শুধুমাত্র আপনার নাম, ইমেইল ও প্রোফাইল ছবি নেওয়া হয়।</p>
          <h2>২. পেমেন্ট ও ডেটা সিকিউরিটি</h2>
          <p>আমরা কখনোই কার্ড নম্বর বা ব্যাংকিং পিন সার্ভারে সংরক্ষণ করি না। সব অনলাইন পেমেন্ট HTTPS/SSL সুরক্ষিত সার্টিফায়েড গেটওয়ের মাধ্যমে সম্পন্ন হয়।</p>
          <h2>৩. থার্ড-পার্টি শেয়ারিং ও ডেলিভারি</h2>
          <p>শুধুমাত্র পণ্য ডেলিভারির জন্য কুরিয়ার পার্টনারের (Steadfast / Pathao / RedX) সাথে আপনার নাম, ফোন ও ঠিকানা শেয়ার করা হয়।</p>
          <h2>৪. ডেটা আপডেট ও ডিলিট অনুরোধ</h2>
          <p>আপনার তথ্য আপডেট বা ডিলিট করতে চাইলে যোগাযোগ করুন: <strong>০১৭১২৫৯২৫১৯</strong> অথবা <strong>shikkhanova@gmail.com</strong> (জুম্মাপাড়া, নীলফামারী সদর, নীলফামারী)।</p>
        `.trim(),
      },
      {
        table: 'tbl_refund_policy',
        content: `
          <h2>১. রিটার্ন সময়সীমা (৩–৭ কর্মদিবস)</h2>
          <p><strong>Shikkha Nova Shop</strong> থেকে পণ্য ডেলিভারি পাওয়ার ৩–৭ কর্মদিবসের মধ্যে ভুল পণ্য, প্রিন্টিং ত্রুটি বা ড্যামেজড আইটেমের জন্য রিটার্ন/রিপ্লেসমেন্ট আবেদন করা যাবে।</p>
          <h2>২. ক্যাটাগরি অনুযায়ী শর্ত</h2>
          <ul>
            <li><strong>বই ও একাডেমিক গাইড:</strong> পৃষ্ঠা ছেঁড়া, প্রিন্টিং ত্রুটি বা ভুল এডিশনে ফ্রি রিপ্লেসমেন্ট। বইয়ে লেখা বা দাগ থাকলে প্রযোজ্য নয়।</li>
            <li><strong>স্টেশনারি ও স্টাডি কিট:</strong> অক্ষত সিল ও অব্যবহৃত অবস্থায় রিটার্নযোগ্য।</li>
            <li><strong>স্টাডি গ্যাজেট ও ইলেকট্রনিক্স:</strong> অরিজিনাল বক্স, কেবল ও ওয়ারেন্টি কার্ডসহ ডিফেক্টিভ আইটেমে রিপ্লেস/রিফান্ড।</li>
          </ul>
          <h2>৩. রিফান্ড প্রক্রিয়া (৭–১০ কর্মদিবস)</h2>
          <p>পণ্য যাচাইয়ের পর ৭–১০ কর্মদিবসের মধ্যে বিকাশ, নগদ, ব্যাংক বা মূল পেমেন্ট মেথডে রিফান্ড সম্পন্ন হয়। সহায়তার জন্য: <strong>০১৭১২৫৯২৫১৯</strong> | <strong>shikkhanova@gmail.com</strong>।</p>
        `.trim(),
      },
    ];

    for (const pDoc of policyDocs) {
      const existing = await client.query(
        `SELECT "id" FROM "${pDoc.table}" WHERE "companyId" = $1 AND "deletedAt" IS NULL ORDER BY "id" DESC LIMIT 1`,
        [companyId],
      );
      if (existing.rows.length > 0) {
        await client.query(
          `UPDATE "${pDoc.table}" SET "content" = $1, "updatedAt" = NOW() WHERE "id" = $2`,
          [pDoc.content, existing.rows[0].id],
        );
      } else {
        await client.query(
          `INSERT INTO "${pDoc.table}" ("content", "companyId", "createdAt", "updatedAt") VALUES ($1, $2, NOW(), NOW())`,
          [pDoc.content, companyId],
        );
      }
    }

    // 7. Ensure Store SystemUser has Shikkha Nova Shop phone & location
    await client.query(
      `UPDATE "tbl_system_users"
       SET "phone" = COALESCE(NULLIF("phone", ''), '01712592519'),
           "branchLocation" = COALESCE(NULLIF("branchLocation", ''), 'জুম্মাপাড়া, নীলফামারী সদর, নীলফামারী'),
           "updatedAt" = NOW()
       WHERE "companyId" = $1`,
      [companyId],
    );

    await client.query('COMMIT');
    console.log('Seed completed successfully!');
    const flashSaleCount = products.filter((p) => p.isFlashSell).length;
    console.log(
      `Summary for ${companyId}: ${categories.length} categories, ${products.length} products (${flashSaleCount} Flash Sale), ${banners.length} banners, ${topItems.length} top product slides, ${mediaMeta.length} media items, 3 Shikkha Nova Shop policies.`,
    );
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed, rolled back transaction:', err);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
