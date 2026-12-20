import type { FieldSource, GoogleMapsImportResult, StoreProfile } from '../src/types.ts';
import { createEmptyStoreDraft } from '../src/types.ts';

const ALLOWED_GMAPS_HOSTS = new Set([
  'maps.app.goo.gl',
  'goo.gl',
  'maps.google.com',
  'maps.google.com.tw',
  'www.google.com',
  'www.google.com.tw',
  'google.com',
  'google.com.tw',
]);

const SHORT_LINK_HOSTS = new Set(['maps.app.goo.gl', 'goo.gl']);

const PLACE_ID_REGEX = /^ChIJ[A-Za-z0-9_-]{10,120}$/;

function isPrivateOrDisallowedHost(hostname: string): boolean {
  const lower = hostname.toLowerCase().trim();
  if (!lower) return true;
  if (lower === 'localhost' || lower.endsWith('.local')) return true;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(lower)) return true; // block raw IPv4
  if (lower.includes(':')) return true; // block raw IPv6
  return !ALLOWED_GMAPS_HOSTS.has(lower);
}

function validateGoogleMapsUrl(raw: string): URL | null {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }
  if (isPrivateOrDisallowedHost(parsed.hostname)) {
    return null;
  }
  if (parsed.hostname === 'goo.gl' && !parsed.pathname.startsWith('/maps')) {
    return null;
  }
  return parsed;
}

/**
 * Safely follows Google Maps short-link HTTP redirects by inspecting ONLY the Location header.
 * Never downloads, parses, or scrapes HTML page bodies.
 */
async function expandGoogleMapsShortUrl(initialUrl: URL): Promise<{
  finalUrl: URL;
  expanded: boolean;
  note: string;
}> {
  let current = initialUrl;
  let hops = 0;

  while (SHORT_LINK_HOSTS.has(current.hostname.toLowerCase()) && hops < 5) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    let locationHeader: string | null = null;

    try {
      const headRes = await fetch(current.toString(), {
        method: 'HEAD',
        redirect: 'manual',
        signal: controller.signal,
        headers: { 'User-Agent': 'HotPotAI-LinkResolver/1.0' },
      });
      locationHeader = headRes.headers.get('location');

      if (!locationHeader && (headRes.status === 405 || headRes.status === 403 || headRes.status === 400)) {
        const getRes = await fetch(current.toString(), {
          method: 'GET',
          redirect: 'manual',
          signal: controller.signal,
          headers: { 'User-Agent': 'HotPotAI-LinkResolver/1.0' },
        });
        locationHeader = getRes.headers.get('location');
        controller.abort(); // discard body immediately; never parse HTML
      }
    } catch (err) {
      if (hops === 0) {
        return {
          finalUrl: current,
          expanded: false,
          note:
            err instanceof Error && err.name === 'AbortError'
              ? '短網址解析逾時，已保留原始分享連結供手動補充資料。'
              : '目前網路無法自動展開此短網址，建議在瀏覽器開啟後複製完整 Google Maps 網址，或直接手動補充資料。',
        };
      }
      break;
    } finally {
      clearTimeout(timeout);
    }

    if (!locationHeader) break;

    let nextUrl: URL;
    try {
      nextUrl = new URL(locationHeader, current.toString());
    } catch {
      break;
    }

    if (isPrivateOrDisallowedHost(nextUrl.hostname)) {
      return {
        finalUrl: current,
        expanded: false,
        note: '短網址重新導向至非預期的網域，已基於安全考量停止展開。',
      };
    }

    current = nextUrl;
    hops++;
  }

  return {
    finalUrl: current,
    expanded: hops > 0,
    note: hops > 0 ? '已成功展開 Google Maps 分享短網址。' : '已直接使用完整 Google Maps 網址。',
  };
}

function safeDecode(segment: string): string {
  try {
    return decodeURIComponent(segment.replace(/\+/g, ' ')).trim();
  } catch {
    return segment.replace(/\+/g, ' ').trim();
  }
}

