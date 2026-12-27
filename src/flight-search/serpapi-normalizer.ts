import { createHash } from 'crypto';

export interface FareSegment {
  flightNumber: string;
  departureTime: string;
  airline: string | null;
}

export interface NormalizedFlightOption {
  price: number;
  airlines: string[];
  stops: number;
  outboundDurationMinutes: number | null;
  bookingUrl: string | null;
  fareFingerprint: string;
  isCheapest: boolean;
  providerAttributes: Record<string, unknown>;
}

export type NormalizedSearch =
  | {
      status: 'success';
      providerSearchId: string | null;
      options: NormalizedFlightOption[];
      raw: unknown;
    }
  | {
      status: 'empty';
      providerSearchId: string | null;
      raw: unknown;
    }
  | {
      status: 'failed';
      message: string;
      providerSearchId: string | null;
      raw: unknown;
    };

export function fareFingerprint(segments: FareSegment[]): string {
  const material =
    segments.length > 0
      ? segments
          .map((segment) => `${segment.flightNumber}@${segment.departureTime}`)
          .join('|')
      : 'no-segments';
  return createHash('sha256').update(material).digest('hex');
}

export function normalizeSerpApiResponse(payload: unknown): NormalizedSearch {
  if (!isRecord(payload)) {
    return {
      status: 'failed',
      message: 'SerpApi returned an unreadable payload',
      providerSearchId: null,
      raw: payload ?? null,
    };
  }

  const providerSearchId = readProviderSearchId(payload);
  if (typeof payload.error === 'string' && payload.error.length > 0) {
    return {
      status: 'failed',
      message: payload.error,
      providerSearchId,
      raw: payload,
    };
  }

  const metadataStatus = isRecord(payload.search_metadata)
    ? payload.search_metadata.status
    : undefined;
  if (metadataStatus === 'Error') {
    return {
      status: 'failed',
      message: 'SerpApi reported an error status',
      providerSearchId,
      raw: payload,
    };
  }

  const parsed = [
    ...readList(payload.best_flights),
    ...readList(payload.other_flights),
  ]
    .map(parseOption)
    .filter((option): option is NormalizedFlightOption => option !== null);

  if (parsed.length === 0) {
    return { status: 'empty', providerSearchId, raw: payload };
  }

  let cheapestIndex = 0;
  parsed.forEach((option, index) => {
    if (option.price < parsed[cheapestIndex].price) {
      cheapestIndex = index;
    }
  });

  return {
    status: 'success',
    providerSearchId,
    raw: payload,
    options: parsed.map((option, index) => ({
      ...option,
      isCheapest: index === cheapestIndex,
    })),
  };
}

export function redactProviderPayload(payload: unknown): unknown {
  if (!isRecord(payload)) {
    return payload;
  }
  const clone = structuredClone(payload);
  if (
    isRecord(clone.search_parameters) &&
    'api_key' in clone.search_parameters
  ) {
    delete clone.search_parameters.api_key;
  }
  return clone;
}

function parseOption(value: unknown): NormalizedFlightOption | null {
  if (!isRecord(value)) {
    return null;
  }
  const price = readPrice(value.price);
  if (price === null) {
    return null;
  }

  const segments = readList(value.flights).flatMap(parseSegment);
  const layovers = readList(value.layovers);
  const stops =
    layovers.length > 0 ? layovers.length : Math.max(0, segments.length - 1);
  const airlines: string[] = [];
  for (const segment of segments) {
    if (segment.airline && !airlines.includes(segment.airline)) {
      airlines.push(segment.airline);
    }
  }

  return {
    price,
    airlines,
    stops,
    outboundDurationMinutes:
      typeof value.total_duration === 'number' ? value.total_duration : null,
    bookingUrl: readBookingUrl(value),
    fareFingerprint: fareFingerprint(segments),
    isCheapest: false,
    providerAttributes: {
      departureToken:
        typeof value.departure_token === 'string'
          ? value.departure_token
          : null,
      layovers,
      carbonEmissions: value.carbon_emissions ?? null,
      flightType: typeof value.type === 'string' ? value.type : null,
    },
  };
}

function parseSegment(value: unknown): FareSegment[] {
  if (!isRecord(value)) {
    return [];
  }
  const departure = isRecord(value.departure_airport)
    ? value.departure_airport.time
    : undefined;
  return [
    {
      flightNumber:
        typeof value.flight_number === 'string'
          ? value.flight_number
          : 'unknown',
      departureTime: typeof departure === 'string' ? departure : 'unknown',
      airline: typeof value.airline === 'string' ? value.airline : null,
    },
  ];
}

function readBookingUrl(option: Record<string, unknown>): string | null {
  for (const key of ['booking_url', 'booking_link', 'link'] as const) {
    const candidate = option[key];
    if (typeof candidate === 'string' && /^https?:\/\//.test(candidate)) {
      return candidate;
    }
  }
  return null;
}

function readPrice(value: unknown): number | null {
  const parsed = typeof value === 'number' ? value : Number(value);
  if (typeof value === 'string' && value.trim() === '') {
    return null;
  }
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
}

function readProviderSearchId(payload: Record<string, unknown>): string | null {
  if (!isRecord(payload.search_metadata)) {
    return null;
  }
  return typeof payload.search_metadata.id === 'string'
    ? payload.search_metadata.id
    : null;
}

function readList(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
