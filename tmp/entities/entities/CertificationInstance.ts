import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from "typeorm";
import { Certification } from "./Certification";
import { LmsUser } from "./LmsUser";
import { UserCertification } from "./UserCertification";

@Index("certification_instance_pkey", ["instanceId"], { unique: true })
@Entity("certification_instance", { schema: "public" })
export class CertificationInstance {
  @Column("uuid", {
    primary: true,
    name: "instance_id",
    default: () => "gen_random_uuid()",
  })
  instanceId: string;

  @Column("timestamp without time zone", { name: "timestamp", nullable: true })
  timestamp: Date | null;

  @Column("jsonb", { name: "questions", nullable: true })
  questions: object | null;

  @Column("jsonb", { name: "responses", nullable: true })
  responses: object | null;

  @Column("integer", { name: "score", nullable: true })
  score: number | null;

  @ManyToOne(
    () => Certification,
    (certification) => certification.certificationInstances
  )
  @JoinColumn([
    { name: "certification_id", referencedColumnName: "certificationId" },
  ])
  certification: Certification;

  @ManyToOne(() => LmsUser, (lmsUser) => lmsUser.certificationInstances, {
    onDelete: "CASCADE",
  })
  @JoinColumn([{ name: "user_id", referencedColumnName: "userId" }])
  user: LmsUser;

  @OneToMany(
    () => UserCertification,
    (userCertification) => userCertification.certificationInstance
  )
  userCertifications: UserCertification[];
}
