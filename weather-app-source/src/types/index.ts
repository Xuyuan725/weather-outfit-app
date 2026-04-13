export type WeatherCondition =
  | 'sunny'
  | 'cloudy'
  | 'rainy'
  | 'snowy'
  | 'windy'
  | 'foggy'
  | 'thunderstorm'
  | 'drizzle'
  | 'partly_cloudy';

export interface WeatherData {
  city: string;
  country: string;
  temperature: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  condition: WeatherCondition;
  conditionText: string;
  icon: string;
  updatedAt: number;
  uvIndex?: number;
  visibility?: number;
}

export type StylePreference = 'casual' | 'office' | 'sport' | 'formal';
export type ClothingCategory = 'top' | 'bottom' | 'outerwear' | 'shoes' | 'accessory' | 'dress';
export type Season = 'spring' | 'summer' | 'autumn' | 'winter' | 'all';
export type ClothingColor =
  | 'white'
  | 'black'
  | 'gray'
  | 'red'
  | 'blue'
  | 'green'
  | 'yellow'
  | 'pink'
  | 'purple'
  | 'orange'
  | 'brown'
  | 'beige'
  | 'navy'
  | 'other';

export interface OutfitItem {
  category: ClothingCategory;
  name: string;
  description: string;
  emoji: string;
  fromWardrobe?: boolean;
  wardrobeItemId?: string;
}

export interface OutfitRecommendation {
  id: string;
  items: OutfitItem[];
  accessories: string[];
  styleTag: string;
  tip: string;
  weatherSnapshot: WeatherData;
  createdAt: number;
  isFavorited: boolean;
}

export interface WardrobeItem {
  id: string;
  name: string;
  category: ClothingCategory;
  color: ClothingColor;
  season: Season[];
  style: StylePreference[];
  imageUrl?: string;
  tags: string[];
  createdAt: number;
}

export interface HistoryRecord {
  id: string;
  date: string;
  weather: WeatherData;
  outfit: OutfitRecommendation;
  isFavorited: boolean;
}

export interface UserSettings {
  temperatureUnit: 'celsius' | 'fahrenheit';
  stylePreference: StylePreference;
  defaultCity: string;
  useGPS: boolean;
}

export type ViewType = 'home' | 'wardrobe' | 'history' | 'settings';
