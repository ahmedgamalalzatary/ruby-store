// Fills an empty database with a sample catalogue and a few orders.
//   pnpm seed                  only when there are no categories yet
//   pnpm seed --reset          wipes categories, products and orders first
//   pnpm seed --catalog-only   no made-up orders (for a live store)
import { getDb } from "../src/db.ts";
import { createCategory } from "../src/categories.ts";
import { createProduct } from "../src/products.ts";
import { placeOrder, setOrderStatus, type OrderStatus } from "../src/orders.ts";
import { uploadsDir, writeMedia } from "../src/media.ts";
import { mkdirSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { drawArt, type Art } from "./art.ts";

const reset = process.argv.includes("--reset");
const catalogOnly = process.argv.includes("--catalog-only");
const db = getDb();

if (reset) {
  // Sub categories block their parent's delete (ON DELETE RESTRICT), so unhook them first.
  db.exec(`DELETE FROM order_items; DELETE FROM orders; DELETE FROM products;
           UPDATE categories SET parent_id = NULL; DELETE FROM categories;`);
} else if (Number(db.prepare("SELECT COUNT(*) n FROM categories").get()!.n) > 0) {
  console.log("The database already has categories; nothing seeded. Use --reset to start over.");
  process.exit(0);
}

// Photos are served as immutable, so every seed run gets new file names; old seed files are removed.
mkdirSync(uploadsDir(), { recursive: true });
for (const f of readdirSync(uploadsDir(), { withFileTypes: true })) {
  if (f.isFile() && /^seed-.*\.svg$/.test(f.name)) rmSync(path.join(uploadsDir(), f.name));
}
const run = Date.now().toString(36);
let artCount = 0;
const art = (a: Art) => writeMedia(`seed-${run}-${++artCount}.svg`, drawArt(a));

const tile = {
  concrete: "#d8dbde",
  slate: "#c9d2db",
  olive: "#cfd4c2",
  sand: "#e0d8c8",
  steel: "#d0d3da",
  light: "#e6e8ea",
  navy: "#c5cbd8",
};

const cat = (name: string, parentId: number | null, sortOrder: number, image: Art | null = null) =>
  createCategory({ name, parentId, sortOrder, image: image ? art(image) : null });

const cases = cat("جرابات", null, 1, { kind: "case", color: "#24272b", style: "silicone", camera: "iphone3" });
const iphone = cat("جرابات آيفون", cases, 1);
const samsung = cat("جرابات سامسونج", cases, 2);
const xiaomi = cat("جرابات شاومي", cases, 3);
const screens = cat("اسكرينات", null, 2, { kind: "screen" });
const power = cat("شواحن وكابلات", null, 3, { kind: "charger", color: "#f7f7fa", label: "20W" });
const chargers = cat("شواحن", power, 1);
const cables = cat("كابلات", power, 2);
const audio = cat("سماعات", null, 4, { kind: "earbuds", color: "#f7f7fa" });
const banks = cat("باور بانك", null, 5, { kind: "powerbank", color: "#4a5a6e" });
const extras = cat("حوامل وإكسسوارات", null, 6, { kind: "ring", color: "#6b7079" });

interface Seed {
  name: string;
  category: number;
  price: number;
  compare?: number;
  stock: number;
  color: string;
  description: string;
  art: Art[];
}

const products: Seed[] = [
  {
    name: "جراب سيليكون آيفون 15 برو",
    category: iphone,
    price: 250,
    compare: 320,
    stock: 40,
    color: tile.concrete,
    description:
      "سيليكون ناعم من بره ومبطّن مايكروفايبر من جوه، بيحمي الكاميرا بحافة مرفوعة 1 مم. مقاس مظبوط لآيفون 15 برو والزراير بتضغط بسهولة.",
    art: [
      { kind: "case", color: "#24272b", style: "silicone", camera: "iphone3" },
      { kind: "case", color: "#24272b", style: "silicone", camera: "iphone3", tilt: 6 },
    ],
  },
  {
    name: "جراب شفاف ماج سيف آيفون 15",
    category: iphone,
    price: 350,
    stock: 25,
    color: tile.slate,
    description:
      "شفاف ما بيصفرّش مع الوقت، وفيه مغناطيس ماج سيف للشحن اللاسلكي والحوامل المغناطيس. أركانه مقوّاة ضد الوقعات.",
    art: [
      { kind: "case", color: "#3b5b8c", style: "clear", camera: "iphone2", magsafe: true },
      { kind: "case", color: "#3b5b8c", style: "clear", camera: "iphone2", magsafe: true, tilt: 7 },
    ],
  },
  {
    name: "جراب جلد آيفون 14",
    category: iphone,
    price: 650,
    compare: 750,
    stock: 8,
    color: tile.sand,
    description: "جلد طبيعي بخياطة يدوية، بيغمق لونه ويحلو مع الاستعمال. من جوه قطيفة بتحمي ضهر الموبايل من الخدوش.",
    art: [{ kind: "case", color: "#a8613a", style: "leather", camera: "iphone2" }],
  },
  {
    name: "جراب سيليكون آيفون 13",
    category: iphone,
    price: 220,
    stock: 30,
    color: tile.olive,
    description: "سيليكون مطفي بلون زيتي غامق، خفيف ومريح في الإيد، وسهل يتمسح.",
    art: [{ kind: "case", color: "#4f5a3a", style: "silicone", camera: "iphone2" }],
  },
  {
    name: "جراب سيليكون سامسونج S24 ألترا",
    category: samsung,
    price: 300,
    stock: 18,
    color: tile.steel,
    description: "مقاس دقيق لـ S24 ألترا مع فتحة للقلم، وحواف مرفوعة حوالين الشاشة والكاميرات.",
    art: [{ kind: "case", color: "#5b6067", style: "silicone", camera: "samsung" }],
  },
  {
    name: "جراب شفاف سامسونج A55",
    category: samsung,
    price: 180,
    stock: 50,
    color: tile.light,
    description: "شفاف رفيع بيوري لون موبايلك، وأركانه فيها وسائد هوا ضد الوقعات.",
    art: [{ kind: "case", color: "#8a8fa3", style: "clear", camera: "samsung" }],
  },
  {
    name: "جراب ماربل سامسونج A15",
    category: samsung,
    price: 230,
    compare: 280,
    stock: 14,
    color: tile.concrete,
    description: "تصميم رخام أبيض بعروق رمادي غامق، طباعة جوه الطبقة فما بتتقشرش.",
    art: [{ kind: "case", color: "#3a3f46", style: "marble", camera: "samsung" }],
  },
  {
    name: "جراب شاومي ريدمي نوت 13",
    category: xiaomi,
    price: 200,
    stock: 22,
    color: tile.sand,
    description: "سيليكون كحلي، بيحمي جزيرة الكاميرا الكبيرة بحافة مرفوعة.",
    art: [{ kind: "case", color: "#24365a", style: "silicone", camera: "xiaomi" }],
  },
  {
    name: "جراب أسود مطفي شاومي 14T",
    category: xiaomi,
    price: 240,
    stock: 0,
    color: tile.light,
    description: "أسود مطفي ما بيمسكش بصمات، رفيع ومقاوم للخدش.",
    art: [{ kind: "case", color: "#2b2e33", style: "silicone", camera: "xiaomi" }],
  },
  {
    name: "اسكرينة زجاج 9D آيفون 15",
    category: screens,
    price: 150,
    stock: 80,
    color: tile.slate,
    description: "زجاج مقوّى بيغطي الشاشة كلها لحد الحواف، ومعاها إطار تركيب عشان تتركب في ثانية من غير فقاقيع.",
    art: [{ kind: "screen" }],
  },
  {
    name: "اسكرينة خصوصية سامسونج S24",
    category: screens,
    price: 250,
    stock: 35,
    color: tile.steel,
    description: "اللي جنبك مش هيشوف شاشتك: الرؤية واضحة من قدام بس. بتشتغل مع بصمة الشاشة.",
    art: [{ kind: "screen" }],
  },
  {
    name: "شاحن سريع 20 وات USB-C",
    category: chargers,
    price: 450,
    stock: 30,
    color: tile.light,
    description: "بيشحن آيفون من صفر لـ 50% في حوالي 30 دقيقة. فيشة مصري بسنتين.",
    art: [{ kind: "charger", color: "#f7f7fa", label: "20W" }],
  },
  {
    name: "شاحن GaN بقوة 65 وات",
    category: chargers,
    price: 1250,
    compare: 1450,
    stock: 12,
    color: tile.olive,
    description: "شاحن صغير بقوة 65 وات يكفي الموبايل واللابتوب، بمنفذين USB-C ومنفذ USB-A، وبيوزع القوة لوحده.",
    art: [{ kind: "charger", color: "#2b2e33", label: "65W" }],
  },
  {
    name: "كابل USB-C إلى Lightning متر",
    category: cables,
    price: 200,
    stock: 60,
    color: tile.concrete,
    description: "كابل شحن سريع لآيفون، مضفّر من بره عشان ما يتقطعش عند الراس.",
    art: [{ kind: "cable", color: "#24272b", ends: "lightning" }],
  },
  {
    name: "كابل USB-C مضفّر 2 متر",
    category: cables,
    price: 280,
    stock: 45,
    color: tile.sand,
    description: "طول 2 متر يوصل للسرير، بيدعم شحن 60 وات ونقل بيانات.",
    art: [{ kind: "cable", color: "#b5651d", ends: "usbc" }],
  },
  {
    name: "سماعة إيربودز لاسلكية",
    category: audio,
    price: 1450,
    compare: 1800,
    stock: 16,
    color: tile.steel,
    description: "بلوتوث 5.3، عزل ضوضاء، وبطارية 6 ساعات في السماعة و24 ساعة مع العلبة. بتشحن USB-C.",
    art: [{ kind: "earbuds", color: "#f7f7fa" }],
  },
  {
    name: "سماعة رأس بلوتوث",
    category: audio,
    price: 1900,
    stock: 6,
    color: tile.slate,
    description: "سماعة فوق الودن بوسائد ناعمة، بطارية 40 ساعة، وبتتطوي في الشنطة.",
    art: [{ kind: "headphones", color: "#3b5b8c" }],
  },
  {
    name: "باور بانك 10000 مللي أمبير",
    category: banks,
    price: 900,
    stock: 20,
    color: tile.slate,
    description: "يشحن الموبايل مرتين تقريبًا، بمنفذ USB-C سريع 20 وات وأربع لمبات توريك الشحن الباقي.",
    art: [{ kind: "powerbank", color: "#4a5a6e" }],
  },
  {
    name: "باور بانك ماج سيف 5000",
    category: banks,
    price: 1350,
    stock: 9,
    color: tile.concrete,
    description: "بيلزق مغناطيس في ضهر الآيفون ويشحنه من غير سلك. رفيع يدخل في الجيب.",
    art: [{ kind: "powerbank", color: "#24365a", magsafe: true }],
  },
  {
    name: "حامل موبايل للعربية",
    category: extras,
    price: 380,
    stock: 15,
    color: tile.light,
    description: "بيتركب على فتحة التكييف ويمسك الموبايل بدراعين بيتقفلوا لوحدهم.",
    art: [{ kind: "carholder", color: "#2b2e33" }],
  },
  {
    name: "رينج موبايل",
    category: extras,
    price: 120,
    stock: 70,
    color: tile.steel,
    description: "خاتم بيلزق في ضهر الجراب، تمسك بيه الموبايل وتسنده على الترابيزة.",
    art: [{ kind: "ring", color: "#6b7079" }],
  },
  {
    name: "علاقة موبايل كروس",
    category: extras,
    price: 220,
    stock: 28,
    color: tile.sand,
    description: "حبل كروس بطول قابل للتظبيط، بيتعلّق في أي جراب بقطعة رفيعة تحت الموبايل.",
    art: [{ kind: "strap", color: "#5d6b45" }],
  },
];

const ids: number[] = [];
for (const p of products) {
  ids.push(
    createProduct({
      name: p.name,
      description: p.description,
      price: p.price,
      comparePrice: p.compare ?? null,
      stock: p.stock,
      categoryId: p.category,
      images: p.art.map(art),
      color: p.color,
      isActive: true,
    }),
  );
}

const sampleOrders: { name: string; phone: string; gov: string; items: [number, number][]; status: OrderStatus }[] = [
  { name: "مريم أحمد", phone: "01012345678", gov: "القاهرة", items: [[0, 1], [9, 1]], status: "delivered" },
  { name: "يوسف خالد", phone: "01198765432", gov: "الجيزة", items: [[15, 1]], status: "shipped" },
  { name: "نور محمود", phone: "01234567890", gov: "الإسكندرية", items: [[4, 1], [13, 2]], status: "confirmed" },
  { name: "عمر حسن", phone: "01556677889", gov: "الدقهلية", items: [[18, 1]], status: "new" },
  { name: "سلمى طارق", phone: "01001112223", gov: "القاهرة", items: [[1, 1], [20, 1]], status: "new" },
];
for (const o of catalogOnly ? [] : sampleOrders) {
  const id = placeOrder({
    customerName: o.name,
    phone: o.phone,
    governorate: o.gov,
    address: "شارع التحرير، عمارة 12، الدور 3",
    notes: "",
    items: o.items.map(([i, q]) => ({ productId: ids[i], quantity: q })),
  });
  if (o.status !== "new") setOrderStatus(id, o.status);
}

console.log(
  `Seeded ${products.length} products, ${catalogOnly ? 0 : sampleOrders.length} orders, ${artCount} pictures.`,
);
