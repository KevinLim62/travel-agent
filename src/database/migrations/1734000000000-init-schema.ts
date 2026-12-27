import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitSchema1734000000000 implements MigrationInterface {
  name = 'InitSchema1734000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE destinations (
        id uuid PRIMARY KEY,
        name varchar(200) NOT NULL,
        country_code varchar(2) NOT NULL,
        is_active boolean NOT NULL DEFAULT true,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE airports (
        id uuid PRIMARY KEY,
        iata_code varchar(3) NOT NULL,
        name varchar(200) NOT NULL,
        city varchar(200) NOT NULL,
        country_code varchar(2) NOT NULL,
        destination_id uuid NULL REFERENCES destinations (id),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT uq_airports_iata_code UNIQUE (iata_code)
      )
    `);

    await queryRunner.query(`
      CREATE TABLE flight_routes (
        id uuid PRIMARY KEY,
        origin_airport_id uuid NOT NULL REFERENCES airports (id),
        destination_airport_id uuid NOT NULL REFERENCES airports (id),
        trip_type varchar(20) NOT NULL,
        travel_class varchar(30) NOT NULL,
        currency varchar(3) NOT NULL,
        adults integer NOT NULL DEFAULT 1,
        max_stops integer NULL,
        min_trip_duration integer NOT NULL,
        max_trip_duration integer NOT NULL,
        duration_step_days integer NOT NULL,
        horizon_start_months integer NOT NULL,
        horizon_end_months integer NOT NULL,
        departure_interval_days integer NOT NULL,
        priority integer NOT NULL DEFAULT 0,
        is_active boolean NOT NULL DEFAULT true,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT uq_flight_routes_identity UNIQUE (
          origin_airport_id,
          destination_airport_id,
          trip_type,
          travel_class,
          currency
        ),
        CONSTRAINT chk_flight_routes_airports CHECK (origin_airport_id <> destination_airport_id),
        CONSTRAINT chk_flight_routes_duration CHECK (
          min_trip_duration > 0
          AND max_trip_duration >= min_trip_duration
          AND duration_step_days > 0
        ),
        CONSTRAINT chk_flight_routes_horizon CHECK (
          horizon_start_months >= 0
          AND horizon_end_months > horizon_start_months
        ),
        CONSTRAINT chk_flight_routes_interval CHECK (departure_interval_days > 0),
        CONSTRAINT chk_flight_routes_adults CHECK (adults >= 1 AND adults <= 9),
        CONSTRAINT chk_flight_routes_max_stops CHECK (max_stops IS NULL OR max_stops IN (0, 1, 2)),
        CONSTRAINT chk_flight_routes_trip_type CHECK (trip_type IN ('one_way', 'round_trip')),
        CONSTRAINT chk_flight_routes_travel_class CHECK (
          travel_class IN ('economy', 'premium_economy', 'business', 'first')
        ),
        CONSTRAINT chk_flight_routes_currency CHECK (char_length(currency) = 3)
      )
    `);

    await queryRunner.query(`
      CREATE TABLE flight_search_executions (
        id uuid PRIMARY KEY,
        route_id uuid NOT NULL REFERENCES flight_routes (id),
        departure_date date NOT NULL,
        return_date date NULL,
        searched_at timestamptz NOT NULL,
        status varchar(20) NOT NULL,
        provider varchar(50) NOT NULL,
        error_message text NULL,
        execution_duration_ms integer NULL,
        provider_search_id varchar(100) NULL,
        CONSTRAINT chk_flight_search_executions_status CHECK (
          status IN ('success', 'failed', 'empty')
        )
      )
    `);
    await queryRunner.query(`
      CREATE INDEX idx_flight_search_executions_route_searched
        ON flight_search_executions (route_id, searched_at)
    `);
    await queryRunner.query(`
      CREATE INDEX idx_flight_search_executions_status
        ON flight_search_executions (status)
    `);

    await queryRunner.query(`
      CREATE TABLE flight_search_payloads (
        id uuid PRIMARY KEY,
        execution_id uuid NOT NULL UNIQUE REFERENCES flight_search_executions (id),
        raw jsonb NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE flight_price_records (
        id uuid PRIMARY KEY,
        execution_id uuid NOT NULL REFERENCES flight_search_executions (id),
        route_id uuid NOT NULL REFERENCES flight_routes (id),
        departure_date date NOT NULL,
        return_date date NULL,
        price numeric(12, 2) NOT NULL,
        currency varchar(3) NOT NULL,
        airline jsonb NOT NULL,
        stops integer NOT NULL,
        outbound_duration_minutes integer NULL,
        search_url text NOT NULL,
        booking_url text NULL,
        fare_fingerprint varchar(64) NOT NULL,
        is_cheapest boolean NOT NULL,
        provider_attributes jsonb NOT NULL,
        recorded_at timestamptz NOT NULL,
        CONSTRAINT chk_flight_price_records_price CHECK (price > 0),
        CONSTRAINT chk_flight_price_records_currency CHECK (char_length(currency) = 3)
      )
    `);
    await queryRunner.query(`
      CREATE INDEX idx_flight_price_records_route_dates
        ON flight_price_records (route_id, departure_date, return_date, recorded_at)
    `);
    await queryRunner.query(`
      CREATE INDEX idx_flight_price_records_route_recorded
        ON flight_price_records (route_id, recorded_at)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS flight_price_records`);
    await queryRunner.query(`DROP TABLE IF EXISTS flight_search_payloads`);
    await queryRunner.query(`DROP TABLE IF EXISTS flight_search_executions`);
    await queryRunner.query(`DROP TABLE IF EXISTS flight_routes`);
    await queryRunner.query(`DROP TABLE IF EXISTS airports`);
    await queryRunner.query(`DROP TABLE IF EXISTS destinations`);
  }
}
