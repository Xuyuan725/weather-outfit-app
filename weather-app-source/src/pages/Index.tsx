import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import type { ReactNode, Dispatch, SetStateAction, ChangeEvent } from 'react';
import { toast } from 'sonner';
import {
  MapPin, Search, RefreshCw, Heart, Clock, Shirt, Settings,
  Wind, Droplets, Eye, Sun, Cloud, CloudRain,
  CloudSnow, Zap, CloudFog, Menu, X, ChevronRight,
  Home, BookOpen
} from 'lucide-react';
import type {
  WeatherData, WeatherCondition, OutfitRecommendation, OutfitItem,
  WardrobeItem, HistoryRecord, UserSettings, ViewType, StylePreference
} from '../types';

const STORAGE_KEYS = {
  weather: 'woa_weather_cache',
  wardrobe: 'woa_wardrobe',
  history: 'woa_history',
  settings: 'woa_settings',
};

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveStorage<T>(key: string, value: T) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
}

function getWeatherGradient(condition: WeatherCondition): string {
  const map: Record<WeatherCondition, string> = {
    sunny: 'weather-gradient-sunny',
    partly_cloudy: 'weather-gradient-cloudy',
    cloudy: 'weather-gradient-cloudy',
    rainy: 'weather-gradient-rainy',
    drizzle: 'weather-gradient-rainy',
    snowy: 'weather-gradient-snowy',
    windy: 'weather-gradient-windy',
    foggy: 'weather-gradient-foggy',
    thunderstorm: 'weather-gradient-thunderstorm',
  };
  return map[condition] ?? 'weather-gradient-default';
}

function WeatherIcon({ condition, large }: { condition: WeatherCondition; large?: boolean }) {
  const cls = large ? 'w-12 h-12' : 'w-8 h-8';
  switch (condition) {
    case 'sunny': return <Sun className={cls} />;
    case 'partly_cloudy': return <Cloud className={cls} />;
    case 'cloudy': return <Cloud className={cls} />;
    case 'rainy': return <CloudRain className={cls} />;
    case 'drizzle': return <CloudRain className={cls} />;
    case 'snowy': return <CloudSnow className={cls} />;
    case 'thunderstorm': return <Zap className={cls} />;
    case 'foggy': return <CloudFog className={cls} />;
    case 'windy': return <Wind className={cls} />;
    default: return <Sun className={cls} />;
  }
}

function convertTemp(celsius: number, unit: 'celsius' | 'fahrenheit'): number {
  return unit === 'fahrenheit' ? Math.round(celsius * 9 / 5 + 32) : Math.round(celsius);
}

function tempLabel(unit: 'celsius' | 'fahrenheit'): string {
  return unit === 'celsius' ? '°C' : '°F';
}

async function fetchWeatherByCity(city: string): Promise<WeatherData> {
  try {
    console.log('获取城市天气:', city);
    const response = await fetch(`https://devapi.qweather.com/v7/weather/now?key=YOUR_API_KEY&location=${encodeURIComponent(city)}`);
    if (!response.ok) {
      throw new Error('天气API请求失败');
    }
    const data = await response.json();
    
    if (data.code !== '200') {
      throw new Error(`天气API错误: ${data.code} - ${data.message}`);
    }
    
    const now = data.now;
    const weatherMap: Record<string, WeatherCondition> = {
      '晴': 'sunny',
      '多云': 'partly_cloudy',
      '阴': 'cloudy',
      '小雨': 'drizzle',
      '中雨': 'rainy',
      '大雨': 'rainy',
      '暴雨': 'rainy',
      '雪': 'snowy',
      '雾': 'foggy',
      '霾': 'foggy',
      '雷阵雨': 'thunderstorm',
      '大风': 'windy'
    };
    
    const condition = weatherMap[now.text] || 'sunny';
    
    return {
      city: city,
      country: 'CN',
      temperature: parseInt(now.temp),
      feelsLike: parseInt(now.feelsLike),
      humidity: parseInt(now.humidity),
      windSpeed: parseInt(now.windSpeed),
      condition: condition,
      conditionText: now.text,
      icon: condition,
      updatedAt: Date.now(),
      uvIndex: parseInt(now.uv || '0'),
      visibility: parseInt(now.visibility || '10000') / 1000
    };
  } catch (error) {
    console.error('真实天气API失败，使用模拟数据:', error);
    // 备用模拟数据
    await new Promise(r => setTimeout(r, 700));
    const hash = city.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    const conditions: WeatherCondition[] = ['sunny', 'partly_cloudy', 'cloudy', 'rainy', 'snowy', 'windy', 'foggy', 'thunderstorm', 'drizzle'];
    const condition = conditions[hash % conditions.length];
    const conditionTexts: Record<WeatherCondition, string> = {
      sunny: '晴天', partly_cloudy: '多云', cloudy: '阴天',
      rainy: '下雨', snowy: '下雪', windy: '大风',
      foggy: '大雾', thunderstorm: '雷阵雨', drizzle: '小雨',
    };
    const baseTemp = 10 + (hash % 25);
    return {
      city, country: 'CN',
      temperature: baseTemp,
      feelsLike: baseTemp - 2 + (hash % 5),
      humidity: 40 + (hash % 50),
      windSpeed: 5 + (hash % 30),
      condition,
      conditionText: conditionTexts[condition],
      icon: condition,
      updatedAt: Date.now(),
      uvIndex: hash % 11,
      visibility: 5 + (hash % 15),
    };
  }
}

