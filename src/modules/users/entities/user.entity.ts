import {
    Entity,
    PrimaryColumn,
    Column,
    CreateDateColumn,
    BeforeInsert,
    BeforeUpdate,
    ManyToMany,
    JoinTable,
    OneToOne,
    OneToMany,
} from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import * as bcrypt from 'bcrypt';
import { Role } from '../../roles/entities/role.entity';
import { Permission } from '../../permissions/entities/permission.entity';
import { UserProfile } from './user-profile.entity';
import { CareerObjective } from './career-objective.entity';
import { LearningGoal } from './learning-goal.entity';
import { EmploymentHistory } from './employment-history.entity';
import { ProfileQuestionAnswer } from './profile-question-answer.entity';
import { UserOrganization } from '../../organizations/entities/user-organization.entity';

@Entity('lms_user')
export class User {
    @PrimaryColumn({
        type: 'uuid',
        name: 'user_id',
        default: () => 'gen_random_uuid()',
    })
    userId: string;

    @Column({ type: 'varchar', length: 100, nullable: true, name: 'first_name' })
    firstName: string;

    @Column({ type: 'varchar', length: 100, nullable: true, name: 'last_name' })
    lastName: string;

    @Column({ type: 'text', nullable: true, name: 'image_url' })
    imageUrl: string | null;

    @Column({ type: 'text', nullable: true, name: 'banner_url' })
    bannerUrl: string | null;

    @Column({ type: 'varchar', length: 50, unique: true })
    username: string;

    @Column({ type: 'varchar', length: 100, nullable: true })
    password: string;

    @Column({ type: 'varchar', length: 100, unique: true })
    email: string;

    @Column({ type: 'varchar', length: 20, nullable: true, name: 'phone_number' })
    phoneNumber: string;

    @Column({ type: 'varchar', length: 100, nullable: true, name: 'department' })
    department: string;

    @Column({ type: 'timestamp', nullable: true, name: 'join_date' })
    joinDate: Date;

    @Column({ type: 'int', default: 1, name: 'status' })
    status: number;

    @Column({ type: 'jsonb', default: {}, name: 'custom_fields' })
    customFields: Record<string, any>;

    @Column({ type: 'jsonb', default: {}, name: 'config' })
    config: Record<string, any>;

    @Column({
        type: 'varchar',
        length: 255,
        nullable: true,
        unique: true,
        name: 'auth0_user_id',
    })
    auth0UserId: string;

    @Column({
        type: 'text',
        array: true,
        nullable: true,
        default: [],
        name: 'subscription_ids',
    })
    subscriptionIds: string[];

    @Column({ type: 'text', nullable: true, name: 'stripe_sub_id' })
    stripeSubId: string;

    @Column({
        type: 'timestamp',
        nullable: true,
        name: 'stripe_sub_expiration_date',
    })
    stripeSubExpirationDate: Date;

    @Column({ type: 'text', nullable: true, name: 'stripe_customer_id' })
    stripeCustomerId: string;

    @Column({
        type: 'text',
        array: true,
        default: [],
        name: 'subscription_product_names',
    })
    subscriptionProductNames: string[];

    @Column({
        type: 'bigint',
        nullable: true,
        name: 'subscription_last_webhook_timestamp',
    })
    subscriptionLastWebhookTimestamp: number;

    @CreateDateColumn({
        type: 'timestamp',
        default: () => 'CURRENT_TIMESTAMP',
        name: 'date_created',
    })
    dateCreated: Date;

    @Column({ type: 'timestamp', nullable: true, name: 'last_active' })
    lastActive: Date;

    /**
     * Relations
    */

    @ManyToMany(() => Role, (role) => role.users)
    @JoinTable({
        name: 'user_roles',
        joinColumn: { name: 'user_id', referencedColumnName: 'userId' },
        inverseJoinColumn: { name: 'role_id', referencedColumnName: 'id' },
    })
    roles: Role[];

    @ManyToMany(() => Permission, (permission) => permission.users)
    @JoinTable({
        name: 'user_permissions',
        joinColumn: { name: 'user_id', referencedColumnName: 'userId' },
        inverseJoinColumn: { name: 'permission_id', referencedColumnName: 'id' },
    })
    permissions: Permission[];

    @OneToOne(() => UserProfile, (profile) => profile.user, { nullable: true })
    profile?: UserProfile;

    @OneToMany(() => CareerObjective, (careerObjective) => careerObjective.user)
    careerObjectives: CareerObjective[];

    @OneToMany(() => LearningGoal, (learningGoal) => learningGoal.user)
    learningGoals: LearningGoal[];

    @OneToMany(() => EmploymentHistory, (employmentHistory) => employmentHistory.user)
    employmentHistory: EmploymentHistory[];

    @OneToMany(() => ProfileQuestionAnswer, (answer) => answer.user)
    profileQuestionAnswers: ProfileQuestionAnswer[];

    @OneToMany(() => UserOrganization, (userOrg) => userOrg.user)
    userOrganizations: UserOrganization[];

    /**
     * Lifecycle Events
     */
    @BeforeInsert()
    @BeforeUpdate()
    async hashPassword() {
        if (this.password && !this.password.startsWith('$2b$')) {
            const salt = await bcrypt.genSalt();
            this.password = await bcrypt.hash(this.password, salt);
        }
    }

    async validatePassword(password: string): Promise<boolean> {
        return bcrypt.compare(password, this.password);
    }
}