function looksLikeCoordinates(text: string): boolean {
  return /^-?\d{1,3}\.\d+\s*,\s*-?\d{1,3}\.\d+$/.test(text.trim());
}

function extractFieldsFromMapsUrl(urlObj: URL): {
  name: string;
  placeId: string;
  latitude: number | null;
  longitude: number | null;
} {
  const full = urlObj.toString();
  let name = '';
  let placeId = '';
  let latitude: number | null = null;
  let longitude: number | null = null;

  // 1. Place ID from query params
  const qPlaceId =
    urlObj.searchParams.get('query_place_id') ||
    urlObj.searchParams.get('place_id') ||
    urlObj.searchParams.get('ftid');
  if (qPlaceId && PLACE_ID_REGEX.test(qPlaceId.trim())) {
    placeId = qPlaceId.trim();
  }

  // Place ID embedded in path/data token
  if (!placeId) {
    const chijMatch = full.match(/ChIJ[A-Za-z0-9_-]{10,120}/);
    if (chijMatch) placeId = chijMatch[0];
  }

  // 2. Name from /maps/place/<Name>/...
  const placePathMatch = urlObj.pathname.match(/\/maps\/place\/([^/]+)/i);
  if (placePathMatch && placePathMatch[1]) {
    const decoded = safeDecode(placePathMatch[1]);
    if (decoded && !looksLikeCoordinates(decoded) && decoded !== 'data') {
      name = decoded.slice(0, 120);
    }
  }

  // Fallback name from ?q= or ?query= parameter
  if (!name) {
    const qParam = urlObj.searchParams.get('query') || urlObj.searchParams.get('q') || '';
    const decodedQ = safeDecode(qParam);
    if (decodedQ.startsWith('place_id:')) {
      const candidate = decodedQ.slice('place_id:'.length).trim();
      if (PLACE_ID_REGEX.test(candidate) && !placeId) placeId = candidate;
    } else if (decodedQ && !looksLikeCoordinates(decodedQ)) {
      name = decodedQ.slice(0, 120);
    }
  }

  // 3. Coordinates from !3d<lat>!4d<lng> (preferred exact place pin) or @<lat>,<lng>
  const pinMatch = full.match(/!3d(-?\d{1,3}\.\d+)!4d(-?\d{1,3}\.\d+)/);
  if (pinMatch) {
    const lat = Number(pinMatch[1]);
    const lng = Number(pinMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      latitude = Number(lat.toFixed(6));
      longitude = Number(lng.toFixed(6));
    }
  } else {
    const atMatch = urlObj.pathname.match(/@(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/);
    if (atMatch) {
      const lat = Number(atMatch[1]);
      const lng = Number(atMatch[2]);
      if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
        latitude = Number(lat.toFixed(6));
        longitude = Number(lng.toFixed(6));
      }
    } else {
      const qCoord = urlObj.searchParams.get('q') || urlObj.searchParams.get('ll') || '';
      const coordMatch = qCoord.match(/^(-?\d{1,3}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)$/);
      if (coordMatch) {
        const lat = Number(coordMatch[1]);
        const lng = Number(coordMatch[2]);
        if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
          latitude = Number(lat.toFixed(6));
          longitude = Number(lng.toFixed(6));
        }
      }
    }
  }

  return { name, placeId, latitude, longitude };
}

function getExistingPlacesApiKey(): string | null {
  const candidate =
    process.env.GOOGLE_PLACES_API_KEY?.trim() ||
    process.env.GOOGLE_MAPS_API_KEY?.trim() ||
    '';
  return candidate.length > 0 ? candidate : null;
}

export function isPlacesApiConfigured(): boolean {
  return Boolean(getExistingPlacesApiKey());
}

/**
 * Only called when an existing Places API key is ALREADY present in server environment variables.
 * Uses the official Places API (New) REST endpoint — never scrapes HTML.
 */
