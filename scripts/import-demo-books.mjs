import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import pg from 'pg';

const { Client } = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const ENV_PATH = path.join(ROOT_DIR, '.env');
const DEMO_BOOKS_DIR = path.join(ROOT_DIR, 'DEMO-BOOK-PRODUCTS');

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
    result[key] = val;
  }
  return result;
}

const env = { ...loadEnv(ENV_PATH), ...process.env };

const BOOKS_MAP = {
  'Screenshot 2026-11-22 203659.png': { title_bn: 'English For Today - চতুর্থ শ্রেণি', title_en: 'English For Today - Class Four', classLevel: 'Class 4', subject: 'English', lang: 'English', price: 140, discountPrice: 110, pages: 108 },
  'Screenshot 2026-11-22 210202.png': { title_bn: 'চারুপাঠ - ষষ্ঠ শ্রেণি', title_en: 'Charupath - Class Six', classLevel: 'Class 6', subject: 'Bangla', lang: 'Bangla', price: 160, discountPrice: 125, pages: 124 },
  'Screenshot 2026-11-22 210251.png': { title_bn: 'আনন্দপাঠ (বাংলা দ্রুতপঠন) - ষষ্ঠ শ্রেণি', title_en: 'Anandapath (Bangla Rapid Reader) - Class Six', classLevel: 'Class 6', subject: 'Bangla', lang: 'Bangla', price: 130, discountPrice: 100, pages: 88 },
  'Screenshot 2026-11-22 210336.png': { title_bn: 'বাংলা ব্যাকরণ ও নির্মিতি - ষষ্ঠ শ্রেণি', title_en: 'Bangla Grammar & Composition - Class Six', classLevel: 'Class 6', subject: 'Bangla Grammar', lang: 'Bangla', price: 150, discountPrice: 120, pages: 112 },
  'Screenshot 2026-11-22 210414.png': { title_bn: 'English For Today - ষষ্ঠ শ্রেণি', title_en: 'English For Today - Class Six', classLevel: 'Class 6', subject: 'English', lang: 'English', price: 160, discountPrice: 125, pages: 136 },
  'Screenshot 2026-11-22 210446.png': { title_bn: 'English Grammar and Composition - ষষ্ঠ শ্রেণি', title_en: 'English Grammar and Composition - Class Six', classLevel: 'Class 6', subject: 'English Grammar', lang: 'English', price: 170, discountPrice: 135, pages: 148 },
  'Screenshot 2026-11-22 210546.png': { title_bn: 'গণিত - ষষ্ঠ শ্রেণি', title_en: 'Mathematics - Class Six', classLevel: 'Class 6', subject: 'Mathematics', lang: 'Bangla', price: 190, discountPrice: 150, pages: 184 },
  'Screenshot 2026-11-22 210626.png': { title_bn: 'তথ্য ও যোগাযোগ প্রযুক্তি - ষষ্ঠ শ্রেণি', title_en: 'ICT (Information & Communication Technology) - Class Six', classLevel: 'Class 6', subject: 'ICT', lang: 'Bangla', price: 140, discountPrice: 110, pages: 96 },
  'Screenshot 2026-11-22 210713.png': { title_bn: 'বাংলাদেশ ও বিশ্বপরিচয় - ষষ্ঠ শ্রেণি', title_en: 'Bangladesh & Global Studies - Class Six', classLevel: 'Class 6', subject: 'Social Science', lang: 'Bangla', price: 165, discountPrice: 130, pages: 140 },
  'Screenshot 2026-11-22 210758.png': { title_bn: 'বিজ্ঞান - ষষ্ঠ শ্রেণি', title_en: 'Science - Class Six', classLevel: 'Class 6', subject: 'Science', lang: 'Bangla', price: 175, discountPrice: 140, pages: 156 },
  'Screenshot 2026-11-22 210904.png': { title_bn: 'কৃষিশিক্ষা - ষষ্ঠ শ্রেণি', title_en: 'Agriculture Studies - Class Six', classLevel: 'Class 6', subject: 'Agriculture', lang: 'Bangla', price: 145, discountPrice: 115, pages: 104 },
  'Screenshot 2026-11-22 210945.png': { title_bn: 'ইসলাম শিক্ষা - ষষ্ঠ শ্রেণি', title_en: 'Islam & Moral Education - Class Six', classLevel: 'Class 6', subject: 'Islamic Studies', lang: 'Bangla', price: 140, discountPrice: 110, pages: 108 },
  'Screenshot 2026-11-22 211025.png': { title_bn: 'হিন্দুধর্ম শিক্ষা - ষষ্ঠ শ্রেণি', title_en: 'Hindu Religion Studies - Class Six', classLevel: 'Class 6', subject: 'Hindu Religion', lang: 'Bangla', price: 140, discountPrice: 110, pages: 100 },
  'Screenshot 2026-11-22 213812.png': { title_bn: 'সপ্তবর্ণা - সপ্তম শ্রেণি', title_en: 'Saptabarna - Class Seven', classLevel: 'Class 7', subject: 'Bangla', lang: 'Bangla', price: 165, discountPrice: 130, pages: 132 },
  'Screenshot 2026-11-22 213938.png': { title_bn: 'বাংলা ব্যাকরণ ও নির্মিতি - সপ্তম শ্রেণি', title_en: 'Bangla Grammar & Composition - Class Seven', classLevel: 'Class 7', subject: 'Bangla Grammar', lang: 'Bangla', price: 155, discountPrice: 125, pages: 116 },
  'Screenshot 2026-11-22 214104.png': { title_bn: 'English For Today - সপ্তম শ্রেণি', title_en: 'English For Today - Class Seven', classLevel: 'Class 7', subject: 'English', lang: 'English', price: 165, discountPrice: 130, pages: 140 },
  'Screenshot 2026-11-22 214235.png': { title_bn: 'English Grammar and Composition - সপ্তম শ্রেণি', title_en: 'English Grammar and Composition - Class Seven', classLevel: 'Class 7', subject: 'English Grammar', lang: 'English', price: 175, discountPrice: 140, pages: 152 },
  'Screenshot 2026-11-22 214417.png': { title_bn: 'গণিত - সপ্তম শ্রেণি', title_en: 'Mathematics - Class Seven', classLevel: 'Class 7', subject: 'Mathematics', lang: 'Bangla', price: 195, discountPrice: 155, pages: 192 },
  'Screenshot 2026-11-22 214537.png': { title_bn: 'ইসলাম ও নৈতিক শিক্ষা - সপ্তম শ্রেণি', title_en: 'Islam & Moral Education - Class Seven', classLevel: 'Class 7', subject: 'Islamic Studies', lang: 'Bangla', price: 145, discountPrice: 115, pages: 112 },
  'Screenshot 2026-11-22 214717.png': { title_bn: 'হিন্দুধর্ম ও নৈতিক শিক্ষা - সপ্তম শ্রেণি', title_en: 'Hindu Religion & Moral Education - Class Seven', classLevel: 'Class 7', subject: 'Hindu Religion', lang: 'Bangla', price: 145, discountPrice: 115, pages: 104 },
  'Screenshot 2026-11-22 214935.png': { title_bn: 'বিজ্ঞান - সপ্তম শ্রেণি', title_en: 'Science - Class Seven', classLevel: 'Class 7', subject: 'Science', lang: 'Bangla', price: 180, discountPrice: 145, pages: 160 },
  'Screenshot 2026-11-22 215126.png': { title_bn: 'কৃষিশিক্ষা - সপ্তম শ্রেণি', title_en: 'Agriculture Studies - Class Seven', classLevel: 'Class 7', subject: 'Agriculture', lang: 'Bangla', price: 150, discountPrice: 120, pages: 108 },
  'Screenshot 2026-11-22 215211.png': { title_bn: 'বাংলাদেশ ও বিশ্বপরিচয় - সপ্তম শ্রেণি', title_en: 'Bangladesh & Global Studies - Class Seven', classLevel: 'Class 7', subject: 'Social Science', lang: 'Bangla', price: 170, discountPrice: 135, pages: 144 },
  'Screenshot 2026-11-22 215251.png': { title_bn: 'তথ্য ও যোগাযোগ প্রযুক্তি - সপ্তম শ্রেণি', title_en: 'ICT (Information & Communication Technology) - Class Seven', classLevel: 'Class 7', subject: 'ICT', lang: 'Bangla', price: 145, discountPrice: 115, pages: 100 },
  'Screenshot 2026-11-22 225128.png': { title_bn: 'সাহিত্য-কণিকা - অষ্টম শ্রেণি', title_en: 'Sahitya Kanika - Class Eight', classLevel: 'Class 8', subject: 'Bangla', lang: 'Bangla', price: 170, discountPrice: 135, pages: 138 },
  'Screenshot 2026-11-22 225246.png': { title_bn: 'বাংলা ব্যাকরণ ও নির্মিতি - অষ্টম শ্রেণি', title_en: 'Bangla Grammar & Composition - Class Eight', classLevel: 'Class 8', subject: 'Bangla Grammar', lang: 'Bangla', price: 160, discountPrice: 128, pages: 120 },
  'Screenshot 2026-11-22 225347.png': { title_bn: 'English For Today - অষ্টম শ্রেণি', title_en: 'English For Today - Class Eight', classLevel: 'Class 8', subject: 'English', lang: 'English', price: 170, discountPrice: 135, pages: 144 },
  'Screenshot 2026-11-22 225505.png': { title_bn: 'English Grammar and Composition - অষ্টম শ্রেণি', title_en: 'English Grammar and Composition - Class Eight', classLevel: 'Class 8', subject: 'English Grammar', lang: 'English', price: 185, discountPrice: 148, pages: 164 },
  'Screenshot 2026-11-22 225612.png': { title_bn: 'গণিত - অষ্টম শ্রেণি', title_en: 'Mathematics - Class Eight', classLevel: 'Class 8', subject: 'Mathematics', lang: 'Bangla', price: 205, discountPrice: 165, pages: 204 },
  'Screenshot 2026-11-22 225653.png': { title_bn: 'ইসলাম শিক্ষা - অষ্টম শ্রেণি', title_en: 'Islam & Moral Education - Class Eight', classLevel: 'Class 8', subject: 'Islamic Studies', lang: 'Bangla', price: 150, discountPrice: 120, pages: 116 },
  'Screenshot 2026-11-22 225855.png': { title_bn: 'হিন্দুধর্ম শিক্ষা - অষ্টম শ্রেণি', title_en: 'Hindu Religion Studies - Class Eight', classLevel: 'Class 8', subject: 'Hindu Religion', lang: 'Bangla', price: 150, discountPrice: 120, pages: 108 },
  'Screenshot 2026-11-22 225940.png': { title_bn: 'বিজ্ঞান - অষ্টম শ্রেণি', title_en: 'Science - Class Eight', classLevel: 'Class 8', subject: 'Science', lang: 'Bangla', price: 185, discountPrice: 148, pages: 168 },
  'Screenshot 2026-11-22 230021.png': { title_bn: 'কৃষিশিক্ষা - অষ্টম শ্রেণি', title_en: 'Agriculture Studies - Class Eight', classLevel: 'Class 8', subject: 'Agriculture', lang: 'Bangla', price: 155, discountPrice: 125, pages: 112 },
  'Screenshot 2026-11-22 230106.png': { title_bn: 'বাংলাদেশ ও বিশ্বপরিচয় - অষ্টম শ্রেণি', title_en: 'Bangladesh & Global Studies - Class Eight', classLevel: 'Class 8', subject: 'Social Science', lang: 'Bangla', price: 175, discountPrice: 140, pages: 150 },
  'Screenshot 2026-11-22 230146.png': { title_bn: 'তথ্য ও যোগাযোগ প্রযুক্তি - অষ্টম শ্রেণি', title_en: 'ICT (Information & Communication Technology) - Class Eight', classLevel: 'Class 8', subject: 'ICT', lang: 'Bangla', price: 150, discountPrice: 120, pages: 104 },
  'Screenshot 2026-11-22 230738.png': { title_bn: 'বাংলা সাহিত্য - নবম ও দশম শ্রেণি', title_en: 'Bangla Literature - Classes Nine & Ten', classLevel: 'Class 9-10 (SSC)', subject: 'Bangla', lang: 'Bangla', price: 220, discountPrice: 175, pages: 236 },
  'Screenshot 2026-11-22 231945.png': { title_bn: 'বাংলা ভাষার ব্যাকরণ ও নির্মিতি - নবম ও দশম শ্রেণি', title_en: 'Bangla Grammar & Composition - Classes Nine & Ten', classLevel: 'Class 9-10 (SSC)', subject: 'Bangla Grammar', lang: 'Bangla', price: 210, discountPrice: 168, pages: 212 },
  'Screenshot 2026-11-22 232034.png': { title_bn: 'English For Today - নবম ও দশম শ্রেণি', title_en: 'English For Today - Classes Nine & Ten', classLevel: 'Class 9-10 (SSC)', subject: 'English', lang: 'English', price: 210, discountPrice: 168, pages: 196 },
  'Screenshot 2026-11-22 232105.png': { title_bn: 'English Grammar and Composition - নবম ও দশম শ্রেণি', title_en: 'English Grammar and Composition - Classes Nine & Ten', classLevel: 'Class 9-10 (SSC)', subject: 'English Grammar', lang: 'English', price: 240, discountPrice: 190, pages: 248 },
  'Screenshot 2026-11-22 232356.png': { title_bn: 'গণিত - নবম ও দশম শ্রেণি', title_en: 'Mathematics - Classes Nine & Ten', classLevel: 'Class 9-10 (SSC)', subject: 'Mathematics', lang: 'Bangla', price: 260, discountPrice: 210, pages: 296 },
  'Screenshot 2026-11-22 232441.png': { title_bn: 'তথ্য ও যোগাযোগ প্রযুক্তি - নবম ও দশম শ্রেণি', title_en: 'ICT - Classes Nine & Ten', classLevel: 'Class 9-10 (SSC)', subject: 'ICT', lang: 'Bangla', price: 165, discountPrice: 132, pages: 118 },
  'Screenshot 2026-11-22 232536.png': { title_bn: 'ভূগোল ও পরিবেশ - নবম ও দশম শ্রেণি', title_en: 'Geography & Environment - Classes Nine & Ten', classLevel: 'Class 9-10 (SSC)', subject: 'Geography', lang: 'Bangla', price: 195, discountPrice: 155, pages: 176 },
  'Screenshot 2026-11-22 232716.png': { title_bn: 'ইসলাম শিক্ষা - নবম ও দশম শ্রেণি', title_en: 'Islam & Moral Education - Classes Nine & Ten', classLevel: 'Class 9-10 (SSC)', subject: 'Islamic Studies', lang: 'Bangla', price: 185, discountPrice: 148, pages: 164 },
  'Screenshot 2026-11-22 232817.png': { title_bn: 'উচ্চতর গণিত - নবম ও দশম শ্রেণি', title_en: 'Higher Mathematics - Classes Nine & Ten', classLevel: 'Class 9-10 (SSC)', subject: 'Higher Mathematics', lang: 'Bangla', price: 270, discountPrice: 215, pages: 312 },
  'Screenshot 2026-11-22 233006.png': { title_bn: 'রসায়ন - নবম ও দশম শ্রেণি', title_en: 'Chemistry - Classes Nine & Ten', classLevel: 'Class 9-10 (SSC)', subject: 'Chemistry', lang: 'Bangla', price: 240, discountPrice: 192, pages: 244 },
  'Screenshot 2026-11-22 233122.png': { title_bn: 'পদার্থবিজ্ঞান - নবম ও দশম শ্রেণি', title_en: 'Physics - Classes Nine & Ten', classLevel: 'Class 9-10 (SSC)', subject: 'Physics', lang: 'Bangla', price: 250, discountPrice: 200, pages: 268 },
  'Screenshot 2026-11-22 233253.png': { title_bn: 'বাংলাদেশ ও বিশ্বপরিচয় - নবম ও দশম শ্রেণি', title_en: 'Bangladesh & Global Studies - Classes Nine & Ten', classLevel: 'Class 9-10 (SSC)', subject: 'Social Science', lang: 'Bangla', price: 220, discountPrice: 175, pages: 224 },
  'Screenshot 2026-11-22 233353.png': { title_bn: 'জীববিজ্ঞান - নবম ও দশম শ্রেণি', title_en: 'Biology - Classes Nine & Ten', classLevel: 'Class 9-10 (SSC)', subject: 'Biology', lang: 'Bangla', price: 245, discountPrice: 196, pages: 252 },
  'Screenshot 2026-11-22 233526.png': { title_bn: 'ব্যবসায় উদ্যোগ - নবম ও দশম শ্রেণি', title_en: 'Business Entrepreneurship - Classes Nine & Ten', classLevel: 'Class 9-10 (SSC)', subject: 'Business Studies', lang: 'Bangla', price: 195, discountPrice: 155, pages: 172 },
  'Screenshot 2026-11-22 233613.png': { title_bn: 'হিসাববিজ্ঞান - নবম ও দশম শ্রেণি', title_en: 'Accounting - Classes Nine & Ten', classLevel: 'Class 9-10 (SSC)', subject: 'Accounting', lang: 'Bangla', price: 230, discountPrice: 185, pages: 232 },
  'Screenshot 2026-11-22 233645.png': { title_bn: 'ফিন্যান্স ও ব্যাংকিং - নবম ও দশম শ্রেণি', title_en: 'Finance & Banking - Classes Nine & Ten', classLevel: 'Class 9-10 (SSC)', subject: 'Finance & Banking', lang: 'Bangla', price: 205, discountPrice: 165, pages: 188 },
  'Screenshot 2026-11-22 233749.png': { title_bn: 'বিজ্ঞান - নবম ও দশম শ্রেণি', title_en: 'General Science - Classes Nine & Ten', classLevel: 'Class 9-10 (SSC)', subject: 'Science', lang: 'Bangla', price: 225, discountPrice: 180, pages: 218 },
  'Screenshot 2026-11-22 233836.png': { title_bn: 'পৌরনীতি ও নাগরিকতা - নবম ও দশম শ্রেণি', title_en: 'Civics & Citizenship - Classes Nine & Ten', classLevel: 'Class 9-10 (SSC)', subject: 'Civics', lang: 'Bangla', price: 190, discountPrice: 152, pages: 168 },
  'Screenshot 2026-11-22 233919.png': { title_bn: 'বাংলাদেশের ইতিহাস ও বিশ্বসভ্যতা - নবম ও দশম শ্রেণি', title_en: 'History of Bangladesh & World Civilization - Classes Nine & Ten', classLevel: 'Class 9-10 (SSC)', subject: 'History', lang: 'Bangla', price: 215, discountPrice: 172, pages: 204 },
  'Screenshot 2026-11-22 234053.png': { title_bn: 'সাহিত্যপাঠ (গদ্য ও কবিতা) - একাদশ-দ্বাদশ ও আলিম শ্রেণি', title_en: 'Sahityapath (Prose & Poetry) - Classes XI-XII & Alim', classLevel: 'Class 11-12 (HSC)', subject: 'Bangla', lang: 'Bangla', price: 260, discountPrice: 210, pages: 280 },
  'Screenshot 2026-11-22 234230.png': { title_bn: 'English For Today - একাদশ-দ্বাদশ ও আলিম শ্রেণি', title_en: 'English For Today - Classes XI-XII & Alim', classLevel: 'Class 11-12 (HSC)', subject: 'English', lang: 'English', price: 250, discountPrice: 200, pages: 240 },
  'Screenshot 2026-11-22 234320.png': { title_bn: 'তথ্য ও যোগাযোগ প্রযুক্তি - একাদশ-দ্বাদশ ও আলিম শ্রেণি', title_en: 'ICT - Classes XI-XII & Alim', classLevel: 'Class 11-12 (HSC)', subject: 'ICT', lang: 'Bangla', price: 280, discountPrice: 225, pages: 292 },
  'Screenshot 2026-11-22 234951.png': { title_bn: 'হিন্দুধর্ম শিক্ষা - নবম ও দশম শ্রেণি', title_en: 'Hindu Religion Studies - Classes Nine & Ten', classLevel: 'Class 9-10 (SSC)', subject: 'Hindu Religion', lang: 'Bangla', price: 175, discountPrice: 140, pages: 148 },
  'Screenshot 2026-11-23 155024.png': { title_bn: 'গার্হস্থ্যবিজ্ঞান - নবম ও দশম শ্রেণি', title_en: 'Home Science - Classes Nine & Ten', classLevel: 'Class 9-10 (SSC)', subject: 'Home Science', lang: 'Bangla', price: 195, discountPrice: 155, pages: 176 },
  'Screenshot 2026-11-23 155107.png': { title_bn: 'কৃষিশিক্ষা - নবম ও দশম শ্রেণি', title_en: 'Agriculture Studies - Classes Nine & Ten', classLevel: 'Class 9-10 (SSC)', subject: 'Agriculture', lang: 'Bangla', price: 190, discountPrice: 152, pages: 172 },
  'Screenshot 2026-11-23 160933.png': { title_bn: 'গার্হস্থ্যবিজ্ঞান - অষ্টম শ্রেণি', title_en: 'Home Science - Class Eight', classLevel: 'Class 8', subject: 'Home Science', lang: 'Bangla', price: 155, discountPrice: 125, pages: 118 },
  'Screenshot 2026-11-23 161053.png': { title_bn: 'সপ্তবর্ণা - সপ্তম শ্রেণি (নতুন সংস্করণ)', title_en: 'Saptabarna - Class Seven (Updated Edition)', classLevel: 'Class 7', subject: 'Bangla', lang: 'Bangla', price: 165, discountPrice: 130, pages: 132 },
  'Screenshot 2026-11-23 161206.png': { title_bn: 'গার্হস্থ্যবিজ্ঞান - সপ্তম শ্রেণি', title_en: 'Home Science - Class Seven', classLevel: 'Class 7', subject: 'Home Science', lang: 'Bangla', price: 150, discountPrice: 120, pages: 110 },
};