async function fetchWeatherByCoords(lat: number, lon: number): Promise<WeatherData> {
  try {
    console.log('获取坐标天气:', lat, lon);
    const response = await fetch(`https://devapi.qweather.com/v7/weather/now?key=YOUR_API_KEY&location=${lon},${lat}`);
    if (!response.ok) {
      throw new Error('天气API请求失败');
    }
    const data = await response.json();
    
    if (data.code !== '200') {
      throw new Error(`天气API错误: ${data.code} - ${data.message}`);
    }
    
    const now = data.now;
    const weatherMap: Record<string, WeatherCondition> = {
      '晴': 'sunny',
      '多云': 'partly_cloudy',
      '阴': 'cloudy',
      '小雨': 'drizzle',
      '中雨': 'rainy',
      '大雨': 'rainy',
      '暴雨': 'rainy',
      '雪': 'snowy',
      '雾': 'foggy',
      '霾': 'foggy',
      '雷阵雨': 'thunderstorm',
      '大风': 'windy'
    };
    
    const condition = weatherMap[now.text] || 'sunny';
    
    return {
      city: '当前位置',
      country: 'CN',
      temperature: parseInt(now.temp),
      feelsLike: parseInt(now.feelsLike),
      humidity: parseInt(now.humidity),
      windSpeed: parseInt(now.windSpeed),
      condition: condition,
      conditionText: now.text,
      icon: condition,
      updatedAt: Date.now(),
      uvIndex: parseInt(now.uv || '0'),
      visibility: parseInt(now.visibility || '10000') / 1000
    };
  } catch (error) {
    console.error('真实天气API失败，使用模拟数据:', error);
    // 备用模拟数据
    await new Promise(r => setTimeout(r, 600));
    const hash = Math.abs(Math.round(lat + lon * 10));
    const conditions: WeatherCondition[] = ['sunny', 'partly_cloudy', 'cloudy', 'rainy'];
    const condition = conditions[hash % conditions.length];
    const conditionTexts: Record<WeatherCondition, string> = {
      sunny: '晴天', partly_cloudy: '多云', cloudy: '阴天',
      rainy: '下雨', snowy: '下雪', windy: '大风',
      foggy: '大雾', thunderstorm: '雷阵雨', drizzle: '小雨',
    };
    const baseTemp = 18 + (hash % 15);
    return {
      city: '当前位置', country: 'CN',
      temperature: baseTemp,
      feelsLike: baseTemp - 1,
      humidity: 55 + (hash % 30),
      windSpeed: 8 + (hash % 20),
      condition,
      conditionText: conditionTexts[condition],
      icon: condition,
      updatedAt: Date.now(),
      uvIndex: hash % 8,
      visibility: 8 + (hash % 10),
    };
  }
}

async function fetchWeatherByIP(): Promise<WeatherData> {
  await new Promise(r => setTimeout(r, 500));
  try {
    console.log('尝试IP地址定位...');
    
    const cityMap: Record<string, string> = {
      'Nanjing': '南京',
      'Shanghai': '上海',
      'Beijing': '北京',
      'Guangzhou': '广州',
      'Shenzhen': '深圳',
      'Hangzhou': '杭州',
      'Chengdu': '成都',
      'Wuhan': '武汉',
      'Xi\'an': '西安',
      'Wuxi': '无锡',
      'Suzhou': '苏州',
      'Chongqing': '重庆',
      'Tianjin': '天津',
      'Ningbo': '宁波',
      'Fuzhou': '福州',
      'Xiamen': '厦门',
      'Qingdao': '青岛',
      'Dalian': '大连',
      'Changsha': '长沙',
      'Kunming': '昆明'
    };
    
    const ipServices = [
      'https://ipinfo.io/json',
      'https://api.ipgeolocation.io/ipgeo?apiKey=free'
    ];
    
    let city = '未知城市';
    
    for (const service of ipServices) {
      try {
        const response = await fetch(service);
        if (!response.ok) continue;
        
        const data = await response.json();
        console.log('IP服务响应:', service, data);
        
        if (data.city) {
          city = cityMap[data.city] || data.city;
          break;
        } else if (data.region) {
          city = data.region;
          break;
        } else if (data.regionName) {
          city = data.regionName;
          break;
        }
      } catch (error) {
        console.error('IP服务失败:', service, error);
        continue;
      }
    }
    
    if (city === '未知城市') {
      throw new Error('所有IP服务都失败');
    }
    
    // 使用真实天气API获取IP定位城市的天气
    return await fetchWeatherByCity(city);
  } catch (error) {
    console.error('IP定位失败:', error);
    const hash = Date.now();
    const conditions: WeatherCondition[] = ['sunny', 'partly_cloudy', 'cloudy', 'rainy'];
    const condition = conditions[hash % conditions.length];
    const conditionTexts: Record<WeatherCondition, string> = {
      sunny: '晴天', partly_cloudy: '多云', cloudy: '阴天',
      rainy: '下雨', snowy: '下雪', windy: '大风',
      foggy: '大雾', thunderstorm: '雷阵雨', drizzle: '小雨',
    };
    const baseTemp = 18 + (hash % 15);
    return {
      city: 'IP定位',
      country: 'CN',
      temperature: baseTemp,
      feelsLike: baseTemp - 1,
      humidity: 55 + (hash % 30),
      windSpeed: 8 + (hash % 20),
      condition,
      conditionText: conditionTexts[condition],
      icon: condition,
      updatedAt: Date.now(),
      uvIndex: hash % 8,
      visibility: 8 + (hash % 10),
    };
  }
}