async function tryFetchPlacesApiDetails(placeId: string, apiKey: string): Promise<{
  name?: string;
  address?: string;
  phone?: string;
  website?: string;
  googleMapsUrl?: string;
  latitude?: number;
  longitude?: number;
  businessHours?: string;
  openingDays?: string[];
  rating?: number;
  userRatingCount?: number;
  priceRange?: string;
} | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const endpoint = `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=zh-TW`;
    const res = await fetch(endpoint, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask':
          'displayName,formattedAddress,nationalPhoneNumber,websiteUri,googleMapsUri,location,regularOpeningHours,rating,userRatingCount,priceLevel',
      },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      displayName?: { text?: string };
      formattedAddress?: string;
      nationalPhoneNumber?: string;
      websiteUri?: string;
      googleMapsUri?: string;
      location?: { latitude?: number; longitude?: number };
      regularOpeningHours?: { weekdayDescriptions?: string[] };
      rating?: number;
      userRatingCount?: number;
      priceLevel?: string;
    };

    const priceMap: Record<string, string> = {
      PRICE_LEVEL_INEXPENSIVE: '平價',
      PRICE_LEVEL_MODERATE: '中等價位',
      PRICE_LEVEL_EXPENSIVE: '中高價位',
      PRICE_LEVEL_VERY_EXPENSIVE: '高價位',
    };

    const weekdayDescriptions = Array.isArray(data.regularOpeningHours?.weekdayDescriptions)
      ? data.regularOpeningHours.weekdayDescriptions
      : [];

    const openingDays: string[] = [];
    const dayLabels = ['週一', '週二', '週三', '週四', '週五', '週六', '週日'];
    weekdayDescriptions.forEach((line, idx) => {
      if (idx < 7 && !line.includes('休息') && !line.toLowerCase().includes('closed')) {
        openingDays.push(dayLabels[idx]);
      }
    });

    return {
      name: data.displayName?.text,
      address: data.formattedAddress,
      phone: data.nationalPhoneNumber,
      website: data.websiteUri,
      googleMapsUrl: data.googleMapsUri,
      latitude: data.location?.latitude,
      longitude: data.location?.longitude,
      businessHours: weekdayDescriptions.join('；'),
      openingDays,
      rating: data.rating,
      userRatingCount: data.userRatingCount,
      priceRange: data.priceLevel ? priceMap[data.priceLevel] : undefined,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function resolveGoogleMapsInput(rawInput: string): Promise<GoogleMapsImportResult> {
  const input = rawInput.trim();
  if (!input) {
    throw new Error('請輸入 Google Maps 店家網址、分享連結或 Place ID。');
  }

  const steps: GoogleMapsImportResult['steps'] = [];
  const draft = createEmptyStoreDraft();
  const sources: Record<string, FieldSource> = { ...draft.fieldSources };

  // Case 1: Direct Place ID
  if (PLACE_ID_REGEX.test(input)) {
    steps.push({ label: '驗證輸入格式', status: 'done', detail: '已辨識為 Google Place ID。' });
    steps.push({ label: '解析分享短網址', status: 'skipped', detail: 'Place ID 無需展開短網址。' });

    draft.googlePlaceId = input;
    sources.googlePlaceId = 'google_maps';
    draft.googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=Google&query_place_id=${encodeURIComponent(input)}`;
    sources.googleMapsUrl = 'google_maps';

    const apiKey = getExistingPlacesApiKey();
    let apiUsed = false;
    let apiNote =
      '目前未設定 Google Places API 金鑰，因此採用免費的連結與 Place ID 解析流程；其餘欄位已標記為「尚未提供」，請於下方確認頁面手動補充。';

    if (apiKey) {
      const apiData = await tryFetchPlacesApiDetails(input, apiKey);
      if (apiData) {
        apiUsed = true;
        apiNote = '已透過現有 Google Places API 取得公開店家資訊，請逐項確認並補充品牌資訊。';
        if (apiData.name) {
          draft.name = apiData.name;
          sources.name = 'google_maps';
        }
        if (apiData.address) {
          draft.address = apiData.address;
          sources.address = 'google_maps';
        }
        if (apiData.phone) {
          draft.phone = apiData.phone;
          sources.phone = 'google_maps';
        }
        if (apiData.website) {
          draft.website = apiData.website;
          sources.website = 'google_maps';
        }
        if (apiData.googleMapsUrl) {
          draft.googleMapsUrl = apiData.googleMapsUrl;
        }
        if (typeof apiData.latitude === 'number' && typeof apiData.longitude === 'number') {
          draft.latitude = apiData.latitude;
          draft.longitude = apiData.longitude;
          sources.coordinates = 'google_maps';
        }
        if (apiData.businessHours) {
          draft.businessHours = apiData.businessHours;
          sources.businessHours = 'google_maps';
        }
        if (apiData.openingDays && apiData.openingDays.length > 0) {
          draft.openingDays = apiData.openingDays;
          sources.openingDays = 'google_maps';
        }
        if (typeof apiData.rating === 'number') {
          draft.googleRating = apiData.rating;
          sources.googleRating = 'google_maps';
        }
        if (typeof apiData.userRatingCount === 'number') {
          draft.googleReviewCount = apiData.userRatingCount;
          sources.googleReviewCount = 'google_maps';
        }
        if (apiData.priceRange) {
          draft.priceRange = apiData.priceRange;
          sources.priceRange = 'google_maps';
        }
        steps.push({ label: '取得 Google 地點資料', status: 'done', detail: '已從現有 Places API 讀取公開欄位。' });
      } else {
        steps.push({ label: '取得 Google 地點資料', status: 'warning', detail: '現有 Places API 未回傳資料，已改用免費手動補充流程。' });
      }
    } else {
      steps.push({ label: '檢查 API 設定', status: 'skipped', detail: '未偵測到可用 Places API，切換為免費補充流程（不會啟用任何付費服務）。' });
    }

    steps.push({ label: '轉換標準店家格式', status: 'done', detail: '已完成資料欄位整理，等待您確認。' });
    draft.fieldSources = sources;

    const missingFields = Object.entries(sources)
      .filter(([, src]) => src === 'missing')
      .map(([k]) => k);

    return {
      inputRaw: input,
      resolvedUrl: draft.googleMapsUrl,
      inputType: 'place_id',
      apiUsed,
      apiNote,
      steps,
      draft,
      missingFields,
    };
  }

  // Case 2: Google Maps URL / Share Link
  const validatedUrl = validateGoogleMapsUrl(input);
  if (!validatedUrl) {
    throw new Error(
      '網址格式不正確。請貼上有效的 Google Maps 店家連結（例如 https://maps.app.goo.gl/... 或 https://www.google.com/maps/place/...）或 Google Place ID（ChIJ...）。',
    );
  }

  const isShort = SHORT_LINK_HOSTS.has(validatedUrl.hostname.toLowerCase());
  steps.push({
    label: '驗證網址格式',
    status: 'done',
    detail: isShort ? '已辨識為 Google Maps 分享短網址。' : '已辨識為 Google Maps 店家網址。',
  });

  const expanded = await expandGoogleMapsShortUrl(validatedUrl);
  steps.push({
    label: '解析分享網址',
    status: isShort ? (expanded.expanded ? 'done' : 'warning') : 'skipped',
    detail: expanded.note,
  });

  const extracted = extractFieldsFromMapsUrl(expanded.finalUrl);
  draft.googleMapsUrl = expanded.finalUrl.toString();
  sources.googleMapsUrl = 'google_maps';

  if (extracted.name) {
    draft.name = extracted.name;
    sources.name = 'google_maps';
  }
  if (extracted.placeId) {
    draft.googlePlaceId = extracted.placeId;
    sources.googlePlaceId = 'google_maps';
  }
  if (extracted.latitude !== null && extracted.longitude !== null) {
    draft.latitude = extracted.latitude;
    draft.longitude = extracted.longitude;
    sources.coordinates = 'google_maps';
  }

  const apiKey = getExistingPlacesApiKey();
  let apiUsed = false;
  let apiNote =
    '目前專案採用免費且符合規範的網址解析模式，未啟用額外付費的 Google Places API；因此僅能讀取網址內已包含的公開識別資訊，其他如電話、地址、營業時間與評分皆標記為「尚未提供」，請於下方確認頁面補充。';

  if (apiKey && draft.googlePlaceId) {
    const apiData = await tryFetchPlacesApiDetails(draft.googlePlaceId, apiKey);
    if (apiData) {
      apiUsed = true;
      apiNote = '已透過現有 Google Places API 補齊公開店家資訊，請逐項核對並補充您的品牌故事與招牌菜。';
      if (apiData.name) {
        draft.name = apiData.name;
        sources.name = 'google_maps';
      }
      if (apiData.address) {
        draft.address = apiData.address;
        sources.address = 'google_maps';
      }
      if (apiData.phone) {
        draft.phone = apiData.phone;
        sources.phone = 'google_maps';
      }
      if (apiData.website) {
        draft.website = apiData.website;
        sources.website = 'google_maps';
      }
      if (typeof apiData.latitude === 'number' && typeof apiData.longitude === 'number') {
        draft.latitude = apiData.latitude;
        draft.longitude = apiData.longitude;
        sources.coordinates = 'google_maps';
      }
      if (apiData.businessHours) {
        draft.businessHours = apiData.businessHours;
        sources.businessHours = 'google_maps';
      }
      if (apiData.openingDays && apiData.openingDays.length > 0) {
        draft.openingDays = apiData.openingDays;
        sources.openingDays = 'google_maps';
      }
      if (typeof apiData.rating === 'number') {
        draft.googleRating = apiData.rating;
        sources.googleRating = 'google_maps';
      }
      if (typeof apiData.userRatingCount === 'number') {
        draft.googleReviewCount = apiData.userRatingCount;
        sources.googleReviewCount = 'google_maps';
      }
      if (apiData.priceRange) {
        draft.priceRange = apiData.priceRange;
        sources.priceRange = 'google_maps';
      }
      steps.push({ label: '取得 Google 地點資料', status: 'done', detail: '已從現有 Places API 讀取公開欄位。' });
    } else {
      steps.push({ label: '取得 Google 地點資料', status: 'warning', detail: '現有 Places API 未回傳資料，已保留網址解析欄位供手動補充。' });
    }
  } else {
    steps.push({
      label: '檢查 Places API 設定',
      status: 'skipped',
      detail: '未偵測到可用 Google Places API（不啟用付費服務），已改用免費網址解析與補充欄位流程。',
    });
  }

  steps.push({
    label: '轉換標準店家格式',
    status: 'done',
    detail: `已取得 ${Object.values(sources).filter((s) => s === 'google_maps').length} 個欄位資訊，其餘標記為「尚未提供」。`,
  });

  draft.fieldSources = sources;
  const missingFields = Object.entries(sources)
    .filter(([, src]) => src === 'missing')
    .map(([k]) => k);

  return {
    inputRaw: input,
    resolvedUrl: expanded.finalUrl.toString(),
    inputType: isShort ? 'share_url' : 'maps_url',
    apiUsed,
    apiNote,
    steps,
    draft,
    missingFields,
  };
}

export function buildMissingStoreInfoList(store: StoreProfile): string[] {
  const missing: string[] = [];
  if (!store.address) missing.push('店家地址');
  if (!store.phone) missing.push('店家電話');
  if (!store.businessHours) missing.push('營業時間');
  if (!store.priceRange && store.averageSpend <= 0) missing.push('價格區間／均消');
  if (store.broths.length === 0) missing.push('招牌湯底');
  if (store.features.length === 0) missing.push('店家特色');
  if (store.mainProducts.length === 0 && store.menuItems.length === 0) missing.push('主打商品／菜單');
  if (!store.targetAudience) missing.push('目標客群');
  if (!store.brandPositioning) missing.push('品牌定位');
  return missing;
}
