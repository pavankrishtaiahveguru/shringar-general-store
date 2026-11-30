const demoImage = "/images/product.png";
const glassBangleSizes = [
  "6",
  "8",
  "10",
  "12",
  "14",
  "2-0",
  "2-2",
  "2-4",
  "2-6",
  "2-8",
  "2-10",
  "2-12",
];

function createProduct({
  id,
  slug,
  name,
  category,
  subcategory,
  price,
  originalPrice,
  badge = null,
  stock,
  description,
  variants,
}) {
  return {
    id,
    slug,
    name,
    category,
    subcategory,
    price,
    originalPrice,
    image: demoImage,
    badge,
    ...(variants ? { variants, variantType: "Size" } : { stock }),
    description,
  };
}

function createGlassVariants(stocks) {
  return glassBangleSizes.map((size, index) => ({
    size,
    stock: stocks[index],
  }));
}

function createSubcategories(prefix, entries) {
  return entries.map(([name, slug]) => ({
    id: `${prefix}-${slug}`,
    name,
    slug,
    image: demoImage,
  }));
}

function createCategoryBanners(slug, slides) {
  return slides.map((slide, index) => ({
    id: `${slug}-banner-${index + 1}`,
    image: "/images/hero-bg.png",
    mobileImage: "/images/hero-bg.png",
    ...slide,
    buttonHref: `/category/${slug}`,
  }));
}

const categories = {
  "imitation-jewellery": {
    id: "cat-001",
    slug: "imitation-jewellery",
    name: "Imitation Jewellery",
    eyebrow: "THE SHRINGAR COLLECTION",
    description:
      "Discover elegant imitation jewellery selected for every celebration and occasion.",
    banners: [
      {
        id: "banner-1",
        image: "/images/hero-bg.png",
        mobileImage: "/images/hero-bg.png",
        eyebrow: "THE SHRINGAR COLLECTION",
        title: "Celebrate",
        highlight: "Every Moment",
        description:
          "From statement jewellery to everyday essentials, find something made for you.",
        buttonText: "SHOP NOW",
        buttonHref: "/category/imitation-jewellery",
      },
      {
        id: "banner-2",
        image: "/images/hero-bg.png",
        mobileImage: "/images/hero-bg.png",
        eyebrow: "TIMELESS BEAUTY",
        title: "Elegance",
        highlight: "For Every Occasion",
        description:
          "Discover beautiful pieces selected for every celebration.",
        buttonText: "EXPLORE NOW",
        buttonHref: "/category/imitation-jewellery",
      },
      {
        id: "banner-3",
        image: "/images/hero-bg.png",
        mobileImage: "/images/hero-bg.png",
        eyebrow: "SHRINGAR COLLECTION",
        title: "Something",
        highlight: "Beautiful For You",
        description:
          "Timeless style and everyday essentials, thoughtfully selected for you.",
        buttonText: "DISCOVER",
        buttonHref: "/category/imitation-jewellery",
      },
    ],
    subcategories: [
      {
        id: "sub-001",
        name: "Earrings",
        slug: "earrings",
        image: demoImage,
      },
      {
        id: "sub-002",
        name: "Chain",
        slug: "chain",
        image: demoImage,
      },
      {
        id: "sub-003",
        name: "Bangles",
        slug: "bangles",
        image: demoImage,
      },
      {
        id: "sub-004",
        name: "Combos",
        slug: "combos",
        image: demoImage,
      },
    ],
    products: [
      {
        id: "p001",
        slug: "traditional-gold-jhumka-earrings",
        legacySlugs: ["traditional-gold-necklace-set"],
        name: "Traditional Gold Jhumka Earrings",
        category: "Imitation Jewellery",
        subcategory: "Earrings",
        price: 699,
        originalPrice: 899,
        image: demoImage,
        images: [demoImage, demoImage],
        badge: "BESTSELLER",
        href: "/product/traditional-gold-jhumka-earrings",
        stock: 20,
        description:
          "Traditional gold-finish jhumka earrings designed for festive occasions and classic Indian looks.",
        longDescription:
          "These graceful jhumkas pair a traditional silhouette with a refined gold finish, making them a versatile choice for celebrations and everyday ethnic styling.",
        highlights: [
          "Traditional jhumka silhouette",
          "Gold-finish detailing",
          "Suitable for festive occasions",
          "Carefully selected by Shringar",
        ],
      },
      {
        id: "p002",
        slug: "elegant-temple-necklace",
        legacySlugs: ["elegant-temple-jewellery-set"],
        name: "Elegant Temple Necklace",
        category: "Imitation Jewellery",
        subcategory: "Chain",
        price: 1599,
        originalPrice: 2199,
        image: demoImage,
        images: [demoImage, demoImage],
        badge: "NEW",
        href: "/product/elegant-temple-necklace",
        stock: 15,
        description:
          "A temple-inspired necklace with traditional detailing for celebrations and special occasions.",
        longDescription:
          "Designed for customers who appreciate traditional Indian jewellery, this necklace brings together temple-inspired details and an elegant finish.",
        highlights: [
          "Temple-inspired design",
          "Elegant necklace profile",
          "Premium imitation finish",
          "Suitable for celebrations",
        ],
      },
      {
        id: "p005",
        slug: "festive-jewellery-combo-set",
        legacySlugs: ["classic-jewellery-combo"],
        name: "Festive Jewellery Combo Set",
        category: "Imitation Jewellery",
        subcategory: "Combos",
        price: 999,
        originalPrice: 1399,
        image: demoImage,
        images: [demoImage, demoImage],
        badge: "POPULAR",
        href: "/product/festive-jewellery-combo-set",
        stock: 25,
        description:
          "A coordinated jewellery combo selected to bring a polished traditional look to festive occasions.",
        longDescription:
          "Bring your celebration look together with this carefully selected imitation jewellery combo, chosen for Shringar customers.",
        highlights: [
          "Coordinated jewellery pieces",
          "Suitable for celebrations",
          "Premium imitation finish",
          "Selected by Shringar",
        ],
      },
      createProduct({
        id: "p006",
        slug: "classic-gold-finish-bangles",
        name: "Classic Gold Finish Bangles",
        category: "Imitation Jewellery",
        subcategory: "Bangles",
        price: 799,
        originalPrice: 1099,
        stock: 32,
        description:
          "Classic gold-finish bangles designed to complement traditional wear and celebration looks.",
      }),
      createProduct({
        id: "p007",
        slug: "antique-kundan-earrings",
        name: "Antique Kundan Earrings",
        category: "Imitation Jewellery",
        subcategory: "Earrings",
        price: 849,
        originalPrice: 1199,
        badge: "FEATURED",
        stock: 18,
        description:
          "Antique-inspired Kundan earrings with a detailed finish for weddings and festive occasions.",
      }),
      createProduct({
        id: "p008",
        slug: "lakshmi-design-necklace",
        name: "Lakshmi Design Necklace",
        category: "Imitation Jewellery",
        subcategory: "Chain",
        price: 1899,
        originalPrice: 2499,
        badge: "FEATURED",
        stock: 14,
        description:
          "A Lakshmi-inspired necklace with traditional motifs for poojas, weddings and festive celebrations.",
      }),
      createProduct({
        id: "p009",
        slug: "stone-studded-bangles",
        name: "Stone Studded Bangles",
        category: "Imitation Jewellery",
        subcategory: "Bangles",
        price: 999,
        originalPrice: 1299,
        badge: "POPULAR",
        stock: 20,
        description:
          "Stone-studded bangles that add a subtle sparkle to traditional and occasion wear.",
      }),
      createProduct({
        id: "p010",
        slug: "bridal-jewellery-combo",
        name: "Bridal Jewellery Combo",
        category: "Imitation Jewellery",
        subcategory: "Combos",
        price: 2499,
        originalPrice: 2999,
        badge: "LIMITED",
        stock: 8,
        description:
          "A coordinated bridal jewellery combo selected to complete a classic celebration look.",
      }),
    ],
  },
  "baby-cradles": {
    id: "cat-002",
    slug: "baby-cradles",
    name: "Baby Cradles",
    eyebrow: "SHRINGAR BABY COLLECTION",
    description:
      "Comfortable and carefully selected products for your little ones.",
    banners: createCategoryBanners("baby-cradles", [
      {
        eyebrow: "SHRINGAR BABY COLLECTION",
        title: "Comfort",
        highlight: "For Little Ones",
        description:
          "Thoughtfully selected products made for your little one's comfort.",
        buttonText: "SHOP NOW",
      },
      {
        eyebrow: "BABY ESSENTIALS",
        title: "Beautiful",
        highlight: "Everyday Comfort",
        description:
          "Discover carefully selected essentials for your little ones.",
        buttonText: "EXPLORE NOW",
      },
      {
        eyebrow: "SHRINGAR COLLECTION",
        title: "Made",
        highlight: "With Care",
        description:
          "Quality products selected with comfort and care in mind.",
        buttonText: "DISCOVER",
      },
    ]),
    subcategories: createSubcategories("baby", [
      ["Wooden", "wooden"],
      ["Comfort", "comfort"],
      ["Traditional", "traditional"],
      ["Premium", "premium"],
    ]),
    products: [
      createProduct({
        id: "p011",
        slug: "royal-baby-wooden-cradle",
        name: "Royal Baby Wooden Cradle",
        category: "Baby Cradles",
        subcategory: "Wooden",
        price: 2499,
        originalPrice: 3199,
        badge: "BESTSELLER",
        stock: 12,
        description:
          "A sturdy wooden cradle with a timeless finish, designed for a calm and comfortable nursery.",
      }),
      createProduct({
        id: "p012",
        slug: "classic-baby-cradle",
        name: "Classic Baby Cradle",
        category: "Baby Cradles",
        subcategory: "Comfort",
        price: 1999,
        originalPrice: 2599,
        stock: 15,
        description:
          "A practical classic-style cradle that brings gentle comfort to your baby's resting space.",
      }),
      createProduct({
        id: "p013",
        slug: "premium-baby-swing-cradle",
        name: "Premium Baby Swing Cradle",
        category: "Baby Cradles",
        subcategory: "Premium",
        price: 3499,
        originalPrice: 4299,
        badge: "FEATURED",
        stock: 8,
        description:
          "A premium swing cradle with a smooth rocking motion for a soothing nursery setup.",
      }),
      createProduct({
        id: "p014",
        slug: "traditional-baby-cradle",
        name: "Traditional Baby Cradle",
        category: "Baby Cradles",
        subcategory: "Traditional",
        price: 2799,
        originalPrice: 3499,
        badge: "NEW",
        stock: 10,
        description:
          "A traditional cradle design made for families who value comfort and familiar style.",
      }),
      createProduct({
        id: "p015",
        slug: "comfort-baby-sleeping-cradle",
        name: "Comfort Baby Sleeping Cradle",
        category: "Baby Cradles",
        subcategory: "Comfort",
        price: 2299,
        originalPrice: 2899,
        stock: 11,
        description:
          "A cozy sleeping cradle with a comfortable resting area for everyday nursery use.",
      }),
      createProduct({
        id: "p016",
        slug: "deluxe-baby-cradle",
        name: "Deluxe Baby Cradle",
        category: "Baby Cradles",
        subcategory: "Premium",
        price: 3999,
        originalPrice: 4999,
        badge: "LIMITED",
        stock: 6,
        description:
          "A deluxe cradle with a refined look and thoughtful details for a welcoming nursery.",
      }),
      createProduct({
        id: "p017",
        slug: "elegant-wooden-baby-swing",
        name: "Elegant Wooden Baby Swing",
        category: "Baby Cradles",
        subcategory: "Wooden",
        price: 3299,
        originalPrice: 3999,
        badge: "POPULAR",
        stock: 7,
        description:
          "An elegant wooden swing with a gentle rocking design for your baby's resting corner.",
      }),
      createProduct({
        id: "p018",
        slug: "baby-cradle-with-mattress",
        name: "Baby Cradle with Mattress",
        category: "Baby Cradles",
        subcategory: "Premium",
        price: 4299,
        originalPrice: 5299,
        stock: 5,
        description:
          "A convenient cradle-and-mattress set that creates a comfortable place for your little one.",
      }),
    ],
  },
  "fancy-costumes": {
    id: "cat-003",
    slug: "fancy-costumes",
    name: "Fancy Costumes",
    eyebrow: "THE SHRINGAR COLLECTION",
    description: "Beautiful styles for every celebration.",
    banners: createCategoryBanners("fancy-costumes", [
      {
        eyebrow: "SHRINGAR COSTUME COLLECTION",
        title: "Dress",
        highlight: "For Every Celebration",
        description:
          "Beautiful costumes selected for celebrations and special occasions.",
        buttonText: "SHOP NOW",
      },
      {
        eyebrow: "SPECIAL OCCASIONS",
        title: "Celebrate",
        highlight: "In Style",
        description:
          "Discover stylish pieces made for memorable occasions.",
        buttonText: "EXPLORE NOW",
      },
      {
        eyebrow: "SHRINGAR COLLECTION",
        title: "Something",
        highlight: "Special For You",
        description: "Find beautiful styles for every celebration.",
        buttonText: "DISCOVER",
      },
    ]),
    subcategories: createSubcategories("costumes", [
      ["Kids Costumes", "kids-costumes"],
      ["Traditional Costumes", "traditional-costumes"],
      ["Festival Costumes", "festival-costumes"],
      ["Fancy Dress", "fancy-dress"],
    ]),
    products: [
      {
        id: "p004",
        slug: "classic-fancy-dress-costume",
        legacySlugs: ["festive-fancy-costume"],
        name: "Classic Fancy Dress Costume",
        category: "Fancy Costumes",
        subcategory: "Fancy Dress",
        price: 899,
        originalPrice: 1199,
        image: demoImage,
        badge: "FEATURED",
        href: "/product/classic-fancy-dress-costume",
        stock: 10,
        description:
          "A classic fancy-dress costume for school functions, parties and imaginative play.",
        longDescription:
          "This versatile costume is selected for comfortable dress-up, school events and celebrations.",
        highlights: [
          "Classic fancy-dress style",
          "Suitable for school events",
          "Comfortable for dress-up",
          "Selected by Shringar",
        ],
      },
      createProduct({
        id: "p019",
        slug: "princess-fancy-dress",
        name: "Princess Fancy Dress",
        category: "Fancy Costumes",
        subcategory: "Fancy Dress",
        price: 899,
        originalPrice: 1199,
        badge: "BESTSELLER",
        stock: 16,
        description:
          "A charming princess dress for children's parties, school events and festive celebrations.",
      }),
      createProduct({
        id: "p020",
        slug: "traditional-krishna-costume",
        name: "Traditional Krishna Costume",
        category: "Fancy Costumes",
        subcategory: "Traditional Costumes",
        price: 799,
        originalPrice: 999,
        badge: "POPULAR",
        stock: 14,
        description:
          "A traditional Krishna costume for cultural programmes, Janmashtami and themed celebrations.",
      }),
      createProduct({
        id: "p021",
        slug: "little-maharaja-costume",
        name: "Little Maharaja Costume",
        category: "Fancy Costumes",
        subcategory: "Traditional Costumes",
        price: 999,
        originalPrice: 1299,
        badge: "FEATURED",
        stock: 9,
        description:
          "A regal traditional costume for little ones taking part in school and festive events.",
      }),
      createProduct({
        id: "p022",
        slug: "traditional-doll-costume",
        name: "Traditional Doll Costume",
        category: "Fancy Costumes",
        subcategory: "Kids Costumes",
        price: 899,
        originalPrice: 1199,
        stock: 12,
        description:
          "A colourful traditional costume for children's cultural performances and celebrations.",
      }),
      createProduct({
        id: "p023",
        slug: "festival-fancy-dress-set",
        name: "Festival Fancy Dress Set",
        category: "Fancy Costumes",
        subcategory: "Festival Costumes",
        price: 1199,
        originalPrice: 1499,
        badge: "TRENDING",
        stock: 13,
        description:
          "A festive fancy-dress set with coordinated details for memorable celebration moments.",
      }),
      createProduct({
        id: "p024",
        slug: "kids-traditional-costume",
        name: "Kids Traditional Costume",
        category: "Fancy Costumes",
        subcategory: "Kids Costumes",
        price: 1099,
        originalPrice: 1399,
        badge: "NEW",
        stock: 10,
        description:
          "A comfortable traditional outfit for children's school functions and family occasions.",
      }),
      createProduct({
        id: "p025",
        slug: "little-radha-costume",
        name: "Little Radha Costume",
        category: "Fancy Costumes",
        subcategory: "Traditional Costumes",
        price: 899,
        originalPrice: 1099,
        stock: 8,
        description:
          "A graceful Radha-inspired costume for cultural events, festivals and dress-up occasions.",
      }),
    ],
  },
  cosmetics: {
    id: "cat-004",
    slug: "cosmetics",
    name: "Cosmetics",
    eyebrow: "THE SHRINGAR COLLECTION",
    description: "Everyday beauty, beautifully curated.",
    banners: createCategoryBanners("cosmetics", [
      {
        eyebrow: "SHRINGAR BEAUTY",
        title: "Everyday",
        highlight: "Beauty Essentials",
        description:
          "Discover carefully selected beauty products for your everyday routine.",
        buttonText: "SHOP NOW",
      },
      {
        eyebrow: "BEAUTY COLLECTION",
        title: "Feel",
        highlight: "Beautiful Every Day",
        description: "Beauty essentials selected for you.",
        buttonText: "EXPLORE NOW",
      },
      {
        eyebrow: "SHRINGAR COLLECTION",
        title: "Beauty",
        highlight: "Made For You",
        description:
          "Explore everyday beauty and personal care essentials.",
        buttonText: "DISCOVER",
      },
    ]),
    subcategories: createSubcategories("cosmetics", [
      ["Makeup", "makeup"],
      ["Skincare", "skincare"],
      ["Hair Care", "hair-care"],
      ["Beauty Essentials", "beauty-essentials"],
    ]),
    products: [
      createProduct({
        id: "p026",
        slug: "matte-lipstick-collection",
        name: "Matte Lipstick Collection",
        category: "Cosmetics",
        subcategory: "Makeup",
        price: 299,
        originalPrice: 399,
        badge: "BESTSELLER",
        stock: 30,
        description:
          "A versatile matte lipstick collection with rich colour for everyday looks and special occasions.",
      }),
      createProduct({
        id: "p027",
        slug: "compact-face-powder",
        name: "Compact Face Powder",
        category: "Cosmetics",
        subcategory: "Makeup",
        price: 249,
        originalPrice: 349,
        stock: 26,
        description:
          "A lightweight compact powder for a smooth-looking finish and convenient touch-ups.",
      }),
      createProduct({
        id: "p028",
        slug: "premium-kajal",
        name: "Premium Kajal",
        category: "Cosmetics",
        subcategory: "Makeup",
        price: 199,
        originalPrice: 299,
        badge: "POPULAR",
        stock: 34,
        description:
          "A deep-colour kajal pencil for defining eyes and completing classic everyday makeup.",
      }),
      createProduct({
        id: "p029",
        slug: "face-cream",
        name: "Face Cream",
        category: "Cosmetics",
        subcategory: "Skincare",
        price: 349,
        originalPrice: 499,
        badge: "NEW",
        stock: 20,
        description:
          "A daily-use face cream that fits easily into a simple morning and evening skincare routine.",
      }),
      createProduct({
        id: "p030",
        slug: "herbal-hair-oil",
        name: "Herbal Hair Oil",
        category: "Cosmetics",
        subcategory: "Hair Care",
        price: 299,
        originalPrice: 399,
        stock: 24,
        description:
          "A herbal hair oil blend for regular scalp and hair care as part of your weekly routine.",
      }),
      createProduct({
        id: "p031",
        slug: "hair-serum",
        name: "Hair Serum",
        category: "Cosmetics",
        subcategory: "Hair Care",
        price: 399,
        originalPrice: 599,
        badge: "TRENDING",
        stock: 18,
        description:
          "A smoothing hair serum that helps finish styled hair with a polished, manageable feel.",
      }),
      createProduct({
        id: "p032",
        slug: "beauty-essentials-kit",
        name: "Beauty Essentials Kit",
        category: "Cosmetics",
        subcategory: "Beauty Essentials",
        price: 599,
        originalPrice: 799,
        badge: "FEATURED",
        stock: 14,
        description:
          "A handy beauty essentials kit that brings together useful picks for your daily routine.",
      }),
      createProduct({
        id: "p033",
        slug: "makeup-combo-kit",
        name: "Makeup Combo Kit",
        category: "Cosmetics",
        subcategory: "Beauty Essentials",
        price: 799,
        originalPrice: 999,
        stock: 11,
        description:
          "A coordinated makeup combo kit for creating simple looks at home or on the go.",
      }),
    ],
  },
  "general-store": {
    id: "cat-005",
    slug: "general-store",
    name: "General Store",
    eyebrow: "THE SHRINGAR COLLECTION",
    description: "Everyday essentials for every home.",
    banners: createCategoryBanners("general-store", [
      {
        eyebrow: "SHRINGAR GENERAL STORE",
        title: "Everything",
        highlight: "For Every Home",
        description:
          "Discover everyday essentials selected for your home and family.",
        buttonText: "SHOP NOW",
      },
      {
        eyebrow: "EVERYDAY ESSENTIALS",
        title: "Simple",
        highlight: "Things You Need",
        description:
          "Quality everyday products, conveniently available in one place.",
        buttonText: "EXPLORE NOW",
      },
      {
        eyebrow: "SHRINGAR COLLECTION",
        title: "Something",
        highlight: "For Every Home",
        description: "Everyday essentials thoughtfully selected for you.",
        buttonText: "DISCOVER",
      },
    ]),
    subcategories: createSubcategories("general-store", [
      ["Household", "household"],
      ["Kitchen", "kitchen"],
      ["Personal Care", "personal-care"],
      ["Daily Essentials", "daily-essentials"],
    ]),
    products: [
      createProduct({
        id: "p034",
        slug: "stainless-steel-water-bottle",
        name: "Stainless Steel Water Bottle",
        category: "General Store",
        subcategory: "Kitchen",
        price: 399,
        originalPrice: 549,
        badge: "POPULAR",
        stock: 22,
        description:
          "A reusable stainless steel bottle for carrying water to work, school and everyday outings.",
      }),
      createProduct({
        id: "p035",
        slug: "premium-storage-container-set",
        name: "Premium Storage Container Set",
        category: "General Store",
        subcategory: "Kitchen",
        price: 699,
        originalPrice: 899,
        stock: 16,
        description:
          "A practical container set that helps keep pantry ingredients neatly stored and close at hand.",
      }),
      createProduct({
        id: "p036",
        slug: "kitchen-utility-set",
        name: "Kitchen Utility Set",
        category: "General Store",
        subcategory: "Kitchen",
        price: 599,
        originalPrice: 799,
        badge: "FEATURED",
        stock: 13,
        description:
          "A useful collection of kitchen helpers for everyday meal preparation and home cooking.",
      }),
      createProduct({
        id: "p037",
        slug: "household-cleaning-set",
        name: "Household Cleaning Set",
        category: "General Store",
        subcategory: "Household",
        price: 449,
        originalPrice: 599,
        stock: 19,
        description:
          "A household cleaning set with everyday essentials for keeping home surfaces tidy.",
      }),
      createProduct({
        id: "p038",
        slug: "daily-essentials-pack",
        name: "Daily Essentials Pack",
        category: "General Store",
        subcategory: "Daily Essentials",
        price: 799,
        originalPrice: 999,
        badge: "BESTSELLER",
        stock: 12,
        description:
          "A convenient pack of useful home essentials for regular household needs.",
      }),
      createProduct({
        id: "p039",
        slug: "premium-lunch-box",
        name: "Premium Lunch Box",
        category: "General Store",
        subcategory: "Kitchen",
        price: 499,
        originalPrice: 649,
        stock: 18,
        description:
          "A reusable lunch box for packing meals neatly for school, work or travel.",
      }),
      createProduct({
        id: "p040",
        slug: "multi-purpose-storage-box",
        name: "Multi Purpose Storage Box",
        category: "General Store",
        subcategory: "Household",
        price: 349,
        originalPrice: 499,
        badge: "NEW",
        stock: 25,
        description:
          "A versatile storage box for organizing household items and keeping shelves clutter-free.",
      }),
      createProduct({
        id: "p041",
        slug: "home-utility-combo",
        name: "Home Utility Combo",
        category: "General Store",
        subcategory: "Personal Care",
        price: 899,
        originalPrice: 1199,
        stock: 9,
        description:
          "A convenient home utility combo of practical items for daily personal and household care.",
      }),
    ],
  },
  "glass-bangles": {
    id: "cat-006",
    slug: "glass-bangles",
    name: "Glass Bangles",
    eyebrow: "THE SHRINGAR COLLECTION",
    description: "Traditional beauty in every colour.",
    banners: createCategoryBanners("glass-bangles", [
      {
        eyebrow: "SHRINGAR BANGLES",
        title: "Colour",
        highlight: "For Every Occasion",
        description:
          "Discover beautiful traditional glass bangles in a variety of sizes and colours.",
        buttonText: "SHOP NOW",
      },
      {
        eyebrow: "TRADITIONAL BEAUTY",
        title: "Timeless",
        highlight: "Traditional Elegance",
        description:
          "Beautiful glass bangles selected for festive and everyday styling.",
        buttonText: "EXPLORE NOW",
      },
      {
        eyebrow: "SHRINGAR COLLECTION",
        title: "Complete",
        highlight: "Your Traditional Look",
        description: "Add a timeless traditional touch to every occasion.",
        buttonText: "DISCOVER",
      },
    ]),
    subcategories: createSubcategories("glass-bangles", [
      ["Traditional", "traditional"],
      ["Bridal", "bridal"],
      ["Stone Studded", "stone-studded"],
      ["Festive", "festive"],
      ["Gold Finish", "gold-finish"],
      ["Combos", "combos"],
    ]),
    products: [
      {
        id: "p003",
        slug: "classic-multicolor-glass-bangles",
        legacySlugs: ["classic-glass-bangles"],
        name: "Classic Multicolor Glass Bangles",
        category: "Glass Bangles",
        subcategory: "Traditional",
        price: 299,
        originalPrice: 399,
        image: demoImage,
        badge: "POPULAR",
        href: "/product/classic-multicolor-glass-bangles",
        description:
          "A classic mix of colourful glass bangles for traditional outfits and festive styling.",
        longDescription:
          "Add a timeless traditional touch to your look with this multicolour glass bangle selection, carefully chosen for Shringar customers.",
        variants: createGlassVariants([
          20, 15, 25, 18, 10, 30, 24, 40, 35, 28, 16, 12,
        ]),
        variantType: "Size",
        highlights: [
          "Traditional glass finish",
          "Multiple sizes available",
          "Multiple colour options",
          "Ideal for festive occasions",
        ],
      },
      createProduct({
        id: "p042",
        slug: "traditional-red-glass-bangles",
        name: "Traditional Red Glass Bangles",
        category: "Glass Bangles",
        subcategory: "Traditional",
        price: 399,
        originalPrice: 549,
        badge: "BESTSELLER",
        variants: createGlassVariants([
          18, 14, 22, 16, 9, 26, 21, 34, 30, 24, 14, 10,
        ]),
        description:
          "Traditional red glass bangles chosen for classic festive looks and family celebrations.",
      }),
      createProduct({
        id: "p043",
        slug: "green-gold-glass-bangles",
        name: "Green Gold Glass Bangles",
        category: "Glass Bangles",
        subcategory: "Gold Finish",
        price: 499,
        originalPrice: 699,
        variants: createGlassVariants([
          12, 18, 16, 22, 14, 28, 20, 32, 26, 30, 18, 15,
        ]),
        description:
          "Green glass bangles with gold-tone detailing for a rich traditional colour combination.",
      }),
      createProduct({
        id: "p044",
        slug: "bridal-red-glass-bangles",
        name: "Bridal Red Glass Bangles",
        category: "Glass Bangles",
        subcategory: "Bridal",
        price: 699,
        originalPrice: 899,
        badge: "FEATURED",
        variants: createGlassVariants([
          10, 12, 18, 14, 8, 24, 20, 30, 28, 22, 12, 9,
        ]),
        description:
          "A bridal-ready red glass bangle set for wedding celebrations and traditional attire.",
      }),
      createProduct({
        id: "p045",
        slug: "pink-stone-glass-bangles",
        name: "Pink Stone Glass Bangles",
        category: "Glass Bangles",
        subcategory: "Stone Studded",
        price: 599,
        originalPrice: 799,
        badge: "NEW",
        variants: createGlassVariants([
          14, 16, 20, 18, 10, 25, 22, 31, 27, 24, 15, 11,
        ]),
        description:
          "Pink glass bangles with stone accents for a bright, festive finishing touch.",
      }),
      createProduct({
        id: "p046",
        slug: "festival-glass-bangles",
        name: "Festival Glass Bangles",
        category: "Glass Bangles",
        subcategory: "Festive",
        price: 449,
        originalPrice: 649,
        badge: "TRENDING",
        variants: createGlassVariants([
          16, 20, 24, 19, 12, 29, 23, 36, 32, 26, 17, 13,
        ]),
        description:
          "Colourful glass bangles selected to bring a festive accent to traditional outfits.",
      }),
      createProduct({
        id: "p047",
        slug: "gold-finish-glass-bangles",
        name: "Gold Finish Glass Bangles",
        category: "Glass Bangles",
        subcategory: "Gold Finish",
        price: 549,
        originalPrice: 749,
        variants: createGlassVariants([
          13, 17, 21, 16, 11, 27, 22, 33, 29, 25, 16, 12,
        ]),
        description:
          "Glass bangles with a gold-finish accent for graceful occasion and celebration wear.",
      }),
      createProduct({
        id: "p048",
        slug: "traditional-combo-glass-bangles",
        name: "Traditional Combo Glass Bangles",
        category: "Glass Bangles",
        subcategory: "Combos",
        price: 999,
        originalPrice: 1299,
        badge: "LIMITED",
        variants: createGlassVariants([
          8, 12, 15, 13, 7, 20, 18, 26, 24, 19, 11, 8,
        ]),
        description:
          "A coordinated glass bangle combo with traditional colours for a complete festive look.",
      }),
    ],
  },
};

export const products = Object.values(categories)
  .flatMap((category) => category.products)
  .map((product) => ({
    ...product,
    href: product.href || `/product/${product.slug}`,
  }));

export const featuredProducts = [
  "p001",
  "p002",
  "p003",
  "p004",
].map((id) => products.find((product) => product.id === id));

export function getProductById(productId) {
  return products.find((product) => product.id === productId);
}

export function getProductBySlug(slug) {
  return products.find(
    (product) =>
      product.slug === slug || product.legacySlugs?.includes(slug),
  );
}

export function getCategoryBySlug(slug) {
  return categories[slug] ?? null;
}

export default categories;
