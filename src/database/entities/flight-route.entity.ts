import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import type { TravelClass, TripType } from '../enums';
import { Airport } from './airport.entity';

@Entity('flight_routes')
@Unique('uq_flight_routes_identity', [
  'originAirportId',
  'destinationAirportId',
  'tripType',
  'travelClass',
  'currency',
])
export class FlightRoute {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'origin_airport_id', type: 'uuid' })
  originAirportId: string;

  @ManyToOne(() => Airport)
  @JoinColumn({ name: 'origin_airport_id' })
  originAirport: Airport;

  @Column({ name: 'destination_airport_id', type: 'uuid' })
  destinationAirportId: string;

  @ManyToOne(() => Airport)
  @JoinColumn({ name: 'destination_airport_id' })
  destinationAirport: Airport;

  @Column({ name: 'trip_type', type: 'varchar', length: 20 })
  tripType: TripType;

  @Column({ name: 'travel_class', type: 'varchar', length: 30 })
  travelClass: TravelClass;

  @Column({ type: 'varchar', length: 3 })
  currency: string;

  @Column({ type: 'int', default: 1 })
  adults: number;

  @Column({ name: 'max_stops', type: 'int', nullable: true })
  maxStops: number | null;

  @Column({ name: 'min_trip_duration', type: 'int' })
  minTripDuration: number;

  @Column({ name: 'max_trip_duration', type: 'int' })
  maxTripDuration: number;

  @Column({ name: 'duration_step_days', type: 'int' })
  durationStepDays: number;

  @Column({ name: 'horizon_start_months', type: 'int' })
  horizonStartMonths: number;

  @Column({ name: 'horizon_end_months', type: 'int' })
  horizonEndMonths: number;

  @Column({ name: 'departure_interval_days', type: 'int' })
  departureIntervalDays: number;

  @Column({ type: 'int', default: 0 })
  priority: number;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
