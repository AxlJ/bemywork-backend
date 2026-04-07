-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('aspirant', 'recruiter');

-- CreateEnum
CREATE TYPE "ContractType" AS ENUM ('CDI', 'CDD', 'freelance', 'interim', 'stage');

-- CreateEnum
CREATE TYPE "JobState" AS ENUM ('draft', 'published', 'filled', 'archived');

-- CreateEnum
CREATE TYPE "LanguageLevel" AS ENUM ('none', 'basic', 'intermediate', 'fluent', 'native');

-- CreateEnum
CREATE TYPE "SkillXp" AS ENUM ('junior', 'intermediate', 'senior', 'expert');

-- CreateEnum
CREATE TYPE "Language" AS ENUM ('french', 'english', 'spanish', 'german', 'italian', 'chinese', 'other');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "bubbleId" TEXT,
    "email" TEXT NOT NULL,
    "googleId" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'aspirant',
    "firstName" TEXT NOT NULL DEFAULT '',
    "name" TEXT NOT NULL DEFAULT '',
    "phone" TEXT,
    "internationalPhone" TEXT,
    "address" JSONB,
    "salaryRange" TEXT,
    "dailyRate" DOUBLE PRECISION,
    "resumeUrl" TEXT,
    "availability" TEXT,
    "availabilityDate" TIMESTAMP(3),
    "priorNotice" TEXT,
    "isAvailableNow" BOOLEAN NOT NULL DEFAULT false,
    "isAvailableFromDate" BOOLEAN NOT NULL DEFAULT false,
    "isAvailablePriorNotice" BOOLEAN NOT NULL DEFAULT false,
    "isFullRemote" BOOLEAN NOT NULL DEFAULT false,
    "isPartialRemote" BOOLEAN NOT NULL DEFAULT false,
    "isAnywhere" BOOLEAN NOT NULL DEFAULT false,
    "isEta30Min" BOOLEAN NOT NULL DEFAULT false,
    "isEta60Min" BOOLEAN NOT NULL DEFAULT false,
    "partialRemoteEta" INTEGER,
    "isQcmValid" BOOLEAN NOT NULL DEFAULT false,
    "isQcmChecked" BOOLEAN NOT NULL DEFAULT false,
    "isQcmAvailabilityOk" BOOLEAN NOT NULL DEFAULT false,
    "isQcmContractsOk" BOOLEAN NOT NULL DEFAULT false,
    "isQcmRemoteTravelTimeOk" BOOLEAN NOT NULL DEFAULT false,
    "isQcmValuesOk" BOOLEAN NOT NULL DEFAULT false,
    "isQcmPositionSectorInfo" BOOLEAN NOT NULL DEFAULT false,
    "isQcmXpOk" BOOLEAN NOT NULL DEFAULT false,
    "isMatchingInProgress" BOOLEAN NOT NULL DEFAULT false,
    "isPhoneVerified" BOOLEAN NOT NULL DEFAULT false,
    "isEmailNotif" BOOLEAN NOT NULL DEFAULT false,
    "isSmsNotif" BOOLEAN NOT NULL DEFAULT false,
    "contracts" "ContractType"[],
    "managementXp" TEXT,
    "likedXp" TEXT,
    "values" TEXT[],
    "affirmations" TEXT[],
    "noSectors" TEXT[],
    "noPositions" TEXT[],
    "otherSectors" TEXT[],
    "otherPositions" TEXT[],
    "googleCalendarRefreshToken" TEXT,
    "googleCalendarConnected" BOOLEAN NOT NULL DEFAULT false,
    "googleCalendarEmail" TEXT,
    "organizationId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_languages" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "language" "Language" NOT NULL,
    "isUsed" BOOLEAN NOT NULL DEFAULT false,
    "level" "LanguageLevel" NOT NULL DEFAULT 'none',

    CONSTRAINT "user_languages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_skills" (
    "id" TEXT NOT NULL,
    "bubbleId" TEXT,
    "userId" TEXT NOT NULL,
    "skill" TEXT NOT NULL,
    "isDaily" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_skills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_experiences" (
    "id" TEXT NOT NULL,
    "bubbleId" TEXT,
    "userId" TEXT NOT NULL,
    "position" TEXT NOT NULL DEFAULT '',
    "positionId" TEXT,
    "sector" TEXT NOT NULL DEFAULT '',
    "sectorGroup" TEXT NOT NULL DEFAULT '',
    "isMore5YearsPosition" BOOLEAN NOT NULL DEFAULT false,
    "isMore5YearsSector" BOOLEAN NOT NULL DEFAULT false,
    "isOpenInPosition" BOOLEAN NOT NULL DEFAULT false,
    "isOpenInSector" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_experiences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organizations" (
    "id" TEXT NOT NULL,
    "bubbleId" TEXT,
    "name" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "organizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "jobs" (
    "id" TEXT NOT NULL,
    "bubbleId" TEXT,
    "ownerId" TEXT NOT NULL,
    "position" TEXT NOT NULL DEFAULT '',
    "salary" INTEGER,
    "dailyRate" DOUBLE PRECISION,
    "address" JSONB,
    "contract" "ContractType",
    "state" "JobState" NOT NULL DEFAULT 'draft',
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "isFilled" BOOLEAN NOT NULL DEFAULT false,
    "isFormOk" BOOLEAN NOT NULL DEFAULT false,
    "isPrerequisiteOk" BOOLEAN NOT NULL DEFAULT false,
    "isXpOk" BOOLEAN NOT NULL DEFAULT false,
    "isValuesOk" BOOLEAN NOT NULL DEFAULT false,
    "isModalityOk" BOOLEAN NOT NULL DEFAULT false,
    "isContractSalaryOk" BOOLEAN NOT NULL DEFAULT false,
    "isMatchingInProgress" BOOLEAN NOT NULL DEFAULT false,
    "isFullRemote" BOOLEAN NOT NULL DEFAULT false,
    "isPartialRemote" BOOLEAN NOT NULL DEFAULT false,
    "isFullOnsite" BOOLEAN NOT NULL DEFAULT false,
    "isStartDateFlexible" BOOLEAN NOT NULL DEFAULT false,
    "startDate" TIMESTAMP(3),
    "numberOfPositions" INTEGER NOT NULL DEFAULT 1,
    "numberPersonToSee" INTEGER NOT NULL DEFAULT 5,
    "nbPositionFilled" INTEGER NOT NULL DEFAULT 0,
    "nbPositionFilledViaBemywork" INTEGER NOT NULL DEFAULT 0,
    "percentageSkills" DOUBLE PRECISION,
    "companyType" TEXT,
    "disponibilityType" TEXT,
    "calendlyLink" TEXT,
    "positionFamily" TEXT,
    "sector" TEXT,
    "sectorGroup" TEXT,
    "sectors" TEXT[],
    "values" TEXT[],
    "isXpPositionMore5YearsNeeded" BOOLEAN NOT NULL DEFAULT false,
    "isXpSectorMore5YearsNeeded" BOOLEAN NOT NULL DEFAULT false,
    "isExecutive" BOOLEAN NOT NULL DEFAULT false,
    "isDelegated" BOOLEAN NOT NULL DEFAULT false,
    "delegatedFromId" TEXT,
    "delegatedToId" TEXT,
    "isTransferred" BOOLEAN NOT NULL DEFAULT false,
    "transferredFromId" TEXT,
    "transferredToId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_languages" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "language" "Language" NOT NULL,
    "isUsed" BOOLEAN NOT NULL DEFAULT false,
    "level" "LanguageLevel" NOT NULL DEFAULT 'none',

    CONSTRAINT "job_languages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_skills" (
    "id" TEXT NOT NULL,
    "bubbleId" TEXT,
    "jobId" TEXT NOT NULL,
    "skill" TEXT NOT NULL DEFAULT '',
    "xp" "SkillXp" NOT NULL DEFAULT 'junior',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "job_skills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "matches" (
    "id" TEXT NOT NULL,
    "bubbleId" TEXT,
    "aspirantId" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "matches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointments" (
    "id" TEXT NOT NULL,
    "bubbleId" TEXT,
    "aspirantId" TEXT NOT NULL,
    "recruiterId" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "calendlyUri" TEXT,
    "startTime" TIMESTAMP(3),
    "timezone" TEXT,
    "status" TEXT,
    "joinUrl" TEXT,
    "locationType" TEXT,
    "locationStatus" TEXT,
    "location" TEXT,
    "cancelUrl" TEXT,
    "rescheduleUrl" TEXT,
    "googleEventId" TEXT,
    "googleMeetUrl" TEXT,
    "duration" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "appointments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_bubbleId_key" ON "users"("bubbleId");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_googleId_key" ON "users"("googleId");

-- CreateIndex
CREATE UNIQUE INDEX "user_languages_userId_language_key" ON "user_languages"("userId", "language");

-- CreateIndex
CREATE UNIQUE INDEX "user_skills_bubbleId_key" ON "user_skills"("bubbleId");

-- CreateIndex
CREATE UNIQUE INDEX "user_experiences_bubbleId_key" ON "user_experiences"("bubbleId");

-- CreateIndex
CREATE UNIQUE INDEX "organizations_bubbleId_key" ON "organizations"("bubbleId");

-- CreateIndex
CREATE UNIQUE INDEX "jobs_bubbleId_key" ON "jobs"("bubbleId");

-- CreateIndex
CREATE UNIQUE INDEX "job_languages_jobId_language_key" ON "job_languages"("jobId", "language");

-- CreateIndex
CREATE UNIQUE INDEX "job_skills_bubbleId_key" ON "job_skills"("bubbleId");

-- CreateIndex
CREATE UNIQUE INDEX "matches_bubbleId_key" ON "matches"("bubbleId");

-- CreateIndex
CREATE UNIQUE INDEX "matches_aspirantId_jobId_key" ON "matches"("aspirantId", "jobId");

-- CreateIndex
CREATE UNIQUE INDEX "appointments_bubbleId_key" ON "appointments"("bubbleId");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_languages" ADD CONSTRAINT "user_languages_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_skills" ADD CONSTRAINT "user_skills_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_experiences" ADD CONSTRAINT "user_experiences_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_delegatedFromId_fkey" FOREIGN KEY ("delegatedFromId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_delegatedToId_fkey" FOREIGN KEY ("delegatedToId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_transferredFromId_fkey" FOREIGN KEY ("transferredFromId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_transferredToId_fkey" FOREIGN KEY ("transferredToId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_languages" ADD CONSTRAINT "job_languages_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_skills" ADD CONSTRAINT "job_skills_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matches" ADD CONSTRAINT "matches_aspirantId_fkey" FOREIGN KEY ("aspirantId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matches" ADD CONSTRAINT "matches_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "jobs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_aspirantId_fkey" FOREIGN KEY ("aspirantId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_recruiterId_fkey" FOREIGN KEY ("recruiterId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "jobs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
