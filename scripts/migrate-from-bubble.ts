/**
 * Migration script: Bubble → PostgreSQL
 *
 * Usage: npx tsx scripts/migrate-from-bubble.ts
 *
 * Phases:
 * 1. Export all data from Bubble API
 * 2. Transform to Prisma-compatible format
 * 3. Load into PostgreSQL
 * 4. Verify counts
 */

import dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })
dotenv.config({ path: '.env' })
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import pg from 'pg'
import type {
  BubbleUser,
  BubbleJob,
  BubbleMatch,
  BubbleAppointment,
  BubbleJobSkill,
  BubbleUserSkill,
  BubbleUserExperience,
  BubbleOrganization,
} from '../src/lib/bubble-types'
import * as fs from 'fs'

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

// --- Bubble API config ---
const DATA_API = process.env.BUBBLE_DATA_API!
const API_KEY = process.env.BUBBLE_API_KEY!
const headers = {
  Authorization: `Bearer ${API_KEY}`,
  'Content-Type': 'application/json',
}

// --- Bubble fetch helpers ---

interface BubbleResponse<T> {
  response: { cursor: number; results: T[]; count: number; remaining: number }
}

async function bubbleGetAll<T>(type: string): Promise<T[]> {
  const results: T[] = []
  let cursor = 0
  let remaining = 1

  while (remaining > 0) {
    const params = new URLSearchParams({ limit: '100', cursor: String(cursor) })
    const res = await fetch(`${DATA_API}/${type}?${params}`, { headers })
    if (!res.ok) throw new Error(`Bubble GET /${type} failed: ${res.status}`)
    const data: BubbleResponse<T> = await res.json()
    results.push(...data.response.results)
    remaining = data.response.remaining
    cursor += data.response.results.length
  }

  console.log(`  Fetched ${results.length} ${type}(s)`)
  return results
}

// --- ID mapping ---
const idMap = new Map<string, string>() // bubbleId -> uuid

function mapId(bubbleId: string | undefined | null): string | null {
  if (!bubbleId) return null
  return idMap.get(bubbleId) ?? null
}

// --- Enum parsers ---

function parseRole(value?: string): 'aspirant' | 'recruiter' {
  if (!value) return 'aspirant'
  const v = value.toLowerCase()
  if (v.includes('recruiter') || v.includes('recruteur')) return 'recruiter'
  return 'aspirant'
}

function parseContract(value?: string): 'CDI' | 'CDD' | 'freelance' | 'interim' | 'stage' | null {
  if (!value) return null
  const v = value.toLowerCase()
  if (v.includes('cdi')) return 'CDI'
  if (v.includes('cdd')) return 'CDD'
  if (v.includes('freelance')) return 'freelance'
  if (v.includes('interim') || v.includes('intérim')) return 'interim'
  if (v.includes('stage')) return 'stage'
  return null
}

function parseJobState(value?: string): 'draft' | 'published' | 'filled' | 'archived' {
  if (!value) return 'draft'
  const v = value.toLowerCase()
  if (v.includes('published') || v.includes('publié')) return 'published'
  if (v.includes('filled') || v.includes('pourvu')) return 'filled'
  if (v.includes('archived') || v.includes('archivé')) return 'archived'
  return 'draft'
}

function parseLanguageLevel(value?: string): 'none' | 'basic' | 'intermediate' | 'fluent' | 'native' {
  if (!value) return 'none'
  const v = value.toLowerCase()
  if (v.includes('native') || v.includes('maternel') || v.includes('bilingue')) return 'native'
  if (v.includes('fluent') || v.includes('courant')) return 'fluent'
  if (v.includes('intermediate') || v.includes('intermédiaire')) return 'intermediate'
  if (v.includes('basic') || v.includes('basique') || v.includes('notion')) return 'basic'
  return 'none'
}

function parseSkillXp(value?: string): 'junior' | 'intermediate' | 'senior' | 'expert' {
  if (!value) return 'junior'
  const v = value.toLowerCase()
  if (v.includes('expert')) return 'expert'
  if (v.includes('senior') || v.includes('confirmé')) return 'senior'
  if (v.includes('intermediate') || v.includes('intermédiaire')) return 'intermediate'
  return 'junior'
}

function extractValues(raw: Record<string, unknown>, count: number): string[] {
  const values: string[] = []
  for (let i = 1; i <= count; i++) {
    const val = raw[`value_${i}`]
    if (typeof val === 'string') values.push(val)
  }
  return values
}

