import {
  fareFingerprint,
  normalizeSerpApiResponse,
  redactProviderPayload,
} from './serpapi-normalizer';

const outbound = (flightNumber: string, time: string, airline: string) => ({
  flight_number: flightNumber,
  airline,
  departure_airport: { id: 'KUL', time },
  arrival_airport: { id: 'CMB', time },
});

describe('SerpApi normalizer', () => {
  const payload = {
    search_metadata: { id: 'search-1', status: 'Success' },
    search_parameters: { api_key: 'secret', currency: 'MYR' },
    best_flights: [
      {
        price: 900,
        total_duration: 400,
        type: 'Round trip',
        departure_token: 'token-a',
        flights: [outbound('MH 180', '2027-09-20 09:00', 'Malaysia Airlines')],
        layovers: [],
      },
      {
        price: 700,
        total_duration: 520,
        flights: [outbound('AK 123', '2027-09-20 10:00', 'AirAsia')],
        layovers: [{ id: 'SIN', duration: 90 }],
        booking_url: 'https://example.com/book',
      },
    ],
    other_flights: [
      {
        price: 1200,
        flights: [outbound('SQ 118', '2027-09-20 11:00', 'Singapore Airlines')],
      },
    ],
  };

  it('keeps every priced option and marks the lowest price', () => {
    const first = normalizeSerpApiResponse(payload);
    const second = normalizeSerpApiResponse(payload);
    expect(first.status).toBe('success');
    expect(second.status).toBe('success');
    if (first.status !== 'success' || second.status !== 'success') {
      return;
    }

    expect(first.providerSearchId).toBe('search-1');
    expect(first.options.map((option) => option.price)).toEqual([
      900, 700, 1200,
    ]);
    expect(first.options.map((option) => option.isCheapest)).toEqual([
      false,
      true,
      false,
    ]);
    expect(first.options[1].bookingUrl).toBe('https://example.com/book');
    expect(first.options[1].stops).toBe(1);
    expect(first.options[0].stops).toBe(0);
    expect(first.options[0].airlines).toEqual(['Malaysia Airlines']);
    expect(first.options[0].providerAttributes.departureToken).toBe('token-a');
    expect(first.options[0].fareFingerprint).toBe(
      second.options[0].fareFingerprint,
    );
    expect(first.options[0].fareFingerprint).not.toBe(
      first.options[1].fareFingerprint,
    );
  });

  it('reads other_flights when best_flights is missing', () => {
    const result = normalizeSerpApiResponse({
      other_flights: [
        {
          price: 800,
          flights: [
            outbound('MH 180', '2027-09-20 09:00', 'Malaysia Airlines'),
          ],
        },
      ],
    });
    expect(result.status).toBe('success');
    if (result.status !== 'success') {
      return;
    }
    expect(result.options).toHaveLength(1);
    expect(result.options[0].isCheapest).toBe(true);
  });

  it('skips options without a price and reports empty when none remain', () => {
    const partial = normalizeSerpApiResponse({
      best_flights: [
        {
          flights: [
            outbound('MH 180', '2027-09-20 09:00', 'Malaysia Airlines'),
          ],
        },
        {
          price: 650,
          flights: [outbound('AK 123', '2027-09-20 10:00', 'AirAsia')],
        },
      ],
    });
    expect(partial.status).toBe('success');
    if (partial.status === 'success') {
      expect(partial.options).toHaveLength(1);
      expect(partial.options[0].price).toBe(650);
    }

    const empty = normalizeSerpApiResponse({
      best_flights: [{ flights: [] }],
      other_flights: [],
    });
    expect(empty.status).toBe('empty');
  });

  it('treats an error payload as a failed search', () => {
    const result = normalizeSerpApiResponse({
      error: 'Your account has run out of searches.',
    });
    expect(result).toMatchObject({
      status: 'failed',
      message: 'Your account has run out of searches.',
    });
  });

  it('treats a non-object payload as a failed search', () => {
    expect(normalizeSerpApiResponse(null).status).toBe('failed');
  });

  it('hashes the same segments to a stable fingerprint', () => {
    const segments = [
      {
        flightNumber: 'MH 180',
        departureTime: '2027-09-20 09:00',
        airline: 'Malaysia Airlines',
      },
    ];
    expect(fareFingerprint(segments)).toBe(fareFingerprint(segments));
    expect(fareFingerprint(segments)).not.toBe(
      fareFingerprint([{ ...segments[0], flightNumber: 'MH 181' }]),
    );
  });

  it('removes an echoed API key before the payload is stored', () => {
    const redacted = redactProviderPayload(payload);
    expect(redacted).toMatchObject({
      search_parameters: { currency: 'MYR' },
    });
    expect(JSON.stringify(redacted)).not.toContain('secret');
  });
});
