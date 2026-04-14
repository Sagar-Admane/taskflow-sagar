-- AlterTable
ALTER TABLE "Project" RENAME COLUMN "title" TO "name";

-- AlterTable
ALTER TABLE "Task" ALTER COLUMN "assignee_id" DROP NOT NULL;