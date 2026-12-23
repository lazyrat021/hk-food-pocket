// 香港地區分類設定（港島 / 九龍 / 新界 / 離島 / 海外）
// 支援地區中英文名稱與熱門程度排序，方便按地區搵食

window.HK_REGIONS = [
  {
    id: "香港島",
    name: "香港島",
    shortName: "港島",
    en: "Hong Kong Island",
    accent: "#C84B31",
    districts: [
      { name: "銅鑼灣", en: "Causeway Bay", popular: true },
      { name: "灣仔", en: "Wan Chai", popular: true },
      { name: "中環", en: "Central", popular: true },
      { name: "上環", en: "Sheung Wan", popular: true },
      { name: "大坑", en: "Tai Hang", popular: true },
      { name: "天后", en: "Tin Hau", popular: true },
      { name: "西營盤", en: "Sai Ying Pun", popular: true },
      { name: "堅尼地城", en: "Kennedy Town", popular: true },
      { name: "北角", en: "North Point", popular: false },
      { name: "炮台山", en: "Fortress Hill", popular: false },
      { name: "跑馬地", en: "Happy Valley", popular: false },
      { name: "金鐘", en: "Admiralty", popular: false },
      { name: "鰂魚涌", en: "Quarry Bay", popular: false },
      { name: "太古", en: "Tai Koo", popular: false },
      { name: "西灣河", en: "Sai Wan Ho", popular: false },
      { name: "筲箕灣", en: "Shau Kei Wan", popular: false },
      { name: "柴灣", en: "Chai Wan", popular: false },
      { name: "香港仔", en: "Aberdeen", popular: false },
      { name: "黃竹坑", en: "Wong Chuk Hang", popular: false },
      { name: "赤柱", en: "Stanley", popular: false }
    ]
  },
  {
    id: "九龍",
    name: "九龍",
    shortName: "九龍",
    en: "Kowloon",
    accent: "#B85D19",
    districts: [
      { name: "尖沙咀", en: "Tsim Sha Tsui", popular: true },
      { name: "旺角", en: "Mong Kok", popular: true },
      { name: "深水埗", en: "Sham Shui Po", popular: true },
      { name: "太子", en: "Prince Edward", popular: true },
      { name: "佐敦", en: "Jordan", popular: true },
      { name: "油麻地", en: "Yau Ma Tei", popular: true },
      { name: "大角咀", en: "Tai Kok Tsui", popular: true },
      { name: "觀塘", en: "Kwun Tong", popular: true },
      { name: "紅磡", en: "Hung Hom", popular: true },
      { name: "九龍城", en: "Kowloon City", popular: true },
      { name: "長沙灣", en: "Cheung Sha Wan", popular: false },
      { name: "荔枝角", en: "Lai Chi Kok", popular: false },
      { name: "土瓜灣", en: "To Kwa Wan", popular: false },
      { name: "啟德", en: "Kai Tak", popular: false },
      { name: "新蒲崗", en: "San Po Kong", popular: false },
      { name: "九龍灣", en: "Kowloon Bay", popular: false },
      { name: "九龍塘", en: "Kowloon Tong", popular: false },
      { name: "黃大仙", en: "Wong Tai Sin", popular: false },
      { name: "鑽石山", en: "Diamond Hill", popular: false },
      { name: "何文田", en: "Ho Man Tin", popular: false }
    ]
  },
  {
    id: "新界",
    name: "新界",
    shortName: "新界",
    en: "New Territories",
    accent: "#2E7D5B",
    districts: [
      { name: "荃灣", en: "Tsuen Wan", popular: true },
      { name: "沙田", en: "Sha Tin", popular: true },
      { name: "大圍", en: "Tai Wai", popular: true },
      { name: "元朗", en: "Yuen Long", popular: true },
      { name: "葵芳", en: "Kwai Fong", popular: true },
      { name: "將軍澳", en: "Tseung Kwan O", popular: true },
      { name: "大埔", en: "Tai Po", popular: true },
      { name: "屯門", en: "Tuen Mun", popular: true },
      { name: "西貢", en: "Sai Kung", popular: false },
      { name: "馬鞍山", en: "Ma On Shan", popular: false },
      { name: "天水圍", en: "Tin Shui Wai", popular: false },
      { name: "粉嶺", en: "Fanling", popular: false },
      { name: "上水", en: "Sheung Shui", popular: false },
      { name: "青衣", en: "Tsing Yi", popular: false },
      { name: "火炭", en: "Fo Tan", popular: false }
    ]
  },
  {
    id: "離島",
    name: "離島",
    shortName: "離島",
    en: "Islands",
    accent: "#2B6CB0",
    districts: [
      { name: "東涌", en: "Tung Chung", popular: true },
      { name: "長洲", en: "Cheung Chau", popular: true },
      { name: "南丫島", en: "Lamma Island", popular: true },
      { name: "大澳", en: "Tai O", popular: false },
      { name: "坪洲", en: "Peng Chau", popular: false },
      { name: "愉景灣", en: "Discovery Bay", popular: false }
    ]
  },
  {
    id: "海外",
    name: "海外 / 其他",
    shortName: "海外",
    en: "Overseas",
    accent: "#6B46C1",
    districts: [
      { name: "澳門", en: "Macau", popular: true },
      { name: "深圳", en: "Shenzhen", popular: true },
      { name: "日本", en: "Japan", popular: true },
      { name: "台灣", en: "Taiwan", popular: true },
      { name: "其他", en: "Others", popular: false }
    ]
  }
];

window.PRICE_OPTIONS = [
  { id: "$", label: "$", desc: "$100 以下" },
  { id: "$$", label: "$$", desc: "$100–250" },
  { id: "$$$", label: "$$$", desc: "$250–500" },
  { id: "$$$$", label: "$$$$", desc: "$500 以上" }
];
