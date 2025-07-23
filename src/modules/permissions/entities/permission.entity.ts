import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToMany,
    JoinTable,
} from 'typeorm';
import { Role } from 'src/modules/roles/entities/role.entity';
import { User } from 'src/modules/users/entities/user.entity';

@Entity()
export class Permission {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ unique: true })
    name: string;

    @Column()
    module: string; // e.g., 'User', 'Course'

    @Column()
    function: string; // e.g., 'Account', 'Roles', 'Profile'

    @Column()
    action: string; // e.g., 'Create', 'View', 'Edit'

    @Column({ default: true })
    isActive: boolean;

    @ManyToMany(() => Role, (role) => role.permissions)
    roles: Role[];

    @ManyToMany(() => User, (user) => user.permissions)
    users: User[];
}