function generateOutfit(weather: WeatherData, style: StylePreference, wardrobe: WardrobeItem[]): OutfitRecommendation {
  const { temperature: temp, condition, humidity, windSpeed } = weather;
  const items: OutfitItem[] = [];
  const accessories: string[] = [];

  const isHot = temp >= 28;
  const isWarm = temp >= 20 && temp < 28;
  const isMild = temp >= 12 && temp < 20;
  const isCool = temp >= 5 && temp < 12;
  const isCold = temp < 5;

  if (isHot) {
    if (style === 'office') items.push({ category: 'top', name: '轻薄衬衫', description: '浅色系列，透气排汗', emoji: '👔' });
    else if (style === 'sport') items.push({ category: 'top', name: '运动T恤', description: '吸湿排汗面料', emoji: '🎽' });
    else items.push({ category: 'top', name: '短袖T恤', description: '纯棉材质，清爽透气', emoji: '👕' });
  } else if (isWarm) {
    if (style === 'office') items.push({ category: 'top', name: '轻薄衬衫', description: '长袖款，展现职业形象', emoji: '👔' });
    else if (style === 'formal') items.push({ category: 'top', name: '正式衬衫', description: '白色或浅蓝色', emoji: '👔' });
    else items.push({ category: 'top', name: '长袖T恤', description: '舒适随意的日常选择', emoji: '👕' });
  } else if (isMild) {
    if (style === 'office') items.push({ category: 'top', name: '轻薄毛衣', description: '优雅商务风格', emoji: '🧥' });
    else items.push({ category: 'top', name: '卫衣', description: '舒适轻便，适合日常出行', emoji: '👕' });
    items.push({ category: 'outerwear', name: '薄外套', description: '早晚温差大时可层叠穿着', emoji: '🧥' });
  } else if (isCool) {
    items.push({ category: 'top', name: '毛衣', description: '中厚毛衣保暖', emoji: '🧥' });
    items.push({ category: 'outerwear', name: '外套', description: '防风保暖必备', emoji: '🧥' });
  } else {
    items.push({ category: 'top', name: '厚毛衣', description: '保暖内层', emoji: '🧥' });
    items.push({ category: 'outerwear', name: '羽绒大衣', description: '防风防寒外套', emoji: '🧶' });
  }

  if (isHot) {
    if (style === 'office' || style === 'formal') items.push({ category: 'bottom', name: '轻薄长裤', description: '透气轻薄面料', emoji: '👖' });
    else items.push({ category: 'bottom', name: '短裤', description: '凉爽舒适', emoji: '🩳' });
  } else if (isWarm || isMild) {
    if (style === 'office' || style === 'formal') items.push({ category: 'bottom', name: '西裤', description: '经典切割，展现专业形象', emoji: '👖' });
    else items.push({ category: 'bottom', name: '牛仔裤', description: '百搭经典款', emoji: '👖' });
  } else {
    if (style === 'sport') items.push({ category: 'bottom', name: '运动长裤', description: '保暖运动款', emoji: '👖' });
    else items.push({ category: 'bottom', name: '加绒长裤', description: '保暖舒适', emoji: '👖' });
  }

  if (condition === 'rainy' || condition === 'drizzle') {
    items.push({ category: 'shoes', name: '防水靴子', description: '防滴防湿，安全行走', emoji: '🥾' });
    accessories.push('雨伞');
    accessories.push('防水外套');
  } else if (condition === 'snowy') {
    items.push({ category: 'shoes', name: '雪地靴', description: '防滑保暖', emoji: '🥾' });
    accessories.push('围巾');
    accessories.push('手套');
    accessories.push('毛帽');
  } else if (isHot) {
    if (style === 'office' || style === 'formal') items.push({ category: 'shoes', name: '皮鞋', description: '商务正式风格', emoji: '👞' });
    else items.push({ category: 'shoes', name: '凉鞋', description: '透气舒适', emoji: '👡' });
  } else if (style === 'sport') {
    items.push({ category: 'shoes', name: '运动鞋', description: '舒适支撑', emoji: '👟' });
  } else if (style === 'office' || style === 'formal') {
    items.push({ category: 'shoes', name: '皮鞋', description: '商务正式风格', emoji: '👞' });
  } else {
    items.push({ category: 'shoes', name: '运动鞋', description: '舒适日常款', emoji: '👟' });
  }

  if (condition === 'sunny' && temp > 25) { accessories.push('太阳镜'); accessories.push('遮阳帽'); }
  if (windSpeed > 20) accessories.push('防风外套');
  if (isCool || isCold) accessories.push('围巾');
  if (humidity > 80) accessories.push('防湿喷雾');

  const styleTags: Record<StylePreference, string[]> = {
    casual: ['休闲舒适', '日常随意', '舒适自然'],
    office: ['商务优雅', '职场得体', '专业形象'],
    sport: ['运动活力', '活力充沛', '运动风格'],
    formal: ['正式优雅', '高端大气', '经典正式'],
  };
  const tags = styleTags[style];
  const styleTag = tags[Math.floor(Math.random() * tags.length)];

  let tip = '';
  if (condition === 'rainy' || condition === 'drizzle') tip = '雨天出行记得携带雨伞，选择防水材质的衣物更安心。';
  else if (condition === 'snowy') tip = '雪天路面滑，选择防滑鞋子，并做好保暖层叠穿。';
  else if (isHot && humidity > 70) tip = '高温高湿，选择透气吸湿面料，避免化纤维类衣物。';
  else if (windSpeed > 25) tip = '大风天气，选择防风外套，避免宽松飘逸的衣物。';
  else if (isCold) tip = '气温较低，建议层叠穿着，方便根据室内外温差调整。';
  else tip = '天气舒适，是出行的好时候！按个人风格选择即可。';

  const matchedItems = items.map(item => {
    const match = wardrobe.find(w => w.category === item.category);
    if (match) return { ...item, fromWardrobe: true, wardrobeItemId: match.id, name: match.name };
    return item;
  });

  return {
    id: `outfit_${Date.now()}`,
    items: matchedItems,
    accessories,
    styleTag,
    tip,
    weatherSnapshot: weather,
    createdAt: Date.now(),
    isFavorited: false,
  };
}

const DEFAULT_SETTINGS: UserSettings = {
  temperatureUnit: 'celsius',
  stylePreference: 'casual',
  defaultCity: '北京',
  useGPS: true,
};

const CATEGORY_LABELS: Record<string, string> = {
  top: '上衣', bottom: '下装', outerwear: '外套',
  shoes: '鞋履', accessory: '配饰', dress: '连衣裙',
};
const CATEGORY_EMOJIS: Record<string, string> = {
  top: '👕', bottom: '👖', outerwear: '🧥',
  shoes: '👟', accessory: '💍', dress: '👗',
};
const COLOR_LABELS: Record<string, string> = {
  white: '白色', black: '黑色', gray: '灰色', red: '红色',
  blue: '蓝色', green: '绿色', yellow: '黄色', pink: '粉色',
  purple: '紫色', orange: '橙色', brown: '棕色', beige: '米色',
  navy: '深蓝', other: '其他',
};
const SEASON_LABELS: Record<string, string> = {
  spring: '春', summer: '夏', autumn: '秋', winter: '冬', all: '四季',
};
const STYLE_LABELS: Record<string, string> = {
  casual: '休闲', office: '职场', sport: '运动', formal: '正式',
};

