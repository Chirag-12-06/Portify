/*
  Warnings:

  - You are about to drop the column `category` on the `RagQuestion` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "RagQuestionCategory" AS ENUM ('PROJECT', 'EXPERIENCE', 'CERTIFICATE', 'EDUCATION', 'PROFILE');

-- CreateEnum
CREATE TYPE "RagQuestionIntent" AS ENUM ('CATEGORY_SPECIFIC', 'CROSS_CATEGORY', 'BROAD');

-- AlterTable
ALTER TABLE "RagQuestion" DROP COLUMN "category",
ADD COLUMN     "categories" "RagQuestionCategory"[] DEFAULT ARRAY[]::"RagQuestionCategory"[],
ADD COLUMN     "intent" "RagQuestionIntent";