function extractAffirmations(raw: Record<string, unknown>): string[] {
  const values: string[] = []
  for (let i = 1; i <= 10; i++) {
    const val = raw[`affirmation_${i}`]
    if (typeof val === 'string') values.push(val)
  }
  return values
}

type LangKey = 'french' | 'english' | 'spanish' | 'german' | 'italian' | 'chinese' | 'other'
const LANG_KEYS: { key: LangKey; use: string; level: string }[] = [
  { key: 'french', use: 'use_french', level: 'level_french' },
  { key: 'english', use: 'use_english', level: 'level_english' },
  { key: 'spanish', use: 'use_spain', level: 'level_spain' },
  { key: 'german', use: 'use_german', level: 'level_german' },
  { key: 'italian', use: 'use_italian', level: 'level_italian' },
  { key: 'chinese', use: 'use_chinese', level: 'level_chinese' },
  { key: 'other', use: 'use_other', level: 'level_other' },
]

function parseDate(value?: string): Date | null {
  if (!value) return null
  const d = new Date(value)
  return isNaN(d.getTime()) ? null : d
}

// ============================================================
// PHASE 1: Export from Bubble
// ============================================================

async function exportFromBubble() {
  console.log('\n=== PHASE 1: Export from Bubble ===')

  const users = await bubbleGetAll<BubbleUser>('user')
  const organizations = await bubbleGetAll<BubbleOrganization>('organization')
  const jobs = await bubbleGetAll<BubbleJob>('job')
  const matches = await bubbleGetAll<BubbleMatch>('match')
  const appointments = await bubbleGetAll<BubbleAppointment>('appointment')
  const userSkills = await bubbleGetAll<BubbleUserSkill>('userskills')
  const userExperiences = await bubbleGetAll<BubbleUserExperience>('userexperiences')
  const jobSkills = await bubbleGetAll<BubbleJobSkill>('jobskills')

  const exported = { users, organizations, jobs, matches, appointments, userSkills, userExperiences, jobSkills }

  // Save checkpoint
  fs.writeFileSync('scripts/bubble-export.json', JSON.stringify(exported, null, 2))
  console.log('  Saved to scripts/bubble-export.json')

  return exported
}

// ============================================================
// PHASE 2-3: Transform & Load
// ============================================================

