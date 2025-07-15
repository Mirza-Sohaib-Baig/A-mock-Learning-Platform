import { DataSource } from "typeorm";

export function CustomRepository() {
  return (target: Function) => {
    // Metadata for dependency injection
    Reflect.defineMetadata("custom:repository", true, target);
  };
}