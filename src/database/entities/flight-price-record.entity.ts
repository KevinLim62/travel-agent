import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { dateTransformer, numericTransformer } from '../column-transformers';
import { FlightRoute } from './flight-route.entity';
import { FlightSearchExecution } from './flight-search-execution.entity';

@Entity('flight_price_records')
@Index('idx_flight_price_records_route_dates', [
  'routeId',
  'departureDate',
  'returnDate',
  'recordedAt',
])
@Index('idx_flight_price_records_route_recorded', ['routeId', 'recordedAt'])
export class FlightPriceRecord {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'execution_id', type: 'uuid' })
  executionId: string;

  @ManyToOne(() => FlightSearchExecution)
  @JoinColumn({ name: 'execution_id' })
  execution: FlightSearchExecution;

  @Column({ name: 'route_id', type: 'uuid' })
  routeId: string;

  @ManyToOne(() => FlightRoute)
  @JoinColumn({ name: 'route_id' })
  route: FlightRoute;

  @Column({
    name: 'departure_date',
    type: 'date',
    transformer: dateTransformer,
  })
  departureDate: string;

  @Column({
    name: 'return_date',
    type: 'date',
    nullable: true,
    transformer: dateTransformer,
  })
  returnDate: string | null;

  @Column({
    type: 'numeric',
    precision: 12,
    scale: 2,
    transformer: numericTransformer,
  })
  price: number;

  @Column({ type: 'varchar', length: 3 })
  currency: string;

  @Column({ type: 'jsonb' })
  airline: string[];

  @Column({ type: 'int' })
  stops: number;

  @Column({ name: 'outbound_duration_minutes', type: 'int', nullable: true })
  outboundDurationMinutes: number | null;

  @Column({ name: 'search_url', type: 'text' })
  searchUrl: string;

  @Column({ name: 'booking_url', type: 'text', nullable: true })
  bookingUrl: string | null;

  @Column({ name: 'fare_fingerprint', type: 'varchar', length: 64 })
  fareFingerprint: string;

  @Column({ name: 'is_cheapest', type: 'boolean' })
  isCheapest: boolean;

  @Column({ name: 'provider_attributes', type: 'jsonb' })
  providerAttributes: Record<string, unknown>;

  @Column({ name: 'recorded_at', type: 'timestamptz' })
  recordedAt: Date;
}
