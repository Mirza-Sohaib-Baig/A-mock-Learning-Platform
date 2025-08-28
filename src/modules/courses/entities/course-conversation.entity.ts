import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm";
import { Course } from "./course.entity";
import { User } from "../../users/entities/user.entity";
import { ConversationMessage } from "./conversation-message.entity";

@Index("course_conversation_pkey", ["id"], { unique: true })
@Index("course_conversation_id_unique", ["conversationId"], { unique: true })
@Entity("course_conversations", { schema: "public" })
export class CourseConversation {
  @PrimaryGeneratedColumn("uuid", { name: "id" })
  id: string;

  @Column("uuid", { name: "course_id" })
  courseId: string;

  @Column("uuid", { name: "user_id" })
  userId: string;

  @Column("character varying", { name: "conversation_id", length: 255, unique: true })
  conversationId: string;

  @Column("boolean", { name: "is_active", default: true })
  isActive: boolean;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;

  @ManyToOne(() => Course, { onDelete: "CASCADE" })
  @JoinColumn([{ name: "course_id", referencedColumnName: "courseId" }])
  course: Course;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn([{ name: "user_id", referencedColumnName: "userId" }])
  user: User;

  @OneToMany(() => ConversationMessage, (message) => message.conversation, {
    cascade: true,
  })
  messages: ConversationMessage[];
} 