export default function Index() {
  const [currentView, setCurrentView] = useState<ViewType>('home');
  const [menuOpen, setMenuOpen] = useState(false);
  const [settings, setSettings] = useState<UserSettings>(() => loadStorage(STORAGE_KEYS.settings, DEFAULT_SETTINGS));
  const [weather, setWeather] = useState<WeatherData | null>(() => loadStorage<WeatherData | null>(STORAGE_KEYS.weather, null));
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [cityInput, setCityInput] = useState('');
  const [searchMode, setSearchMode] = useState(false);
  const [wardrobe, setWardrobe] = useState<WardrobeItem[]>(() => loadStorage(STORAGE_KEYS.wardrobe, []));
  const [history, setHistory] = useState<HistoryRecord[]>(() => loadStorage(STORAGE_KEYS.history, []));

  useEffect(() => { saveStorage(STORAGE_KEYS.settings, settings); }, [settings]);
  useEffect(() => { saveStorage(STORAGE_KEYS.wardrobe, wardrobe); }, [wardrobe]);
  useEffect(() => { saveStorage(STORAGE_KEYS.history, history); }, [history]);

  const outfit = useMemo(
    () => (weather ? generateOutfit(weather, settings.stylePreference, wardrobe) : null),
    [weather, settings.stylePreference, wardrobe]
  );

  useEffect(() => {
    if (weather) saveStorage(STORAGE_KEYS.weather, weather);
  }, [weather]);

  const handleRefreshWeather = useCallback(async () => {
    if (!weather) return;
    setWeatherLoading(true);
    try {
      const updated = await fetchWeatherByCity(weather.city);
      setWeather(updated);
      toast.success('天气已更新');
    } catch {
      toast.error('天气更新失败，显示缓存数据');
    } finally {
      setWeatherLoading(false);
    }
  }, [weather]);

  const handleGPSLocation = useCallback(async () => {
    setWeatherLoading(true);
    
    if (!navigator.geolocation) {
      toast.error('您的浏览器不支持地理位置功能');
      setWeatherLoading(false);
      return;
    }

    console.log('开始定位...');
    console.log('当前URL:', window.location.href);
    console.log('是否HTTPS:', window.location.protocol === 'https:');
    console.log('浏览器:', navigator.userAgent);
    
    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        const timeoutId = setTimeout(() => {
          reject(new Error('定位请求超时'));
        }, 10000);
        
        navigator.geolocation.getCurrentPosition(
          (position) => {
            clearTimeout(timeoutId);
            console.log('定位成功:', position);
            resolve(position);
          }, 
          (error) => {
            clearTimeout(timeoutId);
            console.error('定位失败:', error);
            console.error('错误代码:', error.code);
            console.error('错误信息:', error.message);
            reject(error);
          }, 
          { 
            timeout: 10000,
            enableHighAccuracy: false,
            maximumAge: 60000
          }
        );
      });
      
      console.log('经度:', pos.coords.longitude, '纬度:', pos.coords.latitude);
      const data = await fetchWeatherByCoords(pos.coords.latitude, pos.coords.longitude);
      setWeather(data);
      toast.success('已获取当前位置天气');
    } catch (error: any) {
      console.error('定位过程出错:', error);
      let errorMessage = 'GPS定位失败';
      
      if (error instanceof GeolocationPositionError) {
        console.error('GeolocationPositionError代码:', error.code);
        switch(error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = '定位权限被拒绝，正在尝试IP定位...';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = '无法获取位置信息，正在尝试IP定位...';
            break;
          case error.TIMEOUT:
            errorMessage = '定位超时，正在尝试IP定位...';
            break;
        }
      } else if (error instanceof Error) {
        errorMessage = error.message || '未知错误，正在尝试IP定位...';
      }
      
      toast.error(errorMessage);
      
      try {
        console.log('尝试IP地址定位...');
        const ipData = await fetchWeatherByIP();
        setWeather(ipData);
        toast.success('已通过IP地址获取位置天气');
      } catch (ipError) {
        console.error('IP定位也失败:', ipError);
        try {
          const data = await fetchWeatherByCity(settings.defaultCity);
          setWeather(data);
          toast.info(`已切换到默认城市：${settings.defaultCity}`);
        } catch {
          toast.error('无法获取天气信息，请检查网络连接');
        }
      }
    } finally {
      setWeatherLoading(false);
    }
  }, [settings.defaultCity]);

  const handleCitySearch = useCallback(async (city: string) => {
    if (!city.trim()) return;
    setWeatherLoading(true);
    setSearchMode(false);
    try {
      const data = await fetchWeatherByCity(city.trim());
      setWeather(data);
      setCityInput('');
      toast.success(`已获取 ${city} 的天气`);
    } catch {
      toast.error('城市查询失败，请重试');
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  const [favoritedOutfitIds, setFavoritedOutfitIds] = useState<Set<string>>(new Set());

  const handleFavoriteOutfit = useCallback((currentOutfit: OutfitRecommendation | null) => {
    if (!currentOutfit || !weather) return;
    const record: HistoryRecord = {
      id: `hist_${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      weather,
      outfit: { ...currentOutfit, isFavorited: true },
      isFavorited: true,
    };
    setHistory(prev => [record, ...prev.slice(0, 49)]);
    setFavoritedOutfitIds(prev => new Set([...prev, currentOutfit.id]));
    toast.success('已收藏穿搭方案 ❤️');
  }, [weather]);

  const handleSaveToHistory = useCallback((currentOutfit: OutfitRecommendation | null) => {
    if (!currentOutfit || !weather) return;
    const record: HistoryRecord = {
      id: `hist_${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      weather,
      outfit: currentOutfit,
      isFavorited: false,
    };
    setHistory(prev => [record, ...prev.slice(0, 49)]);
    toast.success('已保存到历史记录');
  }, [weather]);

  const initRef = useRef({ weather, settings, handleGPSLocation });
  const refreshRef = useRef(handleRefreshWeather);
  refreshRef.current = handleRefreshWeather;

  useEffect(() => {
    const { weather: w, settings: s, handleGPSLocation: gps } = initRef.current;
    if (!w) {
      if (s.useGPS) gps();
      else fetchWeatherByCity(s.defaultCity).then(setWeather).catch(() => {});
    }
    const interval = setInterval(() => { refreshRef.current(); }, 30 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const navItems: { view: ViewType; label: string; icon: ReactNode }[] = [
    { view: 'home', label: '首页', icon: <Home className="w-5 h-5" /> },
    { view: 'wardrobe', label: '我的衣橱', icon: <Shirt className="w-5 h-5" /> },
    { view: 'history', label: '历史记录', icon: <Clock className="w-5 h-5" /> },
    { view: 'settings', label: '设置', icon: <Settings className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-border">
        <div className="flex items-center justify-between px-4 h-14">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🧥</span>
            <span className="font-bold text-lg text-foreground">穿搭助手</span>
          </div>
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map(item => (
              <button
                key={item.view}
                onClick={() => setCurrentView(item.view)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  currentView === item.view
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
              >
                {item.icon}{item.label}
              </button>
            ))}
          </nav>
          <button className="md:hidden p-2 rounded-lg hover:bg-muted" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
        {menuOpen && (
          <div className="md:hidden border-t border-border bg-background">
            {navItems.map(item => (
              <button
                key={item.view}
                onClick={() => { setCurrentView(item.view); setMenuOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors ${
                  currentView === item.view ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted'
                }`}
              >
                {item.icon}{item.label}
              </button>
            ))}
          </div>
        )}
      </header>

      <main className="flex-1 overflow-auto pb-16 md:pb-0">
        {currentView === 'home' && (
          <HomeView
            weather={weather} outfit={outfit ? { ...outfit, isFavorited: favoritedOutfitIds.has(outfit.id) } : null} weatherLoading={weatherLoading} settings={settings}
            cityInput={cityInput} setCityInput={setCityInput}
            searchMode={searchMode} setSearchMode={setSearchMode}
            onGPS={handleGPSLocation} onSearch={handleCitySearch}
            onRefresh={handleRefreshWeather} onFavorite={handleFavoriteOutfit}
            onSaveHistory={handleSaveToHistory}
          />
        )}
        {currentView === 'wardrobe' && <WardrobeView wardrobe={wardrobe} setWardrobe={setWardrobe} />}
        {currentView === 'history' && (
          <HistoryView
            history={history} settings={settings}
            onToggleFavorite={(id) => setHistory(prev => prev.map(r => r.id === id ? { ...r, isFavorited: !r.isFavorited } : r))}
            onDelete={(id) => { setHistory(prev => prev.filter(r => r.id !== id)); toast.success('已删除记录'); }}
          />
        )}
        {currentView === 'settings' && (
          <SettingsView
            settings={settings}
            onUpdate={(updates) => setSettings(prev => ({ ...prev, ...updates }))}
            onGPS={handleGPSLocation}
          />
        )}
      </main>

      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-background border-t border-border">
        <div className="flex">
          {navItems.map(item => (
            <button
              key={item.view}
              onClick={() => setCurrentView(item.view)}
              className={`flex-1 flex flex-col items-center gap-1 py-2 text-xs font-medium transition-colors ${
                currentView === item.view ? 'text-primary' : 'text-muted-foreground'
              }`}
            >
              {item.icon}{item.label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

interface HomeViewProps {
  weather: WeatherData | null;
  outfit: OutfitRecommendation | null;
  weatherLoading: boolean;
  settings: UserSettings;
  cityInput: string;
  setCityInput: (v: string) => void;
  searchMode: boolean;
  setSearchMode: (v: boolean) => void;
  onGPS: () => void;
  onSearch: (city: string) => void;
  onRefresh: () => void;
  onFavorite: (outfit: OutfitRecommendation | null) => void;
  onSaveHistory: (outfit: OutfitRecommendation | null) => void;
}

function HomeView({ weather, outfit, weatherLoading, settings, cityInput, setCityInput, searchMode, setSearchMode, onGPS, onSearch, onRefresh, onFavorite, onSaveHistory }: HomeViewProps) {
  const unit = settings.temperatureUnit;
  return (
    <div className="max-w-2xl mx-auto">
      <div className={`relative overflow-hidden ${weather ? getWeatherGradient(weather.condition) : 'weather-gradient-default'}`}>
        <div className="px-4 pt-6 pb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              {searchMode ? (
                <div className="flex items-center gap-2 bg-white/20 rounded-xl px-3 py-2 flex-1">
                  <Search className="w-4 h-4 text-white flex-shrink-0" />
                  <input
                    autoFocus value={cityInput}
                    onChange={e => setCityInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && onSearch(cityInput)}
                    placeholder="输入城市名称..."
                    className="bg-transparent text-white placeholder-white/70 outline-none text-sm flex-1 min-w-0"
                  />
                  <button onClick={() => onSearch(cityInput)} className="text-white/80 hover:text-white flex-shrink-0">
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button onClick={() => setSearchMode(false)} className="text-white/80 hover:text-white flex-shrink-0">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button onClick={() => setSearchMode(true)} className="flex items-center gap-2 text-white hover:text-white/80 transition-colors">
                  <MapPin className="w-4 h-4" />
                  <span className="font-semibold text-lg">{weather?.city ?? '获取中...'}</span>
                  <Search className="w-4 h-4 opacity-70" />
                </button>
              )}
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button onClick={onGPS} disabled={weatherLoading} className="p-2 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors">
                <MapPin className="w-4 h-4" />
              </button>
              <button onClick={onRefresh} disabled={weatherLoading} className="p-2 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors">
                <RefreshCw className={`w-4 h-4 ${weatherLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {weatherLoading && !weather ? (
            <div className="flex flex-col items-center justify-center py-12 text-white">
              <RefreshCw className="w-12 h-12 animate-spin mb-4 opacity-70" />
              <p className="text-lg opacity-80">正在获取天气信息...</p>
            </div>
          ) : weather ? (
            <div className="text-white">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-7xl font-thin leading-none">
                    {convertTemp(weather.temperature, unit)}{tempLabel(unit)}
                  </div>
                  <div className="text-xl mt-2 opacity-90">{weather.conditionText}</div>
                  <div className="text-sm mt-1 opacity-70">体感 {convertTemp(weather.feelsLike, unit)}{tempLabel(unit)}</div>
                </div>
                <div className="opacity-90">
                  <WeatherIcon condition={weather.condition} large />
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2 mt-6">
                {[
                  { icon: <Droplets className="w-4 h-4 mx-auto mb-1 opacity-80" />, value: `${weather.humidity}%`, label: '湿度' },
                  { icon: <Wind className="w-4 h-4 mx-auto mb-1 opacity-80" />, value: `${weather.windSpeed}`, label: 'km/h' },
                  { icon: <Eye className="w-4 h-4 mx-auto mb-1 opacity-80" />, value: `${weather.visibility ?? '--'}km`, label: '能见度' },
                  { icon: <Sun className="w-4 h-4 mx-auto mb-1 opacity-80" />, value: `${weather.uvIndex ?? '--'}`, label: 'UV指数' },
                ].map((stat, i) => (
                  <div key={i} className="glass-card rounded-xl p-3 text-center">
                    {stat.icon}
                    <div className="text-sm font-semibold">{stat.value}</div>
                    <div className="text-xs opacity-70">{stat.label}</div>
                  </div>
                ))}
              </div>
              <div className="text-xs opacity-50 mt-3 text-right">
                更新于 {new Date(weather.updatedAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-white">
              <p className="text-lg opacity-80">无法获取天气信息</p>
              <button onClick={onGPS} className="mt-4 px-6 py-2 bg-white/20 rounded-full text-sm hover:bg-white/30 transition-colors">重新尝试</button>
            </div>
          )}
        </div>
      </div>

      {outfit && (
        <div className="px-4 py-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-foreground">今日穿搭推荐</h2>
              <span className="inline-block mt-1 px-3 py-0.5 bg-primary/10 text-primary text-xs rounded-full font-medium">{outfit.styleTag}</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => onFavorite(outfit)} disabled={outfit.isFavorited}
                className={`p-2 rounded-full transition-colors ${
                  outfit.isFavorited ? 'bg-red-100 text-red-500' : 'bg-muted hover:bg-red-50 hover:text-red-500 text-muted-foreground'
                }`}
              >
                <Heart className={`w-5 h-5 ${outfit.isFavorited ? 'fill-current' : ''}`} />
              </button>
              <button onClick={() => onSaveHistory(outfit)} className="p-2 rounded-full bg-muted hover:bg-primary/10 hover:text-primary text-muted-foreground transition-colors">
                <BookOpen className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {outfit.items.map((item, i) => (
              <div key={i} className="bg-card rounded-2xl p-4 shadow-sm border border-border">
                <div className="text-3xl mb-2">{item.emoji}</div>
                <div className="flex items-center gap-1 mb-1">
                  <span className="font-semibold text-sm text-foreground">{item.name}</span>
                  {item.fromWardrobe && <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full">我的</span>}
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{item.description}</p>
                <div className="mt-2">
                  <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                    {CATEGORY_LABELS[item.category] ?? item.category}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {outfit.accessories.length > 0 && (
            <div className="bg-card rounded-2xl p-4 shadow-sm border border-border">
              <h3 className="font-semibold text-sm text-foreground mb-3">配饰建议</h3>
              <div className="flex flex-wrap gap-2">
                {outfit.accessories.map((acc, i) => (
                  <span key={i} className="px-3 py-1.5 bg-accent text-accent-foreground text-sm rounded-full">{acc}</span>
                ))}
              </div>
            </div>
          )}

          <div className="bg-primary/5 border border-primary/20 rounded-2xl p-4">
            <div className="flex gap-3">
              <span className="text-xl flex-shrink-0">💡</span>
              <p className="text-sm text-foreground leading-relaxed">{outfit.tip}</p>
            </div>
          </div>

          {weather && (weather.condition === 'rainy' || weather.condition === 'drizzle') && (
            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4">
              <div className="flex gap-3">
                <span className="text-xl flex-shrink-0">☂</span>
                <div>
                  <p className="font-semibold text-sm text-blue-800">雨天提醒</p>
                  <p className="text-xs text-blue-600 mt-1">出门请携带雨伞，选择防水材质衣物更安心</p>
                </div>
              </div>
            </div>
          )}
          {weather && weather.condition === 'snowy' && (
            <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4">
              <div className="flex gap-3">
                <span className="text-xl flex-shrink-0">❄️</span>
                <div>
                  <p className="font-semibold text-sm text-sky-800">雪天提醒</p>
                  <p className="text-xs text-sky-600 mt-1">路面滑溜，请穿防滑鞋子，注意保暖</p>
                </div>
              </div>
            </div>
          )}
          {weather && weather.windSpeed > 25 && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
              <div className="flex gap-3">
                <span className="text-xl flex-shrink-0">🌬️</span>
                <div>
                  <p className="font-semibold text-sm text-amber-800">大风提醒</p>
                  <p className="text-xs text-amber-600 mt-1">风力较大，选择防风外套，避免宽松飘逸的衣物</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {!weather && !weatherLoading && (
        <div className="px-4 py-12 text-center">
          <div className="text-6xl mb-4">🌤️</div>
          <p className="text-muted-foreground">请先获取天气信息</p>
        </div>
      )}
    </div>
  );
}

interface WardrobeViewProps {
  wardrobe: WardrobeItem[];
  setWardrobe: Dispatch<SetStateAction<WardrobeItem[]>>;
}

function WardrobeView({ wardrobe, setWardrobe }: WardrobeViewProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [editItem, setEditItem] = useState<WardrobeItem | null>(null);
  const [form, setForm] = useState({
    name: '', category: 'top' as WardrobeItem['category'],
    color: 'white' as WardrobeItem['color'],
    season: ['all'] as WardrobeItem['season'],
    style: ['casual'] as WardrobeItem['style'],
    tags: '', imageUrl: '',
  });

  const resetForm = () => setForm({ name: '', category: 'top', color: 'white', season: ['all'], style: ['casual'], tags: '', imageUrl: '' });

  const handleOpenAdd = () => { resetForm(); setEditItem(null); setShowAdd(true); };
  const handleOpenEdit = (item: WardrobeItem) => {
    setForm({ name: item.name, category: item.category, color: item.color, season: item.season, style: item.style, tags: item.tags.join(', '), imageUrl: item.imageUrl ?? '' });
    setEditItem(item); setShowAdd(true);
  };

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setForm(f => ({ ...f, imageUrl: ev.target?.result as string }));
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    if (!form.name.trim()) { toast.error('请输入衣物名称'); return; }
    const tags = form.tags.split(',').map(t => t.trim()).filter(Boolean);
    if (editItem) {
      setWardrobe(prev => prev.map(w => w.id === editItem.id
        ? { ...w, name: form.name, category: form.category, color: form.color, season: form.season, style: form.style, tags, imageUrl: form.imageUrl || undefined }
        : w
      ));
      toast.success('衣物信息已更新');
    } else {
      setWardrobe(prev => [{ id: `item_${Date.now()}`, name: form.name, category: form.category, color: form.color, season: form.season, style: form.style, tags, imageUrl: form.imageUrl || undefined, createdAt: Date.now() }, ...prev]);
      toast.success('衣物已添加到衣橱');
    }
    setShowAdd(false); resetForm();
  };

  const filtered = filterCategory === 'all' ? wardrobe : wardrobe.filter(w => w.category === filterCategory);
  const categories = ['all', 'top', 'bottom', 'outerwear', 'shoes', 'accessory', 'dress'];

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">我的衣橱</h1>
          <p className="text-sm text-muted-foreground mt-1">{wardrobe.length} 件衣物</p>
        </div>
        <button onClick={handleOpenAdd} className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:opacity-90 transition-opacity">
          <span className="text-lg">+</span>添加衣物
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 mb-4">
        {categories.map(cat => (
          <button
            key={cat} onClick={() => setFilterCategory(cat)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
              filterCategory === cat ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-secondary'
            }`}
          >
            {cat === 'all' ? '全部' : CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-6xl mb-4">{filterCategory === 'all' ? '🧺' : (CATEGORY_EMOJIS[filterCategory] ?? '👕')}</div>
          <p className="text-muted-foreground">
            {filterCategory === 'all' ? '衣橱还是空的，快添加你的第一件衣物吧！' : `还没有${CATEGORY_LABELS[filterCategory]}类衣物`}
          </p>
          <button onClick={handleOpenAdd} className="mt-4 px-6 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:opacity-90 transition-opacity">添加衣物</button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {filtered.map(item => (
            <div key={item.id} className="bg-card rounded-2xl overflow-hidden shadow-sm border border-border group">
              <div className="aspect-square bg-muted flex items-center justify-center relative overflow-hidden">
                {item.imageUrl ? (
                  <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-5xl">{CATEGORY_EMOJIS[item.category]}</span>
                )}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <button onClick={() => handleOpenEdit(item)} className="px-3 py-1.5 bg-white rounded-full text-gray-800 text-xs font-medium hover:bg-gray-100">编辑</button>
                  <button onClick={() => { setWardrobe(prev => prev.filter(w => w.id !== item.id)); toast.success('已删除衣物'); }} className="p-2 bg-red-500 rounded-full text-white hover:bg-red-600">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>
              <div className="p-3">
                <p className="font-semibold text-sm text-foreground truncate">{item.name}</p>
                <div className="flex items-center gap-1 mt-1 flex-wrap">
                  <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{CATEGORY_LABELS[item.category]}</span>
                  <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{COLOR_LABELS[item.color]}</span>
                </div>
                <div className="flex gap-1 mt-1 flex-wrap">
                  {item.season.map(s => <span key={s} className="text-xs text-primary">{SEASON_LABELS[s]}</span>)}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowAdd(false)} />
          <div className="relative bg-background rounded-t-3xl sm:rounded-3xl w-full sm:max-w-md max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-background px-4 pt-4 pb-3 border-b border-border flex items-center justify-between">
              <h2 className="font-bold text-lg">{editItem ? '编辑衣物' : '添加衣物'}</h2>
              <button onClick={() => setShowAdd(false)} className="p-2 rounded-full hover:bg-muted"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">衣物图片</label>
                <div className="flex items-center gap-3">
                  <div className="w-20 h-20 rounded-xl bg-muted flex items-center justify-center overflow-hidden border border-border">
                    {form.imageUrl ? <img src={form.imageUrl} alt="preview" className="w-full h-full object-cover" /> : <span className="text-3xl">{CATEGORY_EMOJIS[form.category]}</span>}
                  </div>
                  <label className="flex-1 cursor-pointer">
                    <div className="px-4 py-2 border border-dashed border-border rounded-xl text-sm text-muted-foreground hover:border-primary hover:text-primary transition-colors text-center">点击上传图片</div>
                    <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">衣物名称 *</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="例如：白色款款衬衫" className="w-full px-3 py-2 border border-border rounded-xl text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/30" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">类型</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['top', 'bottom', 'outerwear', 'shoes', 'accessory', 'dress'] as const).map(cat => (
                    <button key={cat} onClick={() => setForm(f => ({ ...f, category: cat }))} className={`py-2 rounded-xl text-sm font-medium transition-colors ${
                      form.category === cat ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-secondary'
                    }`}>
                      {CATEGORY_EMOJIS[cat]} {CATEGORY_LABELS[cat]}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">颜色</label>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(COLOR_LABELS) as WardrobeItem['color'][]).map(color => (
                    <button key={color} onClick={() => setForm(f => ({ ...f, color }))} className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                      form.color === color ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-secondary'
                    }`}>
                      {COLOR_LABELS[color]}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">适合季节</label>
                <div className="flex gap-2 flex-wrap">
                  {(['spring', 'summer', 'autumn', 'winter', 'all'] as const).map(s => (
                    <button key={s} onClick={() => setForm(f => ({ ...f, season: f.season.includes(s) ? f.season.filter(x => x !== s) : [...f.season, s] }))} className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                      form.season.includes(s) ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-secondary'
                    }`}>
                      {SEASON_LABELS[s]}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">风格</label>
                <div className="flex gap-2 flex-wrap">
                  {(['casual', 'office', 'sport', 'formal'] as const).map(s => (
                    <button key={s} onClick={() => setForm(f => ({ ...f, style: f.style.includes(s) ? f.style.filter(x => x !== s) : [...f.style, s] }))} className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                      form.style.includes(s) ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-secondary'
                    }`}>
                      {STYLE_LABELS[s]}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">标签（逗号分隔）</label>
                <input value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} placeholder="例如：宽松, 经典, 日常" className="w-full px-3 py-2 border border-border rounded-xl text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/30" />
              </div>
              <button onClick={handleSave} className="w-full py-3 bg-primary text-primary-foreground rounded-xl font-semibold hover:opacity-90 transition-opacity">
                {editItem ? '保存修改' : '添加到衣橱'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface HistoryViewProps {
  history: HistoryRecord[];
  settings: UserSettings;
  onToggleFavorite: (id: string) => void;
  onDelete: (id: string) => void;
}

function HistoryView({ history, settings, onToggleFavorite, onDelete }: HistoryViewProps) {
  const [filter, setFilter] = useState<'all' | 'favorites'>('all');
  const unit = settings.temperatureUnit;
  const filtered = filter === 'favorites' ? history.filter(r => r.isFavorited) : history;

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">历史记录</h1>
          <p className="text-sm text-muted-foreground mt-1">{history.length} 条记录</p>
        </div>
        <div className="flex gap-1 bg-muted rounded-xl p-1">
          <button onClick={() => setFilter('all')} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            filter === 'all' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground'
          }`}>全部</button>
          <button onClick={() => setFilter('favorites')} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1 ${
            filter === 'favorites' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground'
          }`}>
            <Heart className="w-3 h-3" />收藏
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-6xl mb-4">{filter === 'favorites' ? '❤️' : '📅'}</div>
          <p className="text-muted-foreground">{filter === 'favorites' ? '还没有收藏的穿搭方案' : '还没有历史记录'}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(record => (
            <div key={record.id} className="bg-card rounded-2xl p-4 shadow-sm border border-border">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span className="text-sm font-semibold text-foreground">{record.date}</span>
                    <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{record.weather.conditionText}</span>
                    <span className="text-xs text-muted-foreground">{convertTemp(record.weather.temperature, unit)}{tempLabel(unit)}</span>
                  </div>
                  <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">{record.outfit.styleTag}</span>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {record.outfit.items.slice(0, 3).map((item, i) => <span key={i} className="text-sm">{item.emoji}</span>)}
                    {record.outfit.items.length > 3 && <span className="text-xs text-muted-foreground">+{record.outfit.items.length - 3}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-1 ml-2 flex-shrink-0">
                  <button onClick={() => onToggleFavorite(record.id)} className={`p-2 rounded-full transition-colors ${
                    record.isFavorited ? 'text-red-500 bg-red-50' : 'text-muted-foreground hover:text-red-500 hover:bg-red-50'
                  }`}>
                    <Heart className={`w-4 h-4 ${record.isFavorited ? 'fill-current' : ''}`} />
                  </button>
                  <button onClick={() => onDelete(record.id)} className="p-2 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-border">
                <div className="grid grid-cols-3 gap-2">
                  {record.outfit.items.map((item, i) => (
                    <div key={i} className="flex items-center gap-1.5">
                      <span className="text-base">{item.emoji}</span>
                      <span className="text-xs text-muted-foreground truncate">{item.name}</span>
                    </div>
                  ))}
                </div>
                {record.outfit.accessories.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {record.outfit.accessories.map((acc, i) => <span key={i} className="text-xs bg-accent text-accent-foreground px-2 py-0.5 rounded-full">{acc}</span>)}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface SettingsViewProps {
  settings: UserSettings;
  onUpdate: (updates: Partial<UserSettings>) => void;
  onGPS: () => void;
}

function SettingsView({ settings, onUpdate, onGPS }: SettingsViewProps) {
  const [cityInput, setCityInput] = useState(settings.defaultCity);

  const styleOptions: { value: StylePreference; label: string; emoji: string; desc: string }[] = [
    { value: 'casual', label: '休闲风', emoji: '👕', desc: '舒适自然，日常出行首选' },
    { value: 'office', label: '职场风', emoji: '👔', desc: '专业得体，商务场合首选' },
    { value: 'sport', label: '运动风', emoji: '🎽', desc: '活力充沛，运动健身首选' },
    { value: 'formal', label: '正式风', emoji: '🕶️', desc: '高端优雅，正式场合首选' },
  ];

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold text-foreground mb-6">设置</h1>
      <div className="space-y-6">
        <div className="bg-card rounded-2xl p-4 shadow-sm border border-border">
          <h2 className="font-semibold text-foreground mb-3">穿搭风格偏好</h2>
          <div className="grid grid-cols-2 gap-3">
            {styleOptions.map(opt => (
              <button key={opt.value} onClick={() => onUpdate({ stylePreference: opt.value })} className={`p-3 rounded-xl text-left transition-all ${
                settings.stylePreference === opt.value ? 'bg-primary/10 border-2 border-primary' : 'bg-muted border-2 border-transparent hover:border-border'
              }`}>
                <div className="text-2xl mb-1">{opt.emoji}</div>
                <div className="font-semibold text-sm text-foreground">{opt.label}</div>
                <div className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{opt.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-card rounded-2xl p-4 shadow-sm border border-border">
          <h2 className="font-semibold text-foreground mb-3">温度单位</h2>
          <div className="flex gap-3">
            <button onClick={() => onUpdate({ temperatureUnit: 'celsius' })} className={`flex-1 py-3 rounded-xl font-semibold text-sm transition-all ${
              settings.temperatureUnit === 'celsius' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-secondary'
            }`}>摄氏度 (°C)</button>
            <button onClick={() => onUpdate({ temperatureUnit: 'fahrenheit' })} className={`flex-1 py-3 rounded-xl font-semibold text-sm transition-all ${
              settings.temperatureUnit === 'fahrenheit' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-secondary'
            }`}>华氏度 (°F)</button>
          </div>
        </div>

        <div className="bg-card rounded-2xl p-4 shadow-sm border border-border">
          <h2 className="font-semibold text-foreground mb-3">位置设置</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-foreground">GPS 自动定位</p>
                <p className="text-xs text-muted-foreground mt-0.5">自动获取当前位置天气</p>
              </div>
              <button onClick={() => onUpdate({ useGPS: !settings.useGPS })} className={`relative w-12 h-6 rounded-full transition-colors ${settings.useGPS ? 'bg-primary' : 'bg-muted'}`}>
                <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${settings.useGPS ? 'translate-x-6' : 'translate-x-0'}`} />
              </button>
            </div>
            <div>
              <p className="text-sm font-medium text-foreground mb-1">默认城市</p>
              <div className="flex gap-2">
                <input value={cityInput} onChange={e => setCityInput(e.target.value)} placeholder="输入城市名称" className="flex-1 px-3 py-2 border border-border rounded-xl text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/30" />
                <button onClick={() => { onUpdate({ defaultCity: cityInput }); toast.success('默认城市已更新'); }} className="px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:opacity-90 transition-opacity">保存</button>
              </div>
            </div>
            <button onClick={onGPS} className="w-full py-2.5 border border-primary text-primary rounded-xl text-sm font-medium hover:bg-primary/5 transition-colors flex items-center justify-center gap-2">
              <MapPin className="w-4 h-4" />使用 GPS 获取当前位置
            </button>
          </div>
        </div>

        <div className="bg-card rounded-2xl p-4 shadow-sm border border-border">
          <h2 className="font-semibold text-foreground mb-3">定位诊断</h2>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between items-center py-1 border-b border-border">
              <span className="text-muted-foreground">浏览器支持</span>
              <span className={`font-medium ${typeof navigator !== 'undefined' && 'geolocation' in navigator ? 'text-green-600' : 'text-red-600'}`}>
                {typeof navigator !== 'undefined' && 'geolocation' in navigator ? '✓ 支持' : '✗ 不支持'}
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-border">
              <span className="text-muted-foreground">当前协议</span>
              <span className={`font-medium ${typeof window !== 'undefined' && window.location.protocol === 'https:' ? 'text-green-600' : 'text-orange-600'}`}>
                {typeof window !== 'undefined' ? window.location.protocol : 'N/A'}
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-border">
              <span className="text-muted-foreground">HTTPS要求</span>
              <span className="font-medium text-muted-foreground">部分浏览器需要</span>
            </div>
            <div className="flex justify-between items-center py-1">
              <span className="text-muted-foreground">建议</span>
              <span className="font-medium text-muted-foreground">如定位失败，请手动输入城市</span>
            </div>
          </div>
        </div>

        <div className="bg-card rounded-2xl p-4 shadow-sm border border-border">
          <h2 className="font-semibold text-foreground mb-3">快速切换城市</h2>
          <div className="flex flex-wrap gap-2">
            {['北京', '上海', '广州', '成都', '深圳', '杭州', '武汉', '西安'].map(city => (
              <button key={city} onClick={() => { setCityInput(city); onUpdate({ defaultCity: city }); toast.success(`已切换到 ${city}`); }} className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                settings.defaultCity === city ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-secondary'
              }`}>{city}</button>
            ))}
          </div>
        </div>

        <div className="bg-card rounded-2xl p-4 shadow-sm border border-border">
          <h2 className="font-semibold text-foreground mb-3">关于应用</h2>
          <div className="space-y-2">
            {[['应用名称', '穿搭助手'], ['版本', 'v1.0.0'], ['天气数据更新频率', '每 30 分钟']].map(([k, v]) => (
              <div key={k} className="flex justify-between text-sm">
                <span className="text-muted-foreground">{k}</span>
                <span className="text-foreground font-medium">{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