async function loadIntoPostgres(data: Awaited<ReturnType<typeof exportFromBubble>>) {
  console.log('\n=== PHASE 2-3: Transform & Load ===')

  // --- Organizations ---
  console.log('\nOrganizations...')
  for (const org of data.organizations) {
    const record = await prisma.organization.upsert({
      where: { bubbleId: org._id },
      update: { name: org.name ?? '' },
      create: {
        bubbleId: org._id,
        name: org.name ?? '',
        createdAt: parseDate(org['Created Date']) ?? new Date(),
      },
    })
    idMap.set(org._id, record.id)
  }
  console.log(`  ${data.organizations.length} organizations loaded`)

  // --- Users ---
  console.log('\nUsers...')
  for (const u of data.users) {
    const email = u.authentication?.email?.email ?? u.authentication?.Google?.email ?? ''
    if (!email) {
      console.log(`  SKIP user ${u._id} — no email`)
      continue
    }

    const contracts = (u.contracts ?? [])
      .map(parseContract)
      .filter((c): c is NonNullable<typeof c> => c !== null)

    const record = await prisma.user.upsert({
      where: { bubbleId: u._id },
      update: {},
      create: {
        bubbleId: u._id,
        email,
        googleId: u.authentication?.Google?.id,
        role: parseRole(u.role),
        firstName: u.first_name ?? '',
        name: u.name ?? '',
        phone: u.phone,
        internationalPhone: u.internaltional_phone_number,
        address: u.address ?? undefined,
        salaryRange: u.salary,
        dailyRate: u.daily_rate,
        resumeUrl: u.resume,
        availability: u.availablity,
        availabilityDate: parseDate(u.availability_date),
        priorNotice: u.prior_notice,
        isAvailableNow: u.is_available_now ?? false,
        isAvailableFromDate: u.is_available_from_date ?? false,
        isAvailablePriorNotice: u.is_available_prior_notice ?? false,
        isFullRemote: u.is_full_remote ?? false,
        isPartialRemote: u.is_partial_remote ?? false,
        isAnywhere: u.is_anywhere ?? false,
        isEta30Min: u.is_eta_30_min ?? false,
        isEta60Min: u.is_eta_60_min ?? false,
        partialRemoteEta: u.partial_remote_eta,
        isQcmValid: u.is_qcm_valid ?? false,
        isQcmChecked: u.is_qcm_checked ?? false,
        isQcmAvailabilityOk: u.is_qcm_availability_ok ?? false,
        isQcmContractsOk: u.is_qcm_contracts_ok ?? false,
        isQcmRemoteTravelTimeOk: u.is_qcm_remote_travel_time_ok ?? false,
        isQcmValuesOk: u.is_qcm_values_ok ?? false,
        isQcmPositionSectorInfo: u.is_qcm_position_sector_info ?? false,
        isQcmXpOk: u.is_qcm_xp_ok ?? false,
        isMatchingInProgress: u.is_matching_in_progress ?? false,
        isPhoneVerified: u.is_phone_verified ?? false,
        isEmailNotif: u.is_email_notif ?? false,
        isSmsNotif: u.is_sms_notif ?? false,
        contracts,
        managementXp: u.management_xp,
        likedXp: u.liked_xp,
        values: extractValues(u as unknown as Record<string, unknown>, 10),
        affirmations: extractAffirmations(u as unknown as Record<string, unknown>),
        noSectors: u.no_sectors ?? [],
        noPositions: u.no_positions ?? [],
        otherSectors: u.other_sectors ?? [],
        otherPositions: u.other_positions ?? [],
        googleCalendarRefreshToken: u.google_calendar_refresh_token,
        googleCalendarConnected: u.google_calendar_connected ?? false,
        googleCalendarEmail: u.google_calendar_email,
        organizationId: u.organization ? mapId(u.organization) : undefined,
        createdAt: parseDate(u['Created Date']) ?? new Date(),
      },
    })
    idMap.set(u._id, record.id)
  }
  console.log(`  ${data.users.length} users loaded`)

  // --- User Languages ---
  console.log('\nUser Languages...')
  let langCount = 0
  for (const u of data.users) {
    const userId = mapId(u._id)
    if (!userId) continue

    for (const lang of LANG_KEYS) {
      const isUsed = (u as Record<string, unknown>)[lang.use] as boolean | undefined
      const level = (u as Record<string, unknown>)[lang.level] as string | undefined
      if (isUsed || level) {
        await prisma.userLanguage.upsert({
          where: { userId_language: { userId, language: lang.key } },
          update: { isUsed: isUsed ?? false, level: parseLanguageLevel(level) },
          create: { userId, language: lang.key, isUsed: isUsed ?? false, level: parseLanguageLevel(level) },
        })
        langCount++
      }
    }
  }
  console.log(`  ${langCount} user languages loaded`)

  // --- User Skills ---
  console.log('\nUser Skills...')
  // Resolve user FK via the user's skills[] array field
  const userSkillOwnerMap = new Map<string, string>() // skillBubbleId -> userBubbleId
  for (const u of data.users) {
    for (const skillId of u.skills ?? []) {
      userSkillOwnerMap.set(skillId, u._id)
    }
  }

  for (const s of data.userSkills) {
    const userBubbleId = userSkillOwnerMap.get(s._id)
    const userId = userBubbleId ? mapId(userBubbleId) : null
    if (!userId) continue

    const record = await prisma.userSkill.upsert({
      where: { bubbleId: s._id },
      update: {},
      create: {
        bubbleId: s._id,
        userId,
        skill: s.skill ?? '',
        isDaily: s.is_daily ?? false,
        createdAt: parseDate(s['Created Date']) ?? new Date(),
      },
    })
    idMap.set(s._id, record.id)
  }
  console.log(`  ${data.userSkills.length} user skills loaded`)

  // --- User Experiences ---
  console.log('\nUser Experiences...')
  const userExpOwnerMap = new Map<string, string>()
  for (const u of data.users) {
    for (const expId of u.experiences ?? []) {
      userExpOwnerMap.set(expId, u._id)
    }
  }

  for (const e of data.userExperiences) {
    const userBubbleId = userExpOwnerMap.get(e._id)
    const userId = userBubbleId ? mapId(userBubbleId) : null
    if (!userId) continue

    const record = await prisma.userExperience.upsert({
      where: { bubbleId: e._id },
      update: {},
      create: {
        bubbleId: e._id,
        userId,
        position: e.position ?? '',
        positionId: e.position_p,
        sector: e.sector ?? '',
        sectorGroup: e.sector_group ?? '',
        isMore5YearsPosition: e.is_more_5_years_position ?? false,
        isMore5YearsSector: e.is_more_5_years_sector ?? false,
        isOpenInPosition: e.is_open_in_position ?? false,
        isOpenInSector: e.is_open_in_sector ?? false,
        createdAt: parseDate(e['Created Date']) ?? new Date(),
      },
    })
    idMap.set(e._id, record.id)
  }
  console.log(`  ${data.userExperiences.length} user experiences loaded`)

  // --- Jobs ---
  console.log('\nJobs...')
  for (const j of data.jobs) {
    const ownerId = mapId(j.owner)
    if (!ownerId) {
      console.log(`  SKIP job ${j._id} — owner ${j.owner} not found`)
      continue
    }

    const record = await prisma.job.upsert({
      where: { bubbleId: j._id },
      update: {},
      create: {
        bubbleId: j._id,
        ownerId,
        position: j.position ?? '',
        salary: j.salary,
        dailyRate: j.daily_rate,
        address: j.address ?? undefined,
        contract: parseContract(j.contract),
        state: parseJobState(j.state),
        isPublished: j.is_published ?? false,
        isFilled: j.is_filled ?? false,
        isFormOk: j.is_form_ok ?? false,
        isPrerequisiteOk: j.is_prerequisite_ok ?? false,
        isXpOk: j.is_xp_ok ?? false,
        isValuesOk: j.is_values_ok ?? false,
        isModalityOk: j.is_modality_ok ?? false,
        isContractSalaryOk: j.is_contract_salary_ok ?? false,
        isMatchingInProgress: j.is_matching_in_progress ?? false,
        isFullRemote: j.is_full_remote ?? false,
        isPartialRemote: j.is_partial_remote ?? false,
        isFullOnsite: j.is_full_onsite ?? false,
        isStartDateFlexible: j.is_start_date_flexible ?? false,
        startDate: parseDate(j.start_date),
        numberOfPositions: j.number_open_positions ?? 1,
        numberPersonToSee: j.number_person_to_see ?? 5,
        nbPositionFilled: j.nb_position_filled ?? 0,
        nbPositionFilledViaBemywork: j.nb_position_filled_via_bemywork ?? 0,
        percentageSkills: j.percentage_skills,
        companyType: j.company_type,
        calendlyLink: j.calendly_link,
        positionFamily: j.position_family,
        sector: j.sector,
        sectorGroup: j.sector_group,
        sectors: j.sectors ?? [],
        values: extractValues(j as unknown as Record<string, unknown>, 10),
        isXpPositionMore5YearsNeeded: j.is_xp_position_more_5_years_needed ?? false,
        isXpSectorMore5YearsNeeded: j.is_xp_sector_more_5_years_needed ?? false,
        isExecutive: j.is_executive ?? false,
        isDelegated: j.is_delegated ?? false,
        delegatedFromId: mapId(j.delegated_from),
        delegatedToId: mapId(j.delegated_to),
        isTransferred: j.is_transferred ?? false,
        transferredFromId: mapId(j.transferred_from),
        transferredToId: mapId(j.transferred_to),
        createdAt: parseDate(j['Created Date']) ?? new Date(),
      },
    })
    idMap.set(j._id, record.id)
  }
  console.log(`  ${data.jobs.length} jobs loaded`)

  // --- Job Languages ---
  console.log('\nJob Languages...')
  let jobLangCount = 0
  for (const j of data.jobs) {
    const jobId = mapId(j._id)
    if (!jobId) continue

    for (const lang of LANG_KEYS) {
      const isUsed = (j as Record<string, unknown>)[lang.use] as boolean | undefined
      const level = (j as Record<string, unknown>)[lang.level] as string | undefined
      if (isUsed || level) {
        await prisma.jobLanguage.upsert({
          where: { jobId_language: { jobId, language: lang.key } },
          update: { isUsed: isUsed ?? false, level: parseLanguageLevel(level) },
          create: { jobId, language: lang.key, isUsed: isUsed ?? false, level: parseLanguageLevel(level) },
        })
        jobLangCount++
      }
    }
  }
  console.log(`  ${jobLangCount} job languages loaded`)

  // --- Job Skills ---
  console.log('\nJob Skills...')
  for (const s of data.jobSkills) {
    const jobId = mapId(s.job)
    if (!jobId) continue

    const record = await prisma.jobSkill.upsert({
      where: { bubbleId: s._id },
      update: {},
      create: {
        bubbleId: s._id,
        jobId,
        skill: s.skill ?? '',
        xp: parseSkillXp(s.xp),
        createdAt: parseDate(s['Created Date']) ?? new Date(),
      },
    })
    idMap.set(s._id, record.id)
  }
  console.log(`  ${data.jobSkills.length} job skills loaded`)

  // --- Matches ---
  console.log('\nMatches...')
  let matchCount = 0
  for (const m of data.matches) {
    const aspirantId = mapId(m.aspirant)
    const jobId = mapId(m.job)
    if (!aspirantId || !jobId) continue

    await prisma.match.upsert({
      where: { bubbleId: m._id },
      update: {},
      create: {
        bubbleId: m._id,
        aspirantId,
        jobId,
        createdAt: parseDate(m['Created Date']) ?? new Date(),
      },
    })
    matchCount++
  }
  console.log(`  ${matchCount} matches loaded`)

  // --- Appointments ---
  console.log('\nAppointments...')
  let apptCount = 0
  for (const a of data.appointments) {
    const aspirantId = mapId(a.aspirant)
    const recruiterId = mapId(a.recruiter)
    const jobId = mapId(a.job)
    if (!aspirantId || !recruiterId || !jobId) continue

    await prisma.appointment.upsert({
      where: { bubbleId: a._id },
      update: {},
      create: {
        bubbleId: a._id,
        aspirantId,
        recruiterId,
        jobId,
        calendlyUri: a.calendly_uri,
        startTime: parseDate(a.start_time),
        timezone: a.start_time_timezone,
        status: a.status,
        joinUrl: a.join_url,
        locationType: a.location_type,
        locationStatus: a.location_status,
        location: a.location,
        cancelUrl: a.cancel_url,
        rescheduleUrl: a.reschedule_url,
        googleEventId: a.google_event_id,
        googleMeetUrl: a.google_meet_url,
        duration: a.duration,
        createdAt: parseDate(a['Created Date']) ?? new Date(),
      },
    })
    apptCount++
  }
  console.log(`  ${apptCount} appointments loaded`)
}

