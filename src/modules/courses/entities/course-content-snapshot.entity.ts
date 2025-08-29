import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  CreateDateColumn,
} from "typeorm";
import { Course } from "./course.entity";

@Index("course_content_snapshot_pkey", ["id"], { unique: true })
@Entity("course_content_snapshots", { schema: "public" })
export class CourseContentSnapshot {
  @PrimaryGeneratedColumn("uuid", { name: "id" })
  id: string;

  @Column("uuid", { name: "course_id" })
  courseId: string;

  @Column("character varying", { name: "conversation_id", length: 255, nullable: true })
  conversationId: string | null;

  @Column("jsonb", { name: "content" })
  content: any;

  @Column("boolean", { name: "is_final", default: false })
  isFinal: boolean;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @ManyToOne(() => Course, { onDelete: "CASCADE" })
  @JoinColumn([{ name: "course_id", referencedColumnName: "courseId" }])
  course: Course;
} 