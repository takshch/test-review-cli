import { z } from "zod";

export const TypeOfChange = z.enum(["MODIFIED", "DELETED", "ADDED"]);

export const TestChangeSchema = z.object({
  change_type: TypeOfChange,
  test_name: z.string(),
  description_of_change: z.string(),
});

export const TestFileChangesSchema = z.object({
  changes: z.array(TestChangeSchema),
});

export type ChangeType = z.infer<typeof TypeOfChange>;
export type TestChange = z.infer<typeof TestChangeSchema>;
export type TestFileChangesOutput = z.infer<typeof TestFileChangesSchema>;