// ============================================================
// PHASE 4: Verify
// ============================================================

async function verify() {
  console.log('\n=== PHASE 4: Verify ===')

  const counts = {
    users: await prisma.user.count(),
    organizations: await prisma.organization.count(),
    jobs: await prisma.job.count(),
    matches: await prisma.match.count(),
    appointments: await prisma.appointment.count(),
    userSkills: await prisma.userSkill.count(),
    userExperiences: await prisma.userExperience.count(),
    userLanguages: await prisma.userLanguage.count(),
    jobSkills: await prisma.jobSkill.count(),
    jobLanguages: await prisma.jobLanguage.count(),
  }

  console.log('\nRecord counts:')
  for (const [table, count] of Object.entries(counts)) {
    console.log(`  ${table}: ${count}`)
  }

  // Spot check
  const user = await prisma.user.findFirst({
    where: { email: 'axeljacquin@gmail.com' },
    include: { languages: true, skills: true, experiences: true },
  })
  if (user) {
    console.log(`\nSpot check — ${user.email}:`)
    console.log(`  id: ${user.id}`)
    console.log(`  bubbleId: ${user.bubbleId}`)
    console.log(`  role: ${user.role}`)
    console.log(`  isQcmValid: ${user.isQcmValid}`)
    console.log(`  languages: ${user.languages.length}`)
    console.log(`  skills: ${user.skills.length}`)
    console.log(`  experiences: ${user.experiences.length}`)
    console.log(`  values: [${user.values.join(', ')}]`)
  }
}

// ============================================================
// Main
// ============================================================

async function main() {
  console.log('🚀 Migration Bubble → PostgreSQL')
  console.log('================================')

  const data = await exportFromBubble()
  await loadIntoPostgres(data)
  await verify()

  console.log('\n✅ Migration complete!')
}

main()
  .catch((e) => {
    console.error('❌ Migration failed:', e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
