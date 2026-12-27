import { MigrationInterface, QueryRunner } from 'typeorm';

interface SeedDestination {
  id: string;
  name: string;
  countryCode: string;
}

interface SeedAirport {
  id: string;
  iataCode: string;
  name: string;
  city: string;
  countryCode: string;
  destinationId: string | null;
}

const DESTINATIONS: SeedDestination[] = [
  {
    id: '10000000-0000-4000-8000-000000000001',
    name: 'Sri Lanka',
    countryCode: 'LK',
  },
  {
    id: '10000000-0000-4000-8000-000000000002',
    name: 'Kazakhstan',
    countryCode: 'KZ',
  },
  {
    id: '10000000-0000-4000-8000-000000000003',
    name: 'Uzbekistan',
    countryCode: 'UZ',
  },
  {
    id: '10000000-0000-4000-8000-000000000004',
    name: 'Mongolia',
    countryCode: 'MN',
  },
  {
    id: '10000000-0000-4000-8000-000000000005',
    name: 'Montenegro',
    countryCode: 'ME',
  },
];

const AIRPORTS: SeedAirport[] = [
  {
    id: '20000000-0000-4000-8000-000000000001',
    iataCode: 'KUL',
    name: 'Kuala Lumpur International Airport',
    city: 'Kuala Lumpur',
    countryCode: 'MY',
    destinationId: null,
  },
  {
    id: '20000000-0000-4000-8000-000000000002',
    iataCode: 'PEN',
    name: 'Penang International Airport',
    city: 'Penang',
    countryCode: 'MY',
    destinationId: null,
  },
  {
    id: '20000000-0000-4000-8000-000000000003',
    iataCode: 'CMB',
    name: 'Bandaranaike International Airport',
    city: 'Colombo',
    countryCode: 'LK',
    destinationId: '10000000-0000-4000-8000-000000000001',
  },
  {
    id: '20000000-0000-4000-8000-000000000004',
    iataCode: 'ALA',
    name: 'Almaty International Airport',
    city: 'Almaty',
    countryCode: 'KZ',
    destinationId: '10000000-0000-4000-8000-000000000002',
  },
  {
    id: '20000000-0000-4000-8000-000000000005',
    iataCode: 'TAS',
    name: 'Islam Karimov Tashkent International Airport',
    city: 'Tashkent',
    countryCode: 'UZ',
    destinationId: '10000000-0000-4000-8000-000000000003',
  },
  {
    id: '20000000-0000-4000-8000-000000000006',
    iataCode: 'ULN',
    name: 'Chinggis Khaan International Airport',
    city: 'Ulaanbaatar',
    countryCode: 'MN',
    destinationId: '10000000-0000-4000-8000-000000000004',
  },
  {
    id: '20000000-0000-4000-8000-000000000007',
    iataCode: 'TGD',
    name: 'Podgorica Airport',
    city: 'Podgorica',
    countryCode: 'ME',
    destinationId: '10000000-0000-4000-8000-000000000005',
  },
];

const ORIGIN_IDS = [
  '20000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000002',
];

const DESTINATION_AIRPORT_IDS = [
  '20000000-0000-4000-8000-000000000003',
  '20000000-0000-4000-8000-000000000004',
  '20000000-0000-4000-8000-000000000005',
  '20000000-0000-4000-8000-000000000006',
  '20000000-0000-4000-8000-000000000007',
];

export class SeedInitialRoutes1734000000001 implements MigrationInterface {
  name = 'SeedInitialRoutes1734000000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const destination of DESTINATIONS) {
      await queryRunner.query(
        `INSERT INTO destinations (id, name, country_code, is_active)
         VALUES ($1, $2, $3, true)
         ON CONFLICT (id) DO NOTHING`,
        [destination.id, destination.name, destination.countryCode],
      );
    }

    for (const airport of AIRPORTS) {
      await queryRunner.query(
        `INSERT INTO airports (id, iata_code, name, city, country_code, destination_id)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO NOTHING`,
        [
          airport.id,
          airport.iataCode,
          airport.name,
          airport.city,
          airport.countryCode,
          airport.destinationId,
        ],
      );
    }

    let sequence = 1;
    for (const originId of ORIGIN_IDS) {
      for (const destinationAirportId of DESTINATION_AIRPORT_IDS) {
        const id = `30000000-0000-4000-8000-${String(sequence).padStart(12, '0')}`;
        sequence += 1;
        await queryRunner.query(
          `INSERT INTO flight_routes (
             id,
             origin_airport_id,
             destination_airport_id,
             trip_type,
             travel_class,
             currency,
             adults,
             max_stops,
             min_trip_duration,
             max_trip_duration,
             duration_step_days,
             horizon_start_months,
             horizon_end_months,
             departure_interval_days,
             priority,
             is_active
           ) VALUES (
             $1, $2, $3, 'round_trip', 'economy', 'MYR', 1, NULL,
             7, 14, 7, 3, 12, 14, 0, true
           )
           ON CONFLICT (id) DO NOTHING`,
          [id, originId, destinationAirportId],
        );
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM flight_routes WHERE id::text LIKE '30000000-0000-4000-8000-%'`,
    );
    await queryRunner.query(
      `DELETE FROM airports WHERE id::text LIKE '20000000-0000-4000-8000-%'`,
    );
    await queryRunner.query(
      `DELETE FROM destinations WHERE id::text LIKE '10000000-0000-4000-8000-%'`,
    );
  }
}
