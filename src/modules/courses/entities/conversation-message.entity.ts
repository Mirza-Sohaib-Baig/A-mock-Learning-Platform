import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  CreateDateColumn,
} from "typeorm";
import { CourseConversation } from "./course-conversation.entity";

@Index("conversation_message_pkey", ["id"], { unique: true })
@Entity("conversation_messages", { schema: "public" })
export class ConversationMessage {
  @PrimaryGeneratedColumn("uuid", { name: "id" })
  id: string;

  @Column("uuid", { name: "conversation_id" })
  conversationId: string;

  @Column("character varying", { name: "role", length: 10 })
  role: "user" | "assistant";

  @Column("text", { name: "content" })
  content: string;

  @Column("jsonb", { name: "content_snapshot", nullable: true })
  contentSnapshot: any | null;

  @CreateDateColumn({ name: "timestamp" })
  timestamp: Date;

  @ManyToOne(() => CourseConversation, { onDelete: "CASCADE" })
  @JoinColumn([{ name: "conversation_id", referencedColumnName: "conversationId" }])
  conversation: CourseConversation;
} 