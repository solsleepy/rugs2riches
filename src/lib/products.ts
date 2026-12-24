export type Product = {
  id: string;
  name: string;
  type: "hoodie" | "tshirt" | "hat" | "case" | "toy";
  basePrice: number;
  stock: number;
  sold: number;
  colors: { name: string; hex: string }[];
  image: string;
  description: string;
  category: "new" | "best-price" | "best-sellers";
};

export const products: Product[] = [
  {
    id: "diamond-hat",
    name: "Diamond Hands Hat",
    type: "hat",
    basePrice: 29.99,
    stock: 50,
    sold: 12,
    colors: [
      { name: "Black", hex: "#111" },
      { name: "Green", hex: "#00ff88" },
      { name: "Red", hex: "#ff3355" },
    ],
    image: "https://drive.google.com/uc?export=view&id=1RRN17Yhfm2Wo6nEpzBh01m0a6xFnEH17",
    description: "Hold through the dip. Rough embroidered diamond hands.",
    category: "best-sellers",
  },
  {
    id: "r2r-hoodie",
    name: "R2R Chart Hoodie",
    type: "hoodie",
    basePrice: 59.99,
    stock: 40,
    sold: 8,
    colors: [
      { name: "Black", hex: "#111" },
      { name: "Washed Black", hex: "#222" },
    ],
    image: "https://drive.google.com/uc?export=view&id=1ufbuFyFE09GAr4HUX7U3opxzvMuRODiQ",
    description: "Heavy blend with the rising chart printed roughly on the back.",
    category: "new",
  },
  {
    id: "r2r-tee",
    name: "Rugs2Riches Tee",
    type: "tshirt",
    basePrice: 34.99,
    stock: 80,
    sold: 25,
    colors: [
      { name: "Black", hex: "#111" },
      { name: "White", hex: "#eee" },
      { name: "Green", hex: "#00ff88" },
    ],
    image: "https://drive.google.com/uc?export=view&id=1bTm6jkXhcDT80DGEm3ToyhIaqSpMIlLu",
    description: "Garment dyed tee. Front R logo, back chart.",
    category: "best-price",
  },
  {
    id: "rug-hat",
    name: "Rug Hat",
    type: "hat",
    basePrice: 24.99,
    stock: 30,
    sold: 5,
    colors: [
      { name: "Natural", hex: "#c4a574" },
      { name: "Black", hex: "#111" },
    ],
    image: "https://drive.google.com/uc?export=view&id=1P_dzm3OdyqRUl1VzGfzQx1azDqHZZCQP",
    description: "From rugs to riches. Textured weave feel.",
    category: "new",
  },
  {
    id: "iphone-case",
    name: "Chart iPhone Case",
    type: "case",
    basePrice: 19.99,
    stock: 100,
    sold: 40,
    colors: [
      { name: "Clear", hex: "#ffffff" },
      { name: "Black", hex: "#111" },
    ],
    image: "https://drive.google.com/uc?export=view&id=1M7AM_oG4hf_z4nii5jq2AoD0VCKDKU1V",
    description: "Protect your bag while the chart goes up.",
    category: "best-sellers",
  },
  {
    id: "coin-toy",
    name: "Coin Stress Toy",
    type: "toy",
    basePrice: 9.99,
    stock: 200,
    sold: 60,
    colors: [
      { name: "Gold", hex: "#ffd700" },
      { name: "Green", hex: "#00ff88" },
    ],
    image: "https://drive.google.com/uc?export=view&id=1ygmpGBP2UAMOiNrSLcl_sL4HKaLlVJ89",
    description: "Squeeze the volatility out.",
    category: "best-price",
  },
];

export function getCurrentPrice(product: Product): number {
  const soldRatio = Math.min(product.sold / product.stock, 1);
  const increase = soldRatio * 0.1;
  return Math.round(product.basePrice * (1 + increase) * 100) / 100;
}

export function getProduct(id: string) {
  return products.find((p) => p.id === id);
}