function buildDescription(enSummary, bnSummary, enBullets, bnBullets) {
  const enObj = {
    summary: enSummary,
    blocks: [
      { id: 'b1', type: 'heading', content: 'Book Overview' },
      { id: 'b2', type: 'paragraph', content: enSummary },
      { id: 'b3', type: 'bullet', content: enBullets },
    ],
  };
  const bnObj = {
    summary: bnSummary,
    blocks: [
      { id: 'b1', type: 'heading', content: 'বই পরিচিতি' },
      { id: 'b2', type: 'paragraph', content: bnSummary },
      { id: 'b3', type: 'bullet', content: bnBullets },
    ],
  };
  return {
    description: JSON.stringify(bnObj),
    description_en: JSON.stringify(enObj),
    description_bn: JSON.stringify(bnObj),
  };
}

async function uploadToCloudinary(filePath) {
  const cloudName = env.CLOUDINARY_CLOUD_NAME || 'doogtvaoh';
  const apiKey = env.CLOUDINARY_API_KEY || '725797952838449';
  const apiSecret = env.CLOUDINARY_API_SECRET || 'HJy8HIi-RZGGALcFNrxVt2GkeD0';

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const folder = 'shikkha-nova-shop/books';
  const strToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash('sha1').update(strToSign).digest('hex');

  const buffer = fs.readFileSync(filePath);
  const blob = new Blob([buffer], { type: 'image/png' });
  const form = new FormData();
  form.append('file', blob, path.basename(filePath));
  form.append('api_key', apiKey);
  form.append('timestamp', timestamp);
  form.append('folder', folder);
  form.append('signature', signature);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: form,
  });
  const data = await res.json();
  if (!res.ok || !data.secure_url) {
    throw new Error(data.error?.message || `Cloudinary upload failed (${res.status})`);
  }
  return data.secure_url;
}

