import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  FlightSearchParams,
  FlightSearchProvider,
} from '../flight-search-provider.interface';
import {
  NormalizedSearch,
  normalizeSerpApiResponse,
  redactProviderPayload,
} from '../../serpapi-normalizer';
import {
  toSerpApiStops,
  toSerpApiTravelClass,
  toSerpApiTripType,
} from './serpapi-params';

@Injectable()
export class SerpApiFlightProvider implements FlightSearchProvider {
  constructor(private readonly config: ConfigService) {}

  async searchFlights(params: FlightSearchParams): Promise<NormalizedSearch> {
    const url = new URL('https://serpapi.com/search.json');
    url.searchParams.set('engine', 'google_flights');
    url.searchParams.set(
      'api_key',
      this.config.getOrThrow<string>('SERPAPI_API_KEY'),
    );
    url.searchParams.set('departure_id', params.origin);
    url.searchParams.set('arrival_id', params.destination);
    url.searchParams.set('outbound_date', params.departureDate);
    url.searchParams.set('currency', params.currency);
    url.searchParams.set('type', String(toSerpApiTripType(params.tripType)));
    url.searchParams.set(
      'travel_class',
      String(toSerpApiTravelClass(params.travelClass)),
    );
    url.searchParams.set('adults', String(params.adults));
    url.searchParams.set('stops', String(toSerpApiStops(params.maxStops)));
    url.searchParams.set('sort_by', '2');
    url.searchParams.set('hl', 'en');
    url.searchParams.set('gl', 'my');
    if (params.tripType === 'round_trip' && params.returnDate) {
      url.searchParams.set('return_date', params.returnDate);
    }

    const timeoutMs = this.config.getOrThrow<number>('SERPAPI_TIMEOUT_MS');
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(timeoutMs),
      });
      const body = await readJson(response);
      const redacted = redactProviderPayload(body);
      if (!response.ok) {
        return {
          status: 'failed',
          message: readErrorMessage(body, response.status),
          providerSearchId: readSearchId(body),
          raw: redacted,
        };
      }
      return normalizeSerpApiResponse(redacted);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'SerpApi request failed';
      return {
        status: 'failed',
        message: message.replace(/api_key=[^&\s]+/gi, 'api_key=redacted'),
        providerSearchId: null,
        raw: null,
      };
    }
  }
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return (await response.json()) as unknown;
  } catch {
    return null;
  }
}

function readErrorMessage(body: unknown, status: number): string {
  if (
    isRecord(body) &&
    typeof body.error === 'string' &&
    body.error.length > 0
  ) {
    return body.error;
  }
  return `SerpApi request failed with status ${status}`;
}

function readSearchId(body: unknown): string | null {
  if (!isRecord(body) || !isRecord(body.search_metadata)) {
    return null;
  }
  return typeof body.search_metadata.id === 'string'
    ? body.search_metadata.id
    : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
