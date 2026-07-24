import { PrismaClient, ProductStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const products = [
  {
    slug: "obsidian-desk-mat",
    name: "Obsidian Desk Mat",
    description: "Kalın keçe, kaymaz taban. Masaüstü için sessiz zemin.",
    longDescription:
      "3mm yoğun keçe, dikişli kenar. Klavye ve mouse için tek parça yüzey. Yıkanabilir.",
    priceTry: 89000,
    compareAtTry: 119000,
    stock: 24,
    status: ProductStatus.ACTIVE,
    imageUrl: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=1200&q=80",
    category: "Masaüstü",
    weightGrams: 650,
  },
  {
    slug: "linnea-ceramic-mug",
    name: "Linnea Seramik Kupa",
    description: "El sırlı, 320ml. Sabah ritüeli için ağır tabanlı kupa.",
    longDescription:
      "Stoneware gövde, mat dış sır, parlak iç. Bulaşık makinesine uygun.",
    priceTry: 42000,
    stock: 40,
    status: ProductStatus.ACTIVE,
    imageUrl: "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=1200&q=80",
    category: "Mutfak",
    weightGrams: 380,
  },
  {
    slug: "nord-wool-throw",
    name: "Nord Yün Battaniye",
    description: "Merino karışım, 140×200. Koltuk ve yatak için tek dokunuş.",
    longDescription:
      "Hafif ama sıcak. Nefes alan örgü, düşük tüy bırakma. Kuru temizleme önerilir.",
    priceTry: 189000,
    compareAtTry: 229000,
    stock: 12,
    status: ProductStatus.ACTIVE,
    imageUrl: "https://images.unsplash.com/photo-1631679706909-1844bbd07221?w=1200&q=80",
    category: "Ev",
    weightGrams: 1200,
  },
  {
    slug: "signal-desk-lamp",
    name: "Signal Masa Lambası",
    description: "Sıcak 2700K LED, dimmer. Gece çalışmaya uygun.",
    longDescription:
      "Alüminyum gövde, dokunmatik dimmer, USB-C. Göz yormayan dağınık ışık.",
    priceTry: 149000,
    stock: 18,
    status: ProductStatus.ACTIVE,
    imageUrl: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=1200&q=80",
    category: "Aydınlatma",
    weightGrams: 900,
  },
  {
    slug: "folio-leather-journal",
    name: "Folio Deri Defter",
    description: "A5, 192 sayfa krem kağıt. Günlük ve plan için.",
    longDescription:
      "Bitkisel tabaklanmış deri kapak, iplik dikiş. Dolma kaleme uygun 90gsm.",
    priceTry: 65000,
    stock: 30,
    status: ProductStatus.ACTIVE,
    imageUrl: "https://images.unsplash.com/photo-1544816155-12df9643f363?w=1200&q=80",
    category: "Kırtasiye",
    weightGrams: 420,
  },
  {
    slug: "harbor-tote-bag",
    name: "Harbor Canvas Tote",
    description: "Ağır canvas, iç cep. Günlük taşıma için sade çanta.",
    longDescription:
      "16oz canvas, güçlendirilmiş sap, laptop cebi. Yıkanabilir.",
    priceTry: 78000,
    stock: 22,
    status: ProductStatus.ACTIVE,
    imageUrl: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=1200&q=80",
    category: "Aksesuar",
    weightGrams: 480,
  },
  {
    slug: "prism-glass-carafe",
    name: "Prism Cam Sürahi",
    description: "1L borosilikat, bambu kapak. Su ve soğuk demleme.",
    longDescription: "Isıya dayanıklı cam, damlatmaz ağız. Buzdolabına uygun.",
    priceTry: 54000,
    stock: 16,
    status: ProductStatus.ACTIVE,
    imageUrl: "https://images.unsplash.com/photo-1490474418585-ba9bad8fd0ea?w=1200&q=80",
    category: "Mutfak",
    weightGrams: 700,
  },
  {
    slug: "ember-scented-candle",
    name: "Ember Kokulu Mum",
    description: "Sedir & tütsü, 45 saat yanma. Cam kavanoz.",
    longDescription: "Soya mumu, pamuk fitil. İlk yanışta tüm yüzeyi eritin.",
    priceTry: 39000,
    stock: 35,
    status: ProductStatus.ACTIVE,
    imageUrl: "https://images.unsplash.com/photo-1611930022073-b7a4ba5fcccd?w=1200&q=80",
    category: "Ev",
    weightGrams: 450,
  },
  {
    slug: "apex-wireless-charger",
    name: "Apex Kablosuz Şarj",
    description: "15W MagSafe uyumlu pad. Gece standı formunda.",
    longDescription: "Hızlı şarj, aşırı ısınma koruması, USB-C kablo dahil.",
    priceTry: 99000,
    stock: 0,
    status: ProductStatus.PREORDER,
    imageUrl: "https://images.unsplash.com/photo-1484704849700-f032a568e944?w=1200&q=80",
    category: "Teknoloji",
    weightGrams: 220,
    preorderEta: "Ağustos 2026",
  },
  {
    slug: "ridge-daypack",
    name: "Ridge Daypack",
    description: "18L, su itici kumaş. Şehir ve kısa rota için.",
    longDescription: "Laptop bölmesi, gizli cep, göğüs kayışı. Hafif iskeletsiz tasarım.",
    priceTry: 219000,
    compareAtTry: 259000,
    stock: 8,
    status: ProductStatus.ACTIVE,
    imageUrl: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=1200&q=80",
    category: "Aksesuar",
    weightGrams: 780,
  },
  {
    slug: "cove-linen-shirt",
    name: "Cove Keten Gömlek",
    description: "Rahat kesim, doğal keten. Yazlık günlük parça.",
    longDescription: "Avrupa keteni, annealed düğmeler, nefes alan dokuma.",
    priceTry: 129000,
    stock: 14,
    status: ProductStatus.ACTIVE,
    imageUrl: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1200&q=80",
    category: "Giyim",
    weightGrams: 320,
  },
  {
    slug: "marble-serving-board",
    name: "Marble Servis Tahtası",
    description: "Doğal mermer, 40cm. Peynir ve meze için.",
    longDescription: "Cilalı yüzey, kaymaz keçe taban, gıda güvenli.",
    priceTry: 72000,
    stock: 11,
    status: ProductStatus.ACTIVE,
    imageUrl: "https://images.unsplash.com/photo-1610701596007-11502861dcfa?w=1200&q=80",
    category: "Mutfak",
    weightGrams: 2100,
  },
  {
    slug: "orbit-wall-clock",
    name: "Orbit Duvar Saati",
    description: "Sessiz mekanizma, 35cm. Minimal kadran.",
    longDescription: "Mat siyah metal, sweep hareket, AA pil.",
    priceTry: 85000,
    stock: 20,
    status: ProductStatus.ACTIVE,
    imageUrl: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=1200&q=80",
    category: "Ev",
    weightGrams: 900,
  },
  {
    slug: "ink-fountain-pen",
    name: "Ink Dolma Kalem",
    description: "Paslanmaz çelik uç, mat gövde. Günlük yazı.",
    longDescription: "M uç, kartuş + converter uyumlu. Kutulu.",
    priceTry: 98000,
    stock: 15,
    status: ProductStatus.ACTIVE,
    imageUrl: "https://images.unsplash.com/photo-1585336261022-680e295ce3fe?w=1200&q=80",
    category: "Kırtasiye",
    weightGrams: 80,
  },
  {
    slug: "loom-floor-cushion",
    name: "Loom Yer Minderi",
    description: "Örme kılıf, 50×50. Salon ve balkon için.",
    longDescription: "Çıkarılabilir kılıf, yıkamaya uygun dolgu.",
    priceTry: 61000,
    stock: 19,
    status: ProductStatus.ACTIVE,
    imageUrl: "https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?w=1200&q=80",
    category: "Ev",
    weightGrams: 1100,
  },
  {
    slug: "pulse-bluetooth-speaker",
    name: "Pulse Bluetooth Hoparlör",
    description: "12 saat pil, IPX5. Kompakt ama dolu ses.",
    longDescription: "Pasif radyatör, USB-C şarj, eşleştirme kolay.",
    priceTry: 159000,
    compareAtTry: 189000,
    stock: 9,
    status: ProductStatus.ACTIVE,
    imageUrl: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=1200&q=80",
    category: "Teknoloji",
    weightGrams: 540,
  },
];

async function main() {
  const passwordHash = await bcrypt.hash("12345678", 12);

  await prisma.adminUser.upsert({
    where: { email: "celil.cirik.7@gmail.com" },
    update: { passwordHash },
    create: {
      email: "celil.cirik.7@gmail.com",
      passwordHash,
      name: "Celil Cirik",
    },
  });

  for (const p of products) {
    await prisma.product.upsert({
      where: { slug: p.slug },
      update: p,
      create: p,
    });
  }

  console.log(`Seed OK: ${products.length} ürün, 1 admin`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