async function main() {
  if (!fs.existsSync(DEMO_BOOKS_DIR)) {
    console.log('DEMO-BOOK-PRODUCTS folder not found.');
    return;
  }

  const files = fs
    .readdirSync(DEMO_BOOKS_DIR)
    .filter((f) => /\.(png|jpe?g|webp)$/i.test(f))
    .sort();

  if (files.length === 0) {
    console.log('No images found in DEMO-BOOK-PRODUCTS.');
    return;
  }

  console.log(`Found ${files.length} NCTB textbook images to import...`);

  const client = new Client({
    connectionString: env.DATABASE_URL,
    ssl: env.DATABASE_URL?.includes('localhost') ? false : { rejectUnauthorized: false },
  });
  await client.connect();

  const companyId = 'COMP-000001';
  let categoryId;
  const catRes = await client.query(
    `SELECT "id" FROM "tbl_categories" WHERE "companyId" = $1 AND "deletedAt" IS NULL AND ("slug" = 'books-and-guides' OR "name" ILIKE '%book%') LIMIT 1`,
    [companyId],
  );
  if (catRes.rows.length > 0) {
    categoryId = catRes.rows[0].id;
  } else {
    const insCat = await client.query(
      `INSERT INTO "tbl_categories" ("name", "slug", "isActive", "companyId", "createdAt", "updatedAt", "deletedAt")
       VALUES ('Books & Guides', 'books-and-guides', true, $1, NOW(), NOW(), NULL)
       ON CONFLICT ("slug") DO UPDATE SET "deletedAt" = NULL, "isActive" = true RETURNING "id"`,
      [companyId],
    );
    categoryId = insCat.rows[0].id;
  }
  console.log(`Using categoryId=${categoryId} for Books & Guides.`);

  let successCount = 0;
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const fullPath = path.join(DEMO_BOOKS_DIR, file);
    const meta = BOOKS_MAP[file] || {
      title_bn: `এনসিটিবি পাঠ্যবই #${i + 14}`,
      title_en: `NCTB Textbook #${i + 14}`,
      classLevel: 'General',
      subject: 'Academic',
      lang: 'Bangla',
      price: 180,
      discountPrice: 145,
      pages: 160,
    };

    const sku = `SN-NCTB-${String(i + 14).padStart(3, '0')}`;

    try {
      const imageUrl = await uploadToCloudinary(fullPath);

      const enSummary = `Official NCTB curriculum textbook "${meta.title_en}" for ${meta.classLevel} (${meta.subject}). Printed on high-quality paper with clear diagrams and durable paperback binding.`;
      const bnSummary = `জাতীয় শিক্ষাক্রম ও পাঠ্যপুস্তক বোর্ড (NCTB) প্রণীত "${meta.title_bn}" (${meta.classLevel})। ঝকঝকে অফসেট কাগজে প্রিন্ট ও মজবুত বাঁধাইসহ সারাদেশে হোম ডেলিভারিতে পাওয়া যাচ্ছে।`;

      const desc = buildDescription(
        enSummary,
        bnSummary,
        [
          `Subject: ${meta.subject} (${meta.classLevel})`,
          'Official NCTB Syllabus & Clear Print',
          'Nationwide Cash on Delivery Available',
        ],
        [
          `বিষয়: ${meta.subject} (${meta.classLevel})`,
          'জাতীয় শিক্ষাক্রম ও পাঠ্যপুস্তক বোর্ড (NCTB) সিলেবাস',
          'সারাদেশে ক্যাশ অন ডেলিভারি সুবিধা',
        ],
      );

      const bookMeta = {
        isBook: true,
        author: 'NCTB Bangladesh',
        authorBn: 'জাতীয় শিক্ষাক্রম ও পাঠ্যপুস্তক বোর্ড (NCTB)',
        publisher: 'জাতীয় শিক্ষাক্রম ও পাঠ্যপুস্তক বোর্ড (NCTB)',
        edition: 'Latest Edition',
        pages: meta.pages,
        language: meta.lang,
        classLevel: meta.classLevel,
        subject: meta.subject,
        binding: 'Paperback',
      };

      const imagesJson = JSON.stringify([
        { url: imageUrl, alt: meta.title_en, isPrimary: true },
      ]);

      const stock = 30 + (i % 40);
      const sold = 5 + (i % 25);

      await client.query(
        `INSERT INTO "tbl_products" (
           "name", "name_en", "name_bn", "sku", "price", "discountPrice",
           "description", "description_en", "description_bn",
           "images", "thumbnail", "isActive", "status",
           "isFlashSell", "stock", "newStock", "sold", "totalIncome", "isLowStock",
           "hasVariants", "unit", "productType", "bookMeta",
           "companyId", "categoryId", "createdAt", "updatedAt", "deletedAt"
         )
         VALUES (
           $1, $2, $3, $4, $5, $6,
           $7::jsonb, $8::jsonb, $9::jsonb,
           $10, $11, true, 'published',
           false, $12, $12, $13, 0, false,
           false, 'Piece', 'physical', $14::jsonb,
           $15, $16, NOW(), NOW(), NULL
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
           "productType" = 'physical',
           "bookMeta" = EXCLUDED."bookMeta",
           "isActive" = true,
           "status" = 'published',
           "deletedAt" = NULL,
           "updatedAt" = NOW()`,
        [
          meta.title_bn,
          meta.title_en,
          meta.title_bn,
          sku,
          meta.price,
          meta.discountPrice,
          desc.description,
          desc.description_en,
          desc.description_bn,
          imagesJson,
          imageUrl,
          stock,
          sold,
          JSON.stringify(bookMeta),
          companyId,
          categoryId,
        ],
      );

      fs.unlinkSync(fullPath);
      successCount++;
      console.log(`[${i + 1}/${files.length}] Imported & deleted ${file} -> "${meta.title_bn}" (${sku})`);
    } catch (err) {
      console.error(`[${i + 1}/${files.length}] Failed ${file}:`, err.message);
    }
  }

  await client.end();

  const remaining = fs.existsSync(DEMO_BOOKS_DIR) ? fs.readdirSync(DEMO_BOOKS_DIR) : [];
  if (remaining.length === 0 && fs.existsSync(DEMO_BOOKS_DIR)) {
    fs.rmdirSync(DEMO_BOOKS_DIR);
    console.log('Removed empty DEMO-BOOK-PRODUCTS folder.');
  }

  console.log(`Done! Successfully imported ${successCount}/${files.length} NCTB books.`);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
