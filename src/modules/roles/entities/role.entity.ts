import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToMany,
  JoinTable,
  Index,
} from 'typeorm';
import { Permission } from '../../permissions/entities/permission.entity';
import { User } from '../../users/entities/user.entity';

@Entity('role')
@Index(['name', 'organizationId'], { unique: true })
@Index(['status'])
@Index(['organizationId'])
@Index(['persona'])
export class Role {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'boolean', default: true })
  status: boolean; // true = active, false = inactive

  @Column({ type: 'uuid', nullable: true, name: 'organization_id' })
  organizationId: string | null; // null = global role, non-null = org-scoped

  @Column({ type: 'varchar', length: 50, nullable: true })
  persona: string | null; // 'admin', 'instructor', 'coach', 'learner' - base persona this extends

  @Column({ type: 'uuid', nullable: true, name: 'base_role_id' })
  baseRoleId: string | null; // ID of the base role this role extends

  @Column({ type: 'boolean', default: false, name: 'is_system_role' })
  isSystemRole: boolean; // true for superadmin, base personas

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @ManyToMany(() => Permission, (permission) => permission.roles)
  @JoinTable({
    name: 'role_permissions',
    joinColumn: {
      name: 'role_id',
      referencedColumnName: 'id',
    },
    inverseJoinColumn: {
      name: 'permission_id',
      referencedColumnName: 'id',
    },
  })
  permissions: Permission[];

  @ManyToMany(() => User, (user) => user.roles)
  users: User[];
}
