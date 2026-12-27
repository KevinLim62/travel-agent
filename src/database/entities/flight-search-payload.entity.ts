import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { FlightSearchExecution } from './flight-search-execution.entity';

@Entity('flight_search_payloads')
export class FlightSearchPayload {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'execution_id', type: 'uuid', unique: true })
  executionId: string;

  @OneToOne(() => FlightSearchExecution)
  @JoinColumn({ name: 'execution_id' })
  execution: FlightSearchExecution;

  @Column({ type: 'jsonb' })
  raw: unknown;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
