import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { dateTransformer } from '../column-transformers';
import type { ExecutionStatus } from '../enums';
import { FlightRoute } from './flight-route.entity';

@Entity('flight_search_executions')
@Index('idx_flight_search_executions_route_searched', ['routeId', 'searchedAt'])
@Index('idx_flight_search_executions_status', ['status'])
export class FlightSearchExecution {
  @PrimaryGeneratedColumn('uuid')
  id: string;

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

  @Column({ name: 'searched_at', type: 'timestamptz' })
  searchedAt: Date;

  @Column({ type: 'varchar', length: 20 })
  status: ExecutionStatus;

  @Column({ type: 'varchar', length: 50 })
  provider: string;

  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage: string | null;

  @Column({ name: 'execution_duration_ms', type: 'int', nullable: true })
  executionDurationMs: number | null;

  @Column({
    name: 'provider_search_id',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  providerSearchId: string | null;
}
