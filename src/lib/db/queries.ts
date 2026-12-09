import { isScanLane } from "../scan-lanes";
import { cleanupCandidateReason } from "../jobs/job-protection";
import { presentAdzunaLinks } from "../jobs/adzuna-links";
import { randomUUID } from "node:crypto";
import { activeApplicationStatuses, suppressesRepost } from "../applications/status";
import { isFollowUpDue, todayIso } from "../applications/follow-up";
import { resolveEffectiveKeywordSignals, toKeywordPhrases } from "../evaluation/effective-keywords";
import { coerceResumeBaseToLane } from "../evaluation/resume-lane-picker";
import { UNASSESSED_LEGITIMACY } from "../evaluation/legitimacy";
import { cleanLocationList, normalizePreferredLocations } from "../profile/locations";
import type { ScanRunErrorEntry } from "../scan-error-category";
import { getDatabase } from "./client";
import { freshnessLabelFor } from "../scanner/freshness";
import { SCAN_YIELD_SAMPLE_PER_LANE, type ScanYieldRun } from "../scanner/scan-yield";
import {
  browserBoardSourceLabel,
  scanTypeToBrowserBoardSource,
  type BrowserBoardScanType,
} from "../scanner/browser-board-sources";
import { filterFreshScanMatches } from "../jobs/fresh-match-dedupe";
import { APPLIED_JOB_STATUSES, type CompanyJobStats } from "../jobs/company-link";
import { GAP_EVIDENCE_TAG, gapEvidenceId } from "../gaps/evidence-id";
import { followUpQuestionsFromJson } from "../gaps/gap-answer-assessor";
import { maskApiKey, resolveMaskedKey } from "../ai/masked-key";
import { fingerprintsFor, normalizeEmail, normalizeLinkedInUrl } from "../contacts/identity";
import { computeNextScanAt, normalizeScanIntervalHours } from "../scanner/scan-interval";
import type {
  ApplicationPreparationInput,
  ApplicationPreparationRecord,
  ApplicationRequirement,
  ContactInput,
  ContactRecord,
  ContactRole,
  ContactStatus,
  ExternalIntegrationRecord,
  JobContact,
  JobContactLinkRecord,
  OutreachChannel,
  OutreachMessageInput,
  OutreachMessageRecord,
  OutreachMessageStatus,
  IntegrationConnectionStatus,
  IntegrationProvider,
  CompensationResearchStatus,
  CompensationSource,
  EvidenceMapEntry,
  MarketCompensation,
  PostedCompensation,
  FastEvaluationModelOutput,
  FitComponents,
  HardBlocker,
  RequirementSummary,
  AIProviderName,
  AIProviderStatusRecord,
  AIPromptId,
  AIPromptOverrideRecord,
  AISettingsRecord,
  AISettingsUpdateInput,
  ActivityRecord,
  ApplicationAnswerDraftInput,
  ApplicationAnswerDraftRecord,
  ApplicationNoteInput,
  ApplicationNoteKind,
  ApplicationNoteRecord,
  ApplicationRecord,
  ApplicationStatus,
  ApplicationStatusUpdateInput,
  CompanyResearchInput,
  CompanyResearchRecord,
  DashboardMetric,
  EvaluationCorrectionInput,
  EvaluationFeedbackRecord,
  EvaluationRecord,
  FunnelStage,
  GeneratedDocumentInput,
  GeneratedDocumentRecord,
  GenerationStageTiming,
  JobEvaluationResultInput,
  JobKeywordSignal,
  JobRecord,
  JsonValue,
  InterviewQuestionInput,
  InterviewQuestionRecord,
  OutreachDraftInput,
  OutreachDraftRecord,
  ProfileUpdateInput,
  ResumeBuilderSection,
  ResumeBuilderVersionRecord,
  ResumeBuilderVersionStatus,
  ResumeRecord,
  RoleDirectionRecord,
  RoleDirectionUpdateInput,
  ScannedJobInput,
  ScanRunRecord,
  SkillRecord,
  SourceCheckResultEntry,
  SourceCheckRunRecord,
  SourceLastScanError,
  SourceRecheckRecord,
  StoryInput,
  StoryRecord,
  StructuredStory,
  UserProfileRecord,
  WorkMode,
  WritingStyleRecord,
  JobGapResponseRecord,
  JobGapResponseInput,
  ProfileSupplementRecord,
  ProfileSupplementInput,
  GapEvidenceCounts,
  GapEvidenceEntry,
  GapEvidenceStatus,
  ResolvedGapResponse,
  ActionQueueData,
  FreshnessWindowHours,
  ScanScheduleRecord,
  ScanTrigger,
  PendingEmailJobCandidate,
  ConsolidationCanonical,
  ConsolidationPayload,
  ConsolidationRunRecord,
  EvaluationSuggestionDigest,
  PendingEmailJobCandidateInput,
  PracticeAttemptRecord,
  QuestionPracticeRecord,
  TaxonomyActivityRecord,
  TaxonomyAliasRecord,
  TaxonomyCandidateRecord,
  TaxonomyConceptInput,
  TaxonomyConceptRecord,
  StoryKind,
  StoryQualityStatus
} from "./types";

const parseJson = <T>(value: string | null | undefined, fallback?: T): T => {
  if (value == null || value === "") return (fallback ?? null) as T;
  try {
    return JSON.parse(value) as T;
  } catch {
    console.warn("[db] corrupt JSON column, returning fallback:", value.slice(0, 80));
    return (fallback ?? null) as T;
  }
};

const WORK_MODE_VALUES = new Set<WorkMode>(["remote", "hybrid", "onsite"]);

/** Application statuses eligible for interview-prep story assignment (manual or auto). */
const ELIGIBLE_ASSIGNMENT_STATUSES = new Set(["Applied", "Recruiter responded", "Interviewing"]);

type ProfileRow = {
  id: string;
  name: string;
  location: string;
  portfolio: string;
  current_search_goal: string;
  urgency: string;
  direction: string;
  desired_industries_json: string;
  compensation_needs: string;
  work_preferences_json: string;
  work_modes_json: string;
  deal_breakers_json: string;
  career_intent: string;
  career_change_interest: string;
  confidence_level: string;
  constraints_json: string;
  target_roles_json: string;
  strongest_skills_json: string;
  skills_to_use_more_json: string;
  skills_to_use_less_json: string;
  preferred_locations_json: string;
  remote_locations_json: string;
  remote_preference: string;
};

type JobRow = {
  id: string;
  company: string;
  title: string;
  url: string;
  source_url: string;
  original_posting_url: string;
  original_posting_key: string;
  source: string;
  location: string;
  remote_type: string;
  date_posted: string | null;
  first_seen_date: string;
  freshness_label: string;
  raw_description: string;
  parsed_description: string;
  status: string;
  fit_score: number;
  role_archetype: string;
  recommendation: string;
  summary: string;
  why_it_matches: string;
  main_concern: string;
  recommended_resume: string;
  salary_notes: string;
  requirement_match_json: string;
  resume_evidence_json: string;
  gaps_json: string;
  red_flags_json: string;
  created_at: string;
  user_activity_at: string;
  liveness_reason: string;
  liveness_evidence_url: string;
  cleanup_archive_reason: string;
  liveness_status: string;
  liveness_checked_at: string;
  scope_status: string;
  review_status: string;
  posting_resolution_status: string;
  posting_search_query: string;
  archived: number;
  is_duplicate: number;
  duplicate_of: string | null;
};

type ScanRunRow = {
  id: string;
  status: "completed" | "completed_with_errors" | "failed";
  started_at: string;
  completed_at: string | null;
  companies_scanned: number;
  skipped_companies: number;
  total_jobs_found: number;
  filtered_count: number;
  duplicate_count: number;
  new_jobs_count: number;
  errors_json: string;
  scan_type: string;
  trigger?: string;
  freshness_window_hours?: number;
  fresh_count?: number;
  unknown_date_count?: number;
  stale_filtered_count?: number;
  repost_count?: number;
};

type ResumeBuilderVersionRow = {
  id: string;
  resume_id: string;
  status: string;
  sections_json: string;
  source_hash: string;
  created_at: string;
  updated_at: string;
  approved_at: string | null;
};

type EvaluationRow = {
  id: string;
  job_id: string;
  fit_score: number;
  score_label: string;
  role_archetype: string;
  summary: string;
  strengths_json: string;
  gaps_json: string;
  red_flags_json: string;
  recommendation: string;
  resume_base_recommendation: string;
  requirement_match_json: string;
  resume_evidence_json: string;
  sections_json: string;
  legitimacy_label: string;
  keywords_json: string;
  keyword_signals_json: string;
  user_correction_json: string;
  provider_used: string;
  model_used: string;
  tokens_used: number;
  generation_ms: number;
  evaluation_version: string;
  seniority: string;
  domain: string;
  direction_alignment: string;
  confidence_label: string;
  fit_components_json: string;
  hard_blockers_json: string;
  requirements_summary_json: string;
  jd_hash: string;
  model_output_json: string;
  completeness_warnings_json: string;
  created_at: string;
};

type GeneratedDocumentRow = {
  id: string;
  jobId: string;
  company: string;
  role: string;
  documentType: string;
  title: string;
  content: string;
  pdfUrl: string;
  htmlUrl: string;
  baseResume: string;
  generatedDate: string;
  status: string;
  tailoringSummary: string;
  keywordCoverage: number;
  tailoringPlanJson: string;
  draftJson: string;
  baseResumeId: string;
  tailoringStatus: string;
  evidenceAuditJson: string;
  fallbackReason: string;
  generationMs: number | null;
  providerUsed: string | null;
  modelUsed: string | null;
  generationStagesJson: string | null;
};

type ApplicationAnswerDraftRow = {
  id: string;
  job_id: string;
  question: string;
  answer: string;
  source: string;
  sort_order: number;
  provider_used: string;
  model_used: string;
  updated_at: string;
};

export function getUserProfile(): UserProfileRecord {
  const row = getDatabase().prepare("select * from user_profile order by created_at asc limit 1").get() as ProfileRow;
  const savedWorkModes = parseJson<string[]>(row.work_modes_json ?? "[]", []);

  return {
    id: row.id,
    name: row.name,
    location: row.location,
    portfolio: row.portfolio,
    currentSearchGoal: row.current_search_goal,
    urgency: row.urgency,
    direction: row.direction,
    desiredIndustries: parseJson<string[]>(row.desired_industries_json),
    compensationNeeds: row.compensation_needs,
    workPreferences: parseJson<string[]>(row.work_preferences_json),
    workModes: normalizeWorkModes(savedWorkModes, parseJson<string[]>(row.work_preferences_json), row.remote_preference),
    hasExplicitWorkModes: getExplicitWorkModes(savedWorkModes).length > 0,
    dealBreakers: parseJson<string[]>(row.deal_breakers_json),
    careerIntent: row.career_intent,
    careerChangeInterest: row.career_change_interest,
    confidenceLevel: row.confidence_level,
    constraints: parseJson<string[]>(row.constraints_json),
    targetRoles: parseJson<string[]>(row.target_roles_json),
    strongestSkills: parseJson<string[]>(row.strongest_skills_json),
    skillsToUseMore: parseJson<string[]>(row.skills_to_use_more_json),
    skillsToUseLess: parseJson<string[]>(row.skills_to_use_less_json),
    preferredLocations: normalizePreferredLocations(parseJson<string[]>(row.preferred_locations_json ?? "[]")),
    // Deliberately not normalizePreferredLocations: that repairs legacy values
    // split into parts by joining adjacent comma-less entries, which would merge
    // "United States" + "Canada" into one bogus region. Bare country names are
    // the normal case here, and this column is new enough to have no legacy rows.
    remoteLocations: cleanLocationList(parseJson<string[]>(row.remote_locations_json ?? "[]")),
    remotePreference: (row.remote_preference ?? "all") as UserProfileRecord["remotePreference"]
  };
}

export function getSkills(): SkillRecord[] {
  return getDatabase()
    .prepare(
      `select
        id,
        skill_name as skillName,
        skill_category as skillCategory,
        evidence_source as evidenceSource,
        strength_level as strengthLevel,
        market_relevance as marketRelevance,
        user_interest_level as userInterestLevel,
        use_preference as usePreference
      from skill_inventory
      order by skill_name`
    )
    .all() as SkillRecord[];
}

export function saveSkills(skills: SkillRecord[]) {
  const db = getDatabase();
  const insert = db.prepare(
    `insert or replace into skill_inventory
      (id, user_profile_id, skill_name, skill_category, evidence_source, strength_level, market_relevance, user_interest_level, use_preference)
     values
      (@id, 'pavel', @skillName, @skillCategory, @evidenceSource, @strengthLevel, @marketRelevance, @userInterestLevel, @usePreference)`
  );
  const run = db.transaction(() => {
    db.prepare("delete from skill_inventory where user_profile_id = 'pavel'").run();
    for (const skill of skills) insert.run(skill);
  });
  run();
  logActivity("profile", "pavel", `Skill inventory replaced: ${skills.length} skills`, { count: skills.length });
}

export function getRoleDirections(): RoleDirectionRecord[] {
  const rows = getDatabase()
    .prepare(
      `select
        id,
        role_family,
        fit_level,
        score,
        rationale,
        gaps_json,
        recommendation_type
      from role_directions
      order by score desc`
    )
    .all() as Array<{
    id: string;
    role_family: string;
    fit_level: string;
    score: number;
    rationale: string;
    gaps_json: string;
    recommendation_type: string;
  }>;

  return rows.map((row) => ({
    id: row.id,
    roleFamily: row.role_family,
    fitLevel: row.fit_level,
    score: row.score,
    rationale: row.rationale,
    gaps: parseJson<string[]>(row.gaps_json),
    recommendationType: row.recommendation_type
  }));
}


const activityBackfilled = new WeakSet<object>();
/** Migration data backfill stays inside the application's data boundary. */
export function backfillJobActivityProtection() {
  const db = getDatabase();
  if (activityBackfilled.has(db)) return;
  db.transaction(() => {
    // The first cleanup backfill mistook automatic private-page imports for user
    // resolution. Only undo markers written by that migration, when the import
    // and resolution events identify the same operation. Recorded user work is
    // re-protected by the backfill below in this same transaction.
    //
    // That backfill runs on the first job read after the migration, so its marker is
    // `current_timestamp` a moment after the migration's `applied_at`. Both have
    // one-second resolution and need not land in the same second, so match a short
    // window rather than an exact value: an exact match silently undoes nothing when
    // the first read happens a second later. The window cannot catch real user work —
    // nobody acts on a job in the seconds between migrating and first render, and the
    // statement below re-protects anything with recorded evidence regardless.
    db.prepare(`update jobs set user_activity_at = ''
      where source = 'private-page-scan' and status = 'Found' and archived = 0
        and user_activity_at >= (select applied_at from schema_migrations where id = '0069_untouched_job_cleanup')
        and user_activity_at <= (select datetime(applied_at, '+60 seconds') from schema_migrations where id = '0069_untouched_job_cleanup')
        and exists (select 1 from activity_log resolution
          join activity_log imported on imported.entity_id = resolution.entity_id
            and imported.timestamp = resolution.timestamp
            and imported.entity_type = 'private-page-scan'
            and imported.action = 'Imported from private 24h page scan'
          where resolution.entity_type = 'job' and resolution.entity_id = jobs.id
            and resolution.action = 'Job posting resolution updated')`).run();
    db.prepare(`update jobs set user_activity_at = current_timestamp
    where user_activity_at = '' and (
      source = 'manual' or status <> 'Found'
      or exists (select 1 from activity_log a where a.entity_id = jobs.id and (
        (a.entity_type = 'job' and (a.action in ('Job details updated manually',
          'Job posting resolution updated', 'Job archived', 'Job unarchived', 'Job skipped and archived',
          'Application preparation saved') or a.action like 'Job evaluated:%')
          and not (a.action = 'Job posting resolution updated' and exists (
            select 1 from activity_log imported where imported.entity_type = 'private-page-scan'
              and imported.entity_id = a.entity_id and imported.timestamp = a.timestamp
              and imported.action = 'Imported from private 24h page scan')))
        or a.entity_type in ('application', 'application_answers', 'company_research', 'outreach', 'gap_response')))
      or exists (select 1 from evaluations e where e.job_id = jobs.id)
      or exists (select 1 from applications a where a.job_id = jobs.id)
      or exists (select 1 from generated_documents d where d.job_id = jobs.id)
      or exists (select 1 from evaluation_feedback f where f.job_id = jobs.id)
      or exists (select 1 from application_answer_drafts d where d.job_id = jobs.id)
      or exists (select 1 from application_notes n where n.job_id = jobs.id)
      or exists (select 1 from application_preparation p where p.job_id = jobs.id)
      or exists (select 1 from company_research r where r.job_id = jobs.id)
      or exists (select 1 from outreach_drafts d where d.job_id = jobs.id)
      or exists (select 1 from job_gap_responses r where r.job_id = jobs.id)
      or exists (select 1 from job_contact_links l where l.job_id = jobs.id)
      or exists (select 1 from story_job_links l where l.job_id = jobs.id and l.source = 'manual')
    )`).run();
  }).immediate();
  activityBackfilled.add(db);
}

export function markJobUserActivity(id: string) {
  backfillJobActivityProtection();
  getDatabase().prepare("update jobs set user_activity_at = current_timestamp where id = ? and user_activity_at = ''").run(id);
}

/** Re-read evidence and protection under one write transaction; never trust preview IDs alone. */
export function archiveCleanupCandidates(ids: string[]) {
  backfillJobActivityProtection();
  return getDatabase().transaction(() => {
    const archivedIds: string[] = [];
    const skipped: Array<{ id: string; reason: string }> = [];
    for (const id of new Set(ids)) {
      const job = getJobById(id);
      const reason = job && cleanupCandidateReason(job);
      if (!job || !reason) {
        skipped.push({ id, reason: "No longer eligible: protected, recently saved, already archived, or no qualifying verification." });
        continue;
      }
      getDatabase().prepare("update jobs set archived = 1, cleanup_archive_reason = ?, updated_at = current_timestamp where id = ?").run(reason, id);
      logActivity("job", id, "Cleanup archived", { reason, checkedAt: job.livenessCheckedAt, evidenceUrl: job.livenessEvidenceUrl });
      archivedIds.push(id);
    }
    return { archivedIds, archived: archivedIds.length, skipped };
  }).immediate();
}

export function getJobs(): JobRecord[] {
  backfillJobActivityProtection();
  const rows = getDatabase().prepare("select * from jobs where archived = 0 order by fit_score desc, first_seen_date desc").all() as JobRow[];
  return rows.map(mapJob);
}

export function getArchivedJobs(): JobRecord[] {
  const rows = getDatabase().prepare("select * from jobs where archived = 1 order by liveness_checked_at desc, first_seen_date desc").all() as JobRow[];
  return rows.map(mapJob);
}

export function archiveJob(id: string) {
  markJobUserActivity(id);
  getDatabase().prepare("update jobs set archived = 1, updated_at = current_timestamp where id = @id").run({ id });
  logActivity("job", id, "Job archived", {});
}

export function unarchiveJob(id: string) {
  markJobUserActivity(id);
  getDatabase().prepare("update jobs set archived = 0, updated_at = current_timestamp where id = @id").run({ id });
  logActivity("job", id, "Job unarchived", {});
}

export function updateJobStatus(id: string, status: string) {
  markJobUserActivity(id);
  if (status === "Skipped") {
    // Skipped jobs are auto-archived so they leave the active pipeline immediately.
    getDatabase()
      .prepare("update jobs set status = @status, archived = 1, updated_at = current_timestamp where id = @id")
      .run({ id, status });
    logActivity("job", id, "Job skipped and archived", {});
  } else {
    getDatabase().prepare("update jobs set status = @status where id = @id").run({ id, status });
  }
}

/**
 * A job joins the review queue for a short or missing description
 * (REVIEW_MIN_DESCRIPTION_CHARS) or an unresolved board-only posting. Saving a
 * real description answers the first reason, so it clears the flag — unless the
 * posting itself still needs resolving, which only Find posting can answer.
 */
export const REVIEW_MIN_DESCRIPTION_CHARS = 100;
const CLEAR_REVIEW_ON_DESCRIPTION = `review_status = case
  when length(trim(@rawDescription)) >= ${REVIEW_MIN_DESCRIPTION_CHARS}
   and coalesce(posting_resolution_status, '') <> 'needs_resolution'
  then 'none' else review_status end`;

export function saveJobDescription(id: string, rawDescription: string) {
  getDatabase()
    .prepare(
      `update jobs set raw_description = @rawDescription, parsed_description = @rawDescription,
        ${CLEAR_REVIEW_ON_DESCRIPTION} where id = @id`
    )
    .run({ id, rawDescription });
}

export function updateJobPostingResolution(
  id: string,
  fields: {
    url?: string;
    sourceUrl?: string;
    originalPostingUrl?: string;
    originalPostingKey?: string;
    rawDescription?: string;
    postingResolutionStatus?: "resolved" | "needs_resolution";
    reviewStatus?: "none" | "pending_review";
    userInitiated?: boolean;
  }
) {
  if (fields.userInitiated) markJobUserActivity(id);
  const sets: string[] = ["updated_at = current_timestamp"];
  const params: Record<string, string> = { id };
  if (fields.url !== undefined) { sets.push("url = @url"); params.url = fields.url; }
  if (fields.sourceUrl !== undefined) { sets.push("source_url = @sourceUrl"); params.sourceUrl = fields.sourceUrl; }
  if (fields.originalPostingUrl !== undefined) { sets.push("original_posting_url = @originalPostingUrl"); params.originalPostingUrl = fields.originalPostingUrl; }
  if (fields.originalPostingKey !== undefined) { sets.push("original_posting_key = @originalPostingKey"); params.originalPostingKey = fields.originalPostingKey; }
  if (fields.rawDescription !== undefined) {
    sets.push("raw_description = @rawDescription, parsed_description = @rawDescription");
    params.rawDescription = fields.rawDescription;
  }
  if (fields.postingResolutionStatus !== undefined) {
    sets.push("posting_resolution_status = @postingResolutionStatus");
    params.postingResolutionStatus = fields.postingResolutionStatus;
  }
  if (fields.reviewStatus !== undefined) {
    sets.push("review_status = @reviewStatus");
    params.reviewStatus = fields.reviewStatus;
  }
  getDatabase().prepare(`update jobs set ${sets.join(", ")} where id = @id`).run(params);
  logActivity("job", id, fields.userInitiated ? "Job posting resolution updated" : "Automatic posting resolution updated", {
    postingResolutionStatus: fields.postingResolutionStatus,
    hasUrl: Boolean(fields.url),
    hasDescription: Boolean(fields.rawDescription),
  });
}

export function updateJobDetails(
  id: string,
  fields: { title?: string; company?: string; url?: string; rawDescription?: string }
) {
  const sets: string[] = ["updated_at = current_timestamp"];
  const params: Record<string, string> = { id };
  if (fields.title !== undefined) { sets.push("title = @title"); params.title = fields.title; }
  if (fields.company !== undefined) { sets.push("company = @company"); params.company = fields.company; }
  if (fields.url !== undefined) { sets.push("url = @url"); params.url = fields.url; }
  if (fields.rawDescription !== undefined) {
    sets.push("raw_description = @rawDescription, parsed_description = @rawDescription", CLEAR_REVIEW_ON_DESCRIPTION);
    params.rawDescription = fields.rawDescription;
  }
  getDatabase().prepare(`update jobs set ${sets.join(", ")} where id = @id`).run(params);
  logActivity("job", id, "Job details updated manually", {});
}

export function updateJobRecommendedResume(id: string, resumeName: string) {
  markJobUserActivity(id);
  getDatabase().prepare("update jobs set recommended_resume = @resumeName where id = @id").run({ id, resumeName });
}

export function updateResumeName(id: string, name: string) {
  getDatabase().prepare("update resumes set name = @name where id = @id").run({ id, name });
}

export function updateResumeSource(id: string, sourceFile: string, extractedText: string, wordCount: number) {
  getDatabase()
    .prepare("update resumes set source_file = @sourceFile, extracted_text = @extractedText, word_count = @wordCount, extracted_at = datetime('now') where id = @id")
    .run({ id, sourceFile, extractedText, wordCount });
}

export function deleteResumeLane(id: string) {
  getDatabase().prepare("delete from resumes where id = @id").run({ id });
}

export function createResumeLane(name: string): string {
  const id = crypto.randomUUID();
  getDatabase()
    .prepare(
      "insert into resumes (id, name, source_file, status, active_status) values (@id, @name, '', 'active', 1)"
    )
    .run({ id, name });
  return id;
}

export function getJobById(id: string): JobRecord | undefined {
  backfillJobActivityProtection();
  const row = getDatabase().prepare("select * from jobs where id = ?").get(id) as JobRow | undefined;
  return row ? mapJob(row) : undefined;
}

/**
 * How many active jobs the user tracks at one company, and how many of those they
 * have applied to. Counted over non-archived jobs only, so the numbers match what
 * the Jobs list actually shows when it is filtered to that company.
 */
export function getCompanyJobStats(company: string): CompanyJobStats {
  const name = company.trim();
  if (!name) return { total: 0, applied: 0 };
  const placeholders = APPLIED_JOB_STATUSES.map(() => "?").join(", ");
  const row = getDatabase()
    .prepare(
      `select
        count(*) as total,
        sum(case when status in (${placeholders}) then 1 else 0 end) as applied
      from jobs
      where archived = 0 and company = ?`
    )
    .get(...APPLIED_JOB_STATUSES, name) as { total: number; applied: number | null };
  return { total: row?.total ?? 0, applied: row?.applied ?? 0 };
}

export function getJobByUrl(url: string): JobRecord | undefined {
  const row = getDatabase().prepare("select * from jobs where url = ?").get(url) as JobRow | undefined;
  return row ? mapJob(row) : undefined;
}

/**
 * Another job whose URL is the same posting as `url`, treating a trailing slash
 * as insignificant (`…/jobs/123` and `…/jobs/123/` are one posting). Used to
 * refuse a manual URL edit that would duplicate a job the user already has.
 */
export function findOtherJobWithSameUrl(url: string, excludeId: string): JobRecord | undefined {
  const bare = url.replace(/\/+$/, "");
  if (!bare) return undefined;
  const row = getDatabase()
    .prepare("select * from jobs where url in (?, ?) and id != ? limit 1")
    .get(bare, `${bare}/`, excludeId) as JobRow | undefined;
  return row ? mapJob(row) : undefined;
}

export function getEvaluationByJobId(jobId: string): EvaluationRecord | undefined {
  const row = getDatabase()
    .prepare("select * from evaluations where job_id = ? order by created_at desc limit 1")
    .get(jobId) as EvaluationRow | undefined;

  return row ? mapEvaluation(row) : undefined;
}

export function getAllEvaluations(): EvaluationRecord[] {
  const rows = getDatabase()
    .prepare("select * from evaluations order by created_at desc")
    .all() as EvaluationRow[];
  return rows.map(mapEvaluation);
}

export function getEvaluationFeedback(limit = 5): EvaluationFeedbackRecord[] {
  return getDatabase()
    .prepare(
      `select
        evaluation_feedback.id,
        evaluation_feedback.job_id as jobId,
        coalesce(jobs.company, 'Unknown company') as company,
        coalesce(jobs.title, evaluation_feedback.job_id) as title,
        evaluation_feedback.role_archetype as roleArchetype,
        evaluation_feedback.corrected_score as correctedScore,
        evaluation_feedback.corrected_recommendation as correctedRecommendation,
        evaluation_feedback.correction_note as correctionNote,
        evaluation_feedback.created_at as createdAt
      from evaluation_feedback
      left join jobs on jobs.id = evaluation_feedback.job_id
      order by evaluation_feedback.created_at desc
      limit ?`
    )
    .all(limit) as EvaluationFeedbackRecord[];
}

export function getLatestScanRun(): ScanRunRecord | undefined {
  const row = getDatabase()
    .prepare("select * from scan_runs order by started_at desc limit 1")
    .get() as ScanRunRow | undefined;

  return row ? mapScanRun(row) : undefined;
}

/**
 * The most recent whole-list source check (Settings → Scanning → Validate all).
 *
 * Reads `source_check_runs`, not `scan_runs`. An earlier version read the newest
 * CareerOps run instead, which was wrong twice over: the CareerOps lane runs on
 * the scan schedule every few hours, so the answer was always "today" and could
 * never show staleness; and a single-source check persists a CareerOps run of its
 * own, so checking one board claimed the whole list had been checked.
 */
export function getLatestSourceCheckRun(): SourceCheckRunRecord | undefined {
  const row = getDatabase()
    .prepare(
      `select id, started_at, completed_at, sources_checked,
              valid_count, dead_count, unknown_count, results_json
       from source_check_runs
       order by started_at desc, rowid desc
       limit 1`
    )
    .get() as
    | {
        id: string;
        started_at: string;
        completed_at: string;
        sources_checked: number;
        valid_count: number;
        dead_count: number;
        unknown_count: number;
        results_json: string;
      }
    | undefined;

  if (!row) return undefined;

  return {
    id: row.id,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    sourcesChecked: row.sources_checked,
    validCount: row.valid_count,
    deadCount: row.dead_count,
    unknownCount: row.unknown_count,
    results: parseSourceCheckResults(row.results_json),
  };
}

/** Timestamp only for consumers that need the latest full-list validation time. */
export function getLastSourceCheckAt(): string | undefined {
  return getLatestSourceCheckRun()?.completedAt;
}

/**
 * Records a completed check. Verdict counts are derived here rather than taken
 * from the caller so the stored totals can never disagree with the stored results.
 */
export function recordSourceCheckRun(input: {
  startedAt: string;
  completedAt?: string;
  results: SourceCheckResultEntry[];
}): SourceCheckRunRecord {
  const run: SourceCheckRunRecord = {
    id: `source-check-${randomUUID()}`,
    startedAt: input.startedAt,
    completedAt: input.completedAt ?? new Date().toISOString(),
    sourcesChecked: input.results.length,
    validCount: input.results.filter((r) => r.status === "valid").length,
    deadCount: input.results.filter((r) => r.status === "dead").length,
    unknownCount: input.results.filter((r) => r.status === "unknown").length,
    results: input.results,
  };

  getDatabase()
    .prepare(
      `insert into source_check_runs
         (id, started_at, completed_at, sources_checked,
          valid_count, dead_count, unknown_count, results_json)
       values (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      run.id,
      run.startedAt,
      run.completedAt,
      run.sourcesChecked,
      run.validCount,
      run.deadCount,
      run.unknownCount,
      JSON.stringify(run.results)
    );

  return run;
}

/** A malformed blob costs the table its pre-filled column, never the whole page. */
function parseSourceCheckResults(json: string): SourceCheckResultEntry[] {
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? (parsed as SourceCheckResultEntry[]) : [];
  } catch {
    return [];
  }
}

/**
 * Recent runs reduced to the fields zero-yield detection needs.
 *
 * Pulls a window per scan type rather than a flat `limit`, so a high-frequency
 * lane (careerops) cannot crowd a low-frequency one out of the sample.
 */
export function getRecentScanYieldRuns(perScanType = SCAN_YIELD_SAMPLE_PER_LANE): ScanYieldRun[] {
  const rows = getDatabase()
    .prepare(
      `select scan_type, started_at, companies_scanned, total_jobs_found
       from (
         select
           scan_type,
           started_at,
           companies_scanned,
           total_jobs_found,
           row_number() over (partition by scan_type order by started_at desc) as rn
         from scan_runs
       )
       where rn <= ?
       order by started_at desc`
    )
    .all(perScanType) as Array<{
      scan_type: string;
      started_at: string;
      companies_scanned: number;
      total_jobs_found: number;
    }>;

  return rows.map((row) => ({
    scanType: row.scan_type,
    startedAt: row.started_at,
    companiesScanned: row.companies_scanned,
    totalJobsFound: row.total_jobs_found,
  }));
}

export function getScanSchedule(): ScanScheduleRecord {
  const row = getDatabase()
    .prepare("select * from scan_schedule where id = 'singleton'")
    .get() as {
      enabled: number;
      interval_hours: number;
      freshness_window_hours: number;
      last_run_at: string | null;
      next_run_at: string | null;
      running_since: string | null;
    };
  return {
    enabled: row.enabled === 1,
    intervalHours: normalizeScanIntervalHours(row.interval_hours),
    freshnessWindowHours: row.freshness_window_hours as FreshnessWindowHours,
    lastRunAt: row.last_run_at,
    nextRunAt: row.next_run_at,
    runningSince: row.running_since
  };
}

export function saveScanSchedule(input: Pick<ScanScheduleRecord, "enabled" | "intervalHours" | "freshnessWindowHours">) {
  const intervalHours = normalizeScanIntervalHours(input.intervalHours);
  const current = getScanSchedule();
  const nextRunAt = computeNextScanAt({
    enabled: input.enabled,
    intervalHours,
    lastRunAt: current.lastRunAt,
    nextRunAt: current.nextRunAt,
  });
  getDatabase()
    .prepare(
      `update scan_schedule set
        enabled = @enabled,
        interval_hours = @intervalHours,
        freshness_window_hours = @freshnessWindowHours,
        next_run_at = @nextRunAt,
        updated_at = current_timestamp
      where id = 'singleton'`
    )
    .run({ ...input, intervalHours, enabled: input.enabled ? 1 : 0, nextRunAt });
}

export function tryStartScheduledScan(now = new Date()): boolean {
  const result = getDatabase()
    .prepare(
      `update scan_schedule set running_since = @now, updated_at = current_timestamp
       where id = 'singleton'
         and enabled = 1
         and (next_run_at is null or next_run_at <= @now)
         and (running_since is null or running_since < @staleBefore)`
    )
    .run({
      now: now.toISOString(),
      staleBefore: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString()
    });
  return Number(result.changes) === 1;
}

export function completeScheduledScan(now = new Date()) {
  const schedule = getScanSchedule();
  getDatabase()
    .prepare(
      `update scan_schedule set
        last_run_at = @now,
        next_run_at = @nextRunAt,
        running_since = null,
        updated_at = current_timestamp
      where id = 'singleton'`
    )
    .run({
      now: now.toISOString(),
      nextRunAt: new Date(now.getTime() + schedule.intervalHours * 60 * 60 * 1000).toISOString()
    });
}

export function releaseScheduledScan() {
  getDatabase()
    .prepare("update scan_schedule set running_since = null, updated_at = current_timestamp where id = 'singleton'")
    .run();
}

export function getFreshMatches(windowHours: FreshnessWindowHours = 72): JobRecord[] {
  const applicationJobIds = new Set(getApplications().map((application) => application.jobId));
  return filterFreshScanMatches(getJobs(), applicationJobIds, windowHours)
    .slice(0, 12);
}

export function getResumes(): ResumeRecord[] {
  return getDatabase()
    .prepare(
      `select
        id,
        name,
        source_file as sourceFile,
        status,
        active_status as activeStatus,
        extracted_text as extractedText,
        extracted_at as extractedAt,
        word_count as wordCount,
        evidence_json as evidenceJson
      from resumes
      order by name`
    )
    .all()
    .map((row) => {
      const resume = row as Omit<ResumeRecord, "activeStatus" | "evidence"> & { activeStatus: number; evidenceJson: string };
      return {
        ...resume,
        activeStatus: Boolean(resume.activeStatus),
        evidence: parseJson<string[]>(resume.evidenceJson)
      };
	    });
}

function mapResumeBuilderVersion(row: ResumeBuilderVersionRow): ResumeBuilderVersionRecord {
  const statusValues: ResumeBuilderVersionStatus[] = ["needs_review", "approved", "missing_source"];
  const status = statusValues.includes(row.status as ResumeBuilderVersionStatus)
    ? row.status as ResumeBuilderVersionStatus
    : "needs_review";

  return {
    id: row.id,
    resumeId: row.resume_id,
    status,
    sections: parseJson<ResumeBuilderSection[]>(row.sections_json || "[]"),
    sourceHash: row.source_hash,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    approvedAt: row.approved_at
  };
}

export function getResumeBuilderVersions(): ResumeBuilderVersionRecord[] {
  const rows = getDatabase()
    .prepare("select * from resume_builder_versions order by updated_at desc")
    .all() as ResumeBuilderVersionRow[];
  return rows.map(mapResumeBuilderVersion);
}

export function getResumeBuilderVersion(resumeId: string): ResumeBuilderVersionRecord | undefined {
  const row = getDatabase()
    .prepare("select * from resume_builder_versions where resume_id = ?")
    .get(resumeId) as ResumeBuilderVersionRow | undefined;
  return row ? mapResumeBuilderVersion(row) : undefined;
}

export function saveResumeBuilderVersion(input: {
  resumeId: string;
  status: ResumeBuilderVersionStatus;
  sections: ResumeBuilderSection[];
  sourceHash: string;
}) {
  const existing = getResumeBuilderVersion(input.resumeId);
  const id = existing?.id ?? `resume-version-${input.resumeId}`;
  const approvedAt = input.status === "approved"
    ? existing?.approvedAt ?? new Date().toISOString()
    : existing?.approvedAt ?? null;

  getDatabase()
    .prepare(
      `insert into resume_builder_versions (
        id,
        resume_id,
        status,
        sections_json,
        source_hash,
        approved_at
      ) values (
        @id,
        @resumeId,
        @status,
        @sectionsJson,
        @sourceHash,
        @approvedAt
      )
      on conflict(resume_id) do update set
        status = excluded.status,
        sections_json = excluded.sections_json,
        source_hash = excluded.source_hash,
        approved_at = excluded.approved_at,
        updated_at = current_timestamp`
    )
    .run({
      id,
      resumeId: input.resumeId,
      status: input.status,
      sectionsJson: JSON.stringify(input.sections),
      sourceHash: input.sourceHash,
      approvedAt
    });
}

export function approveResumeBuilderVersion(resumeId: string, sections: ResumeBuilderSection[], sourceHash: string) {
  saveResumeBuilderVersion({
    resumeId,
    status: "approved",
    sections,
    sourceHash
  });
  logActivity("resume", resumeId, "Resume builder version approved", {
    sectionCount: sections.length
  });
}

export function getApplications(): ApplicationRecord[] {
  return getDatabase()
    .prepare(
      `select
        applications.id,
        applications.job_id as jobId,
        coalesce(nullif(applications.company, ''), jobs.company, 'External opportunity') as company,
        coalesce(nullif(applications.role, ''), jobs.title, applications.job_id) as role,
        applications.status,
        applications.applied_date as appliedDate,
        applications.follow_up_date as followUpDate,
        applications.notes,
        applications.contact,
        applications.response_status as responseStatus,
        coalesce(nullif(applications.fit_score, 0), jobs.fit_score, 0) as fitScore
      from applications
      left join jobs on jobs.id = applications.job_id
      order by applications.created_at desc`
    )
    .all() as ApplicationRecord[];
}

export function getInterviewAssignmentJobs(): ApplicationRecord[] {
  return getApplications().filter((application) => ELIGIBLE_ASSIGNMENT_STATUSES.has(application.status));
}

export function getApplicationByJobId(jobId: string): ApplicationRecord | undefined {
  const application = getDatabase()
    .prepare(
      `select
        applications.id,
        applications.job_id as jobId,
        coalesce(nullif(applications.company, ''), jobs.company, 'External opportunity') as company,
        coalesce(nullif(applications.role, ''), jobs.title, applications.job_id) as role,
        applications.status,
        applications.applied_date as appliedDate,
        applications.follow_up_date as followUpDate,
        applications.notes,
        applications.contact,
        applications.response_status as responseStatus,
        coalesce(nullif(applications.fit_score, 0), jobs.fit_score, 0) as fitScore
      from applications
      left join jobs on jobs.id = applications.job_id
      where applications.job_id = ?
      limit 1`
    )
    .get(jobId) as ApplicationRecord | undefined;

  if (application) {
    return application;
  }

  const job = getJobById(jobId);
  if (!job) {
    return undefined;
  }

  return {
    id: `application-${job.id}`,
    jobId: job.id,
    company: job.company,
    role: job.title,
    status: job.status,
    appliedDate: null,
    followUpDate: "",
    notes: "",
    contact: "",
    responseStatus: job.status,
    fitScore: job.fitScore
  };
}

export function updateApplicationNotes(jobId: string, notes: string) {
  getDatabase()
    .prepare("update applications set notes = @notes, updated_at = current_timestamp where job_id = @jobId")
    .run({ jobId, notes });
  logActivity("application", jobId, "Application close notes recorded", { notes });
}

export function getApplicationAnswerDrafts(jobId: string): ApplicationAnswerDraftRecord[] {
  const rows = getDatabase()
    .prepare(
      `select id, job_id, question, answer, source, sort_order, updated_at
       from application_answer_drafts
       where job_id = ?
       order by sort_order asc, updated_at desc`
    )
    .all(jobId) as ApplicationAnswerDraftRow[];

  return rows.map((row) => ({
    id: row.id,
    jobId: row.job_id,
    question: row.question,
    answer: row.answer,
    source: row.source,
    sortOrder: row.sort_order,
    providerUsed: row.provider_used ?? "",
    modelUsed: row.model_used ?? "",
    updatedAt: row.updated_at
  }));
}

export function saveApplicationAnswerDrafts(drafts: ApplicationAnswerDraftInput[]) {
  if (drafts.length === 0) {
    return;
  }

  const database = getDatabase();
  const save = database.transaction(() => {
    for (const draft of drafts) {
      database
        .prepare(
          `insert into application_answer_drafts (
            id, job_id, question, answer, source, sort_order, provider_used, model_used, updated_at
          ) values (
            @id, @jobId, @question, @answer, @source, @sortOrder, @providerUsed, @modelUsed, current_timestamp
          )
          on conflict(id) do update set
            question = excluded.question,
            answer = excluded.answer,
            source = excluded.source,
            sort_order = excluded.sort_order,
            provider_used = excluded.provider_used,
            model_used = excluded.model_used,
            updated_at = current_timestamp`
        )
        .run({ ...draft, providerUsed: draft.providerUsed ?? "", modelUsed: draft.modelUsed ?? "" });
    }
  });

  save();
  logActivity("application_answers", drafts[0].jobId, `Prepared ${drafts.length} application answer drafts`, {
    count: drafts.length,
    sources: [...new Set(drafts.map((draft) => draft.source))]
  });
}

export function updateApplicationStatus(input: ApplicationStatusUpdateInput) {
  const job = getJobById(input.jobId);
  if (!job) {
    throw new Error(`Job not found: ${input.jobId}`);
  }

  const database = getDatabase();
  const application = getApplicationByJobId(input.jobId);
  const appliedDate = input.status === "Applied" ? new Date().toISOString().slice(0, 10) : application?.appliedDate ?? null;
  const followUpDate = input.followUpDate ?? application?.followUpDate ?? "";
  const notes = input.notes ?? application?.notes ?? "";

  const save = database.transaction(() => {
    database
      .prepare(
        `insert into applications (
          id,
          job_id,
          company,
          role,
          status,
          applied_date,
          follow_up_date,
          notes,
          contact,
          response_status,
          fit_score,
          updated_at
        ) values (
          @id,
          @jobId,
          @company,
          @role,
          @status,
          @appliedDate,
          @followUpDate,
          @notes,
          @contact,
          @responseStatus,
          @fitScore,
          current_timestamp
        )
        on conflict(id) do update set
          status = excluded.status,
          applied_date = excluded.applied_date,
          follow_up_date = excluded.follow_up_date,
          notes = excluded.notes,
          response_status = excluded.response_status,
          fit_score = excluded.fit_score,
          updated_at = current_timestamp`
      )
      .run({
        id: application?.id ?? `application-${job.id}`,
        jobId: job.id,
        company: job.company,
        role: job.title,
        status: input.status,
        appliedDate,
        followUpDate,
        notes,
        contact: application?.contact ?? "",
        responseStatus: input.status,
        fitScore: job.fitScore
      });

    database
      .prepare("update jobs set status = @status, updated_at = current_timestamp where id = @jobId")
      .run({ jobId: job.id, status: input.status });
  });

  save();

  if (ELIGIBLE_ASSIGNMENT_STATUSES.has(input.status)) {
    autoMatchStoriesForJob(input.jobId);
  }

  logActivity("application", input.jobId, `Application status updated to ${input.status}`, {
    previousStatus: application?.status ?? job.status,
    status: input.status,
    followUpDate
  });
}

// ─── Follow-ups ───────────────────────────────────────────────────────────────
//
// These write only the follow-up columns. They deliberately do not go through
// updateApplicationStatus, which sets the status (the old "Save follow-up" form
// forced "Follow-up needed", overwriting "Recruiter responded") and resets
// applied_date to today whenever the status is "Applied".

/** Creates the applications row for a job that has none yet, carrying the job's current status. */
function ensureApplicationRow(jobId: string): ApplicationRecord {
  // An application can outlive its job (an external application, or a deleted
  // posting). It still shows on the Applications page, so Done and Snooze must
  // work on it: only creating a new row needs the job.
  const existing = getDatabase()
    .prepare("select 1 from applications where job_id = ?")
    .get(jobId);
  if (existing) return getApplicationByJobId(jobId)!;
  const job = getJobById(jobId);
  if (!job) throw new Error(`Job not found: ${jobId}`);
  getDatabase()
    .prepare(
      `insert into applications (
        id, job_id, company, role, status, applied_date, follow_up_date, notes, contact,
        response_status, fit_score, updated_at
      )
      select @id, @jobId, @company, @role, @status, null, '', '', '', @status, @fitScore, current_timestamp
      where not exists (select 1 from applications where job_id = @jobId)`
    )
    .run({
      id: `application-${job.id}`,
      jobId: job.id,
      company: job.company,
      role: job.title,
      status: job.status,
      fitScore: job.fitScore
    });
  return getApplicationByJobId(jobId)!;
}

/**
 * Sets (or, with an empty date, clears) a job's follow-up date and its "what to do
 * then" note. The status is left exactly as it is.
 */
export function setApplicationFollowUp(jobId: string, input: { followUpDate: string; notes: string }) {
  const application = ensureApplicationRow(jobId);
  getDatabase()
    .prepare(
      `update applications
       set follow_up_date = @followUpDate, notes = @notes, updated_at = current_timestamp
       where job_id = @jobId`
    )
    .run({ jobId, followUpDate: input.followUpDate, notes: input.notes });
  logActivity(
    "application",
    jobId,
    input.followUpDate ? `Follow-up set for ${input.followUpDate}` : "Follow-up cleared",
    { previousFollowUpDate: application.followUpDate, followUpDate: input.followUpDate }
  );
}

/** Moves a follow-up to a new date, keeping its note and the status. */
export function rescheduleApplicationFollowUp(jobId: string, followUpDate: string) {
  const application = ensureApplicationRow(jobId);
  getDatabase()
    .prepare("update applications set follow_up_date = @followUpDate, updated_at = current_timestamp where job_id = @jobId")
    .run({ jobId, followUpDate });
  logActivity("application", jobId, `Follow-up moved to ${followUpDate}`, {
    previousFollowUpDate: application.followUpDate,
    followUpDate
  });
}

/**
 * Records that the user followed up. The follow-up date and its note are cleared
 * (or the date replaced by `nextFollowUpDate`), and an entry goes into the job's
 * notes log so the history is not lost with the cleared note.
 *
 * A job sitting in "Follow-up needed" moves back to "Applied" — the follow-up is
 * done and the user is waiting again — without touching its applied date. Every
 * other status is left alone.
 */
export function completeApplicationFollowUp(
  jobId: string,
  input: { outcome?: string; nextFollowUpDate?: string } = {}
) {
  const application = ensureApplicationRow(jobId);
  const outcome = input.outcome?.trim() ?? "";
  const nextFollowUpDate = input.nextFollowUpDate ?? "";
  const nextStatus = application.status === "Follow-up needed" ? "Applied" : application.status;
  const lines = [
    application.followUpDate ? `Followed up (was due ${application.followUpDate}).` : "Followed up.",
    application.notes.trim() ? `Plan: ${application.notes.trim()}` : "",
    outcome,
    nextFollowUpDate ? `Next follow-up: ${nextFollowUpDate}.` : ""
  ].filter(Boolean);

  const db = getDatabase();
  db.transaction(() => {
    db.prepare(
      `update applications
       set follow_up_date = @nextFollowUpDate, notes = '', status = @status, response_status = @status,
           updated_at = current_timestamp
       where job_id = @jobId`
    ).run({ jobId, nextFollowUpDate, status: nextStatus });
    if (nextStatus !== application.status) {
      db.prepare("update jobs set status = @status, updated_at = current_timestamp where id = @jobId").run({
        jobId,
        status: nextStatus
      });
    }
    insertApplicationNote({ jobId, kind: "follow-up", body: lines.join("\n") });
  })();

  logActivity("application", jobId, "Follow-up marked done", {
    previousFollowUpDate: application.followUpDate,
    nextFollowUpDate,
    previousStatus: application.status,
    status: nextStatus
  });
}

// ─── Notes log ────────────────────────────────────────────────────────────────

const APPLICATION_NOTE_KINDS: ApplicationNoteKind[] = ["note", "answer", "follow-up"];

export function isApplicationNoteKind(value: string): value is ApplicationNoteKind {
  return (APPLICATION_NOTE_KINDS as string[]).includes(value);
}

type ApplicationNoteRow = {
  id: string;
  job_id: string;
  kind: string;
  question: string;
  body: string;
  created_at: string;
  updated_at: string;
};

function applicationNoteFromRow(row: ApplicationNoteRow): ApplicationNoteRecord {
  return {
    id: row.id,
    jobId: row.job_id,
    kind: isApplicationNoteKind(row.kind) ? row.kind : "note",
    question: row.question,
    body: row.body,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

/** Newest first. */
export function getApplicationNotes(jobId: string): ApplicationNoteRecord[] {
  const rows = getDatabase()
    .prepare(
      `select id, job_id, kind, question, body, created_at, updated_at
       from application_notes where job_id = ?
       order by created_at desc, rowid desc`
    )
    .all(jobId) as ApplicationNoteRow[];
  return rows.map(applicationNoteFromRow);
}

function insertApplicationNote(input: ApplicationNoteInput): ApplicationNoteRecord {
  const now = new Date().toISOString();
  const row: ApplicationNoteRow = {
    id: randomUUID(),
    job_id: input.jobId,
    kind: input.kind,
    question: input.kind === "answer" ? (input.question ?? "").trim() : "",
    body: input.body.trim(),
    created_at: now,
    updated_at: now
  };
  getDatabase()
    .prepare(
      `insert into application_notes (id, job_id, kind, question, body, created_at, updated_at)
       values (@id, @job_id, @kind, @question, @body, @created_at, @updated_at)`
    )
    .run(row);
  return applicationNoteFromRow(row);
}

export function addApplicationNote(input: ApplicationNoteInput): ApplicationNoteRecord {
  if (!getJobById(input.jobId)) throw new Error(`Job not found: ${input.jobId}`);
  if (!input.body.trim()) throw new Error("A note needs some text.");
  const note = insertApplicationNote(input);
  logActivity("application", input.jobId, "Application note added", { noteId: note.id, kind: note.kind });
  return note;
}

export function updateApplicationNote(id: string, input: { kind?: ApplicationNoteKind; question?: string; body: string }) {
  if (!input.body.trim()) throw new Error("A note needs some text.");
  const existing = getDatabase()
    .prepare("select id, job_id, kind, question, body, created_at, updated_at from application_notes where id = ?")
    .get(id) as ApplicationNoteRow | undefined;
  if (!existing) throw new Error(`Note not found: ${id}`);
  const kind = input.kind ?? (isApplicationNoteKind(existing.kind) ? existing.kind : "note");
  getDatabase()
    .prepare(
      `update application_notes
       set kind = @kind, question = @question, body = @body, updated_at = @updatedAt
       where id = @id`
    )
    .run({
      id,
      kind,
      question: kind === "answer" ? (input.question ?? "").trim() : "",
      body: input.body.trim(),
      updatedAt: new Date().toISOString()
    });
  logActivity("application", existing.job_id, "Application note edited", { noteId: id });
}

export function deleteApplicationNote(id: string) {
  const existing = getDatabase().prepare("select job_id from application_notes where id = ?").get(id) as
    | { job_id: string }
    | undefined;
  if (!existing) return;
  getDatabase().prepare("delete from application_notes where id = ?").run(id);
  logActivity("application", existing.job_id, "Application note deleted", { noteId: id });
}

export function getGeneratedDocuments(): GeneratedDocumentRecord[] {
  const rows = getDatabase()
    .prepare(
      `select
        generated_documents.id,
        generated_documents.job_id as jobId,
        coalesce(jobs.company, 'External opportunity') as company,
        coalesce(jobs.title, generated_documents.title) as role,
        generated_documents.document_type as documentType,
        generated_documents.title,
        generated_documents.content,
        generated_documents.pdf_url as pdfUrl,
        generated_documents.html_url as htmlUrl,
        generated_documents.base_resume as baseResume,
        generated_documents.generated_date as generatedDate,
        generated_documents.status,
        generated_documents.tailoring_summary as tailoringSummary,
        generated_documents.keyword_coverage as keywordCoverage,
        generated_documents.tailoring_plan_json as tailoringPlanJson,
        generated_documents.draft_json as draftJson,
        generated_documents.base_resume_id as baseResumeId,
        generated_documents.tailoring_status as tailoringStatus,
        generated_documents.evidence_audit_json as evidenceAuditJson,
        generated_documents.fallback_reason as fallbackReason,
        generated_documents.generation_ms as generationMs,
        generated_documents.provider_used as providerUsed,
        generated_documents.model_used as modelUsed,
        generated_documents.generation_stages_json as generationStagesJson
      from generated_documents
      left join jobs on jobs.id = generated_documents.job_id
      order by generated_documents.created_at desc`
    )
    .all() as GeneratedDocumentRow[];

  return rows.map(mapGeneratedDocument);
}

export function getGeneratedDocumentById(id: string): GeneratedDocumentRecord | undefined {
  const row = getDatabase()
    .prepare(
      `select
        generated_documents.id,
        generated_documents.job_id as jobId,
        coalesce(jobs.company, 'External opportunity') as company,
        coalesce(jobs.title, generated_documents.title) as role,
        generated_documents.document_type as documentType,
        generated_documents.title,
        generated_documents.content,
        generated_documents.pdf_url as pdfUrl,
        generated_documents.html_url as htmlUrl,
        generated_documents.base_resume as baseResume,
        generated_documents.generated_date as generatedDate,
        generated_documents.status,
        generated_documents.tailoring_summary as tailoringSummary,
        generated_documents.keyword_coverage as keywordCoverage,
        generated_documents.tailoring_plan_json as tailoringPlanJson,
        generated_documents.draft_json as draftJson,
        generated_documents.base_resume_id as baseResumeId,
        generated_documents.tailoring_status as tailoringStatus,
        generated_documents.evidence_audit_json as evidenceAuditJson,
        generated_documents.fallback_reason as fallbackReason,
        generated_documents.generation_ms as generationMs,
        generated_documents.provider_used as providerUsed,
        generated_documents.model_used as modelUsed,
        generated_documents.generation_stages_json as generationStagesJson
      from generated_documents
      left join jobs on jobs.id = generated_documents.job_id
      where generated_documents.id = ?`
    )
    .get(id) as GeneratedDocumentRow | undefined;

  return row ? mapGeneratedDocument(row) : undefined;
}

export function getActivity(): ActivityRecord[] {
  const rows = getDatabase()
    .prepare("select * from activity_log order by timestamp desc limit 8")
    .all() as Array<{
    id: string;
    entity_type: string;
    entity_id: string;
    action: string;
    timestamp: string;
    details_json: string;
  }>;

  return rows.map((row) => ({
    id: row.id,
    entityType: row.entity_type,
    entityId: row.entity_id,
    action: row.action,
    timestamp: row.timestamp,
    details: parseJson(row.details_json)
  }));
}

export function getDashboardMetrics(): DashboardMetric[] {
  const jobs = getJobs();
  const applications = getApplications();
  const documents = getGeneratedDocuments();
  const today = todayIso();

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  return [
    {
      label: "New jobs",
      value: String(jobs.filter((job) => job.firstSeenDate >= sevenDaysAgo).length),
      detail: "This week",
      tone: "success"
    },
    {
      label: "Priority matches",
      value: String(jobs.filter((job) => job.recommendation === "Priority apply").length),
      detail: "Needs review",
      tone: "warning"
    },
    {
      label: "PDFs generated",
      value: String(documents.length),
      detail: "Ready",
      tone: "neutral"
    },
    {
      label: "Applications sent",
      value: String(applications.filter((application) => application.status === "Applied").length),
      detail: "Tracked",
      tone: "neutral"
    },
    {
      label: "Follow-ups due",
      value: String(
        applications.filter((application) => isFollowUpDue(application.followUpDate, application.status, today)).length
      ),
      detail: "Manual action",
      tone: "warning"
    },
    {
      label: "Interviews active",
      value: String(applications.filter((application) => application.status === "Interviewing").length),
      detail: "In progress",
      tone: "success"
    },
    {
      label: "Skipped",
      value: String(jobs.filter((job) => job.status === "Skipped").length),
      detail: "Weak fit",
      tone: "danger"
    }
  ];
}

export function getFunnelStages(): FunnelStage[] {
  const applications = getApplications();
  const counts = new Map<string, number>();

  for (const application of applications) {
    counts.set(application.status, (counts.get(application.status) ?? 0) + 1);
  }

  return [
    { label: "Found", value: getJobs().length },
    { label: "Reviewed", value: getJobs().filter((job) => job.status === "Reviewed").length },
    { label: "Resume generated", value: getJobs().filter((job) => job.status === "Resume generated").length },
    { label: "Applied", value: counts.get("Applied") ?? 0 },
    { label: "Follow-up needed", value: counts.get("Follow-up needed") ?? 0 },
    { label: "Recruiter responded", value: counts.get("Recruiter responded") ?? 0 },
    { label: "Interviewing", value: counts.get("Interviewing") ?? 0 },
    { label: "Offer", value: counts.get("Offer") ?? 0 },
    { label: "Rejected", value: counts.get("Rejected") ?? 0 },
    { label: "Skipped", value: (counts.get("Skipped") ?? 0) + getJobs().filter((job) => job.status === "Skipped").length },
    { label: "Archived", value: counts.get("Archived") ?? 0 }
  ];
}

export function updateUserProfile(input: ProfileUpdateInput) {
  getDatabase()
    .prepare(
      `update user_profile set
        name = @name,
        location = @location,
        portfolio = @portfolio,
        strongest_skills_json = @strongestSkillsJson,
        current_search_goal = @currentSearchGoal,
        urgency = @urgency,
        direction = @direction,
        target_roles_json = @targetRolesJson,
        desired_industries_json = @desiredIndustriesJson,
        compensation_needs = @compensationNeeds,
        work_preferences_json = @workPreferencesJson,
        work_modes_json = @workModesJson,
        constraints_json = @constraintsJson,
        deal_breakers_json = @dealBreakersJson,
        career_intent = @careerIntent,
        career_change_interest = @careerChangeInterest,
        confidence_level = @confidenceLevel,
        skills_to_use_more_json = @skillsToUseMoreJson,
        skills_to_use_less_json = @skillsToUseLessJson,
        preferred_locations_json = @preferredLocationsJson,
        remote_locations_json = @remoteLocationsJson,
        remote_preference = @remotePreference,
        updated_at = current_timestamp
      where id = 'pavel'`
    )
    .run({
      ...input,
      strongestSkillsJson: JSON.stringify(input.strongestSkills),
      targetRolesJson: JSON.stringify(input.targetRoles),
      desiredIndustriesJson: JSON.stringify(input.desiredIndustries),
      workPreferencesJson: JSON.stringify(input.workPreferences),
      workModesJson: JSON.stringify(input.hasExplicitWorkModes ? input.workModes : []),
      constraintsJson: JSON.stringify(input.constraints),
      dealBreakersJson: JSON.stringify(input.dealBreakers),
      skillsToUseMoreJson: JSON.stringify(input.skillsToUseMore),
      skillsToUseLessJson: JSON.stringify(input.skillsToUseLess),
      preferredLocationsJson: JSON.stringify(input.preferredLocations),
      remoteLocationsJson: JSON.stringify(input.remoteLocations),
      remotePreference: input.remotePreference
    });

  logActivity("profile", "pavel", "Profile updated from dashboard", { fields: Object.keys(input) });
}

export function replaceRoleDirections(
  directions: Array<{
    id: string;
    roleFamily: string;
    fitLevel: string;
    score: number;
    rationale: string;
    gaps: string[];
    recommendationType: string;
  }>,
) {
  const db = getDatabase();
  const stmt = db.prepare(
    `insert into role_directions
       (id, user_profile_id, role_family, fit_level, score, rationale, gaps_json, recommendation_type)
     values (@id, 'pavel', @roleFamily, @fitLevel, @score, @rationale, @gapsJson, @recommendationType)
     on conflict(id) do update set
       role_family = excluded.role_family,
       fit_level = excluded.fit_level,
       score = excluded.score,
       rationale = excluded.rationale,
       gaps_json = excluded.gaps_json,
       recommendation_type = excluded.recommendation_type`,
  );
  db.transaction(() => {
    db.prepare("delete from role_directions").run();
    for (const d of directions) {
      stmt.run({ ...d, gapsJson: JSON.stringify(d.gaps) });
    }
  })();
  logActivity("profile", "pavel", "Role directions generated by AI", { count: directions.length });
}

export function updateRoleDirection(input: RoleDirectionUpdateInput) {
  getDatabase()
    .prepare(
      `update role_directions set
        fit_level = @fitLevel,
        score = @score,
        rationale = @rationale,
        gaps_json = @gapsJson
      where id = @id`
    )
    .run({ ...input, gapsJson: JSON.stringify(input.gaps) });

  logActivity("role_direction", input.id, "Role direction updated from dashboard", {
    fitLevel: input.fitLevel,
    score: input.score
  });
}

export function saveJobEvaluation(input: JobEvaluationResultInput) {
  markJobUserActivity(input.jobId);
  const database = getDatabase();
  const resumeNames = getResumes().map((r) => r.name);
  const normalized = {
    ...input,
    resumeBaseRecommendation: coerceResumeBaseToLane(
      input.resumeBaseRecommendation,
      input.roleArchetype,
      resumeNames
    )
  };
  const job = getJobById(input.jobId);
  const syncRecommended =
    !job ||
    job.recommendedResume === "To be selected" ||
    !resumeNames.includes(job.recommendedResume);

  const existing = database
    .prepare(
      `select evaluation_version, sections_json, keywords_json, keyword_signals_json, legitimacy_label, created_at
       from evaluations where id = @id`
    )
    .get({ id: input.id }) as
      | Pick<EvaluationRow, "evaluation_version" | "sections_json" | "keywords_json" | "keyword_signals_json" | "legitimacy_label" | "created_at">
      | undefined;

  /**
   * Fast Evaluation produces none of the legacy detail — no A–G prose, no
   * keywords (those move to Application Preparation). This statement is
   * `insert or replace`, so writing a fast-v2 result over a legacy row would
   * blank all four columns.
   *
   * Losing the old prose would be bad enough, but keywords_json and
   * keyword_signals_json are also tiers 2 and 3 of the effective-keyword
   * fallback that resume tailoring reads. Blanking them would leave a
   * re-evaluated legacy job with no keyword source at all until Phase 2 ships.
   * Carry the stored values forward instead; the UI hides them once the row
   * reports fast-v2, but nothing is destroyed.
   *
   * The decision is per column and looks only at the values, never at which
   * version wrote the row. Keying it off `existing.evaluation_version !==
   * "fast-v2"` protected a legacy row exactly once: the carry rewrote the row
   * as fast-v2, so the *second* fast evaluation saw a fast-v2 row, skipped the
   * carry, and wrote the empty arrays it had been holding back — a routine
   * re-evaluation silently left resume tailoring with no keywords at all.
   * Keeping a stored value only when the incoming one is empty survives any
   * number of re-evaluations and can never mask real new detail.
   */
  // Emptiness has to be judged structurally, not by string equality: the fast
  // path writes `{"roleSummary":[],"matchWithResume":[],...}` for its sections,
  // which is every bit as empty as "{}" and would otherwise overwrite the
  // legacy A–G prose it is meant to preserve.
  const hasContent = (value: unknown): boolean => {
    if (value === null || value === undefined) return false;
    if (typeof value === "string") return value.trim() !== "";
    if (typeof value === "number" || typeof value === "boolean") return true;
    if (Array.isArray(value)) return value.some(hasContent);
    if (typeof value === "object") return Object.values(value).some(hasContent);
    return false;
  };
  // Sentinels a stage writes for a judgement it did not make. They are labels,
  // not values: the fast path's "Not assessed" is non-empty and would otherwise
  // read as new detail and overwrite a legacy row's real assessment — losing one
  // of the four fields this carry exists to protect.
  const NO_VALUE_SENTINELS = new Set<string>([UNASSESSED_LEGITIMACY]);
  const isBlankDetail = (value: string | null | undefined) => {
    const trimmed = (value ?? "").trim();
    if (trimmed === "" || NO_VALUE_SENTINELS.has(trimmed)) return true;
    try {
      return !hasContent(JSON.parse(trimmed));
    } catch {
      // Not JSON — a plain column such as legitimacy_label. Non-empty is content.
      return false;
    }
  };
  const keepStoredDetail = (incoming: string, stored: string | null | undefined) =>
    isBlankDetail(incoming) && !isBlankDetail(stored) ? (stored as string) : incoming;

  const save = database.transaction(() => {
    database
      .prepare(
        `insert or replace into evaluations (
          id,
          job_id,
          fit_score,
          score_label,
          role_archetype,
          summary,
          strengths_json,
          gaps_json,
          red_flags_json,
          recommendation,
          resume_base_recommendation,
          requirement_match_json,
          resume_evidence_json,
          sections_json,
          legitimacy_label,
          keywords_json,
          keyword_signals_json,
          user_correction_json,
          provider_used,
          model_used,
          tokens_used,
          generation_ms,
          evaluation_version,
          seniority,
          domain,
          direction_alignment,
          confidence_label,
          fit_components_json,
          hard_blockers_json,
          requirements_summary_json,
          jd_hash,
          model_output_json,
          completeness_warnings_json,
          created_at
        ) values (
          @id,
          @jobId,
          @fitScore,
          @scoreLabel,
          @roleArchetype,
          @summary,
          @strengthsJson,
          @gapsJson,
          @redFlagsJson,
          @recommendation,
          @resumeBaseRecommendation,
          @requirementMatchJson,
          @resumeEvidenceJson,
          @sectionsJson,
          @legitimacyLabel,
          @keywordsJson,
          @keywordSignalsJson,
          @userCorrectionJson,
          @providerUsed,
          @modelUsed,
          @tokensUsed,
          @generationMs,
          @evaluationVersion,
          @seniority,
          @domain,
          @directionAlignment,
          @confidenceLabel,
          @fitComponentsJson,
          @hardBlockersJson,
          @requirementsSummaryJson,
          @jdHash,
          @modelOutputJson,
          @completenessWarningsJson,
          coalesce(@createdAt, current_timestamp)
        )`
      )
      .run({
        ...normalized,
        strengthsJson: JSON.stringify(normalized.strengths),
        gapsJson: JSON.stringify(normalized.gaps),
        redFlagsJson: JSON.stringify(normalized.redFlags),
        requirementMatchJson: JSON.stringify(normalized.requirementMatch),
        resumeEvidenceJson: JSON.stringify(normalized.resumeEvidence),
        sectionsJson: keepStoredDetail(JSON.stringify(normalized.sections), existing?.sections_json),
        legitimacyLabel: keepStoredDetail(normalized.legitimacyLabel, existing?.legitimacy_label),
        keywordsJson: keepStoredDetail(JSON.stringify(normalized.keywords), existing?.keywords_json),
        keywordSignalsJson: keepStoredDetail(
          JSON.stringify(normalized.keywordSignals),
          existing?.keyword_signals_json
        ),
        userCorrectionJson: JSON.stringify(normalized.userCorrection),
        fitComponentsJson: JSON.stringify(normalized.fitComponents ?? {}),
        hardBlockersJson: JSON.stringify(normalized.hardBlockers),
        requirementsSummaryJson: JSON.stringify(normalized.requirementsSummary ?? {}),
        modelOutputJson: JSON.stringify(normalized.modelOutput ?? {}),
        completenessWarningsJson: JSON.stringify(normalized.completenessWarnings),
        // `insert or replace` deletes the row before re-inserting, so an omitted
        // created_at silently became "now" — re-evaluating a job moved its
        // evaluation date to today and lost when it was first assessed.
        createdAt: existing?.created_at ?? null
      });

    database
      .prepare(
        `update jobs set
          fit_score = @fitScore,
          role_archetype = @roleArchetype,
          recommendation = @recommendation,
          summary = @summary,
          why_it_matches = @whyItMatches,
          main_concern = @mainConcern,
          recommended_resume = case when @syncRecommended = 1 then @resumeBaseRecommendation else recommended_resume end,
          salary_notes = @salaryNotes,
          requirement_match_json = @requirementMatchJson,
          resume_evidence_json = @resumeEvidenceJson,
          gaps_json = @gapsJson,
          red_flags_json = @redFlagsJson,
          -- Only advance a job that has not moved past review. This used to be an
          -- unconditional 'Reviewed', so re-evaluating a job silently reset an
          -- Applied or Interviewing requisition back to Reviewed and lost where
          -- the user actually was. §64: analysis state must not overwrite
          -- application state.
          status = case when status in ('Found', 'Reviewed') then 'Reviewed' else status end,
          updated_at = current_timestamp
        where id = @jobId`
      )
      .run({
        ...normalized,
        syncRecommended: syncRecommended ? 1 : 0,
        requirementMatchJson: JSON.stringify(normalized.requirementMatch),
        resumeEvidenceJson: JSON.stringify(normalized.resumeEvidence),
        gapsJson: JSON.stringify(normalized.gaps),
        redFlagsJson: JSON.stringify(normalized.redFlags)
      });
  });

  save();

  /**
   * linkJobKeywordConcepts() clears the job's existing rows before re-inserting,
   * so calling it with an empty keyword list is a delete. Fast Evaluation
   * extracts no keywords by design — that work moves to Application Preparation
   * (§25.3) — and running it here would drop taxonomy links the story/job
   * matcher depends on, for every job the user re-evaluates. Leave them alone
   * and let Phase 2 replace them from a real extraction.
   */
  if (normalized.keywords.length > 0) {
    linkJobKeywordConcepts(input.jobId, input.id, [input.roleArchetype, ...normalized.keywords], "job_evaluation");
  }
  logActivity("job", input.jobId, `Job evaluated: ${input.fitScore}% ${input.recommendation}`, {
    roleArchetype: input.roleArchetype,
    legitimacy: input.legitimacyLabel
  });
}

// ─── Application Preparation (PRD v0.2.1 §22–§30) ──────────────────────────

type ApplicationPreparationRow = {
  id: string;
  job_id: string;
  evaluation_id: string;
  status: string;
  jd_hash: string;
  evidence_hash: string;
  requirements_json: string;
  keyword_signals_json: string;
  evidence_map_json: string;
  posted_compensation_json: string;
  market_compensation_json: string;
  compensation_sources_json: string;
  compensation_research_status: string;
  suggested_compensation_response: string;
  provider_used: string;
  model_used: string;
  research_provider: string;
  generation_ms: number;
  created_at: string;
  updated_at: string;
};

function mapApplicationPreparation(row: ApplicationPreparationRow): ApplicationPreparationRecord {
  return {
    id: row.id,
    jobId: row.job_id,
    evaluationId: row.evaluation_id,
    status: row.status,
    jdHash: row.jd_hash,
    evidenceHash: row.evidence_hash,
    requirements: parseJson<ApplicationRequirement[]>(row.requirements_json || "[]"),
    keywordSignals: parseJson<JobKeywordSignal[]>(row.keyword_signals_json || "[]"),
    evidenceMap: parseJson<EvidenceMapEntry[]>(row.evidence_map_json || "[]"),
    postedCompensation: parseJsonOrNull<PostedCompensation>(row.posted_compensation_json),
    marketCompensation: parseJsonOrNull<MarketCompensation>(row.market_compensation_json),
    compensationSources: parseJson<CompensationSource[]>(row.compensation_sources_json || "[]"),
    compensationResearchStatus: (row.compensation_research_status || "not_run") as CompensationResearchStatus,
    suggestedCompensationResponse: row.suggested_compensation_response,
    providerUsed: row.provider_used,
    modelUsed: row.model_used,
    researchProvider: row.research_provider,
    generationMs: row.generation_ms,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function getApplicationPreparation(jobId: string): ApplicationPreparationRecord | undefined {
  const row = getDatabase()
    .prepare("select * from application_preparation where job_id = @jobId")
    .get({ jobId }) as ApplicationPreparationRow | undefined;
  return row ? mapApplicationPreparation(row) : undefined;
}

/**
 * Fill in the compensation of a saved preparation, and nothing else.
 *
 * A compensation lookup can finish after its preparation was saved — and after a newer
 * preparation for the same job replaced it. Re-saving the whole record from the older
 * run put back its requirements, keywords and evidence map over the newer ones. This
 * touches only the compensation columns, and only while the row still describes the
 * same posting and evidence and is still waiting for research. Returns whether it wrote.
 */
export function updateApplicationPreparationCompensation(
  jobId: string,
  expected: { jdHash: string; evidenceHash: string },
  fields: Pick<ApplicationPreparationInput, "marketCompensation" | "compensationSources" | "compensationResearchStatus" | "researchProvider" | "suggestedCompensationResponse">
): boolean {
  const result = getDatabase()
    .prepare(
      `update application_preparation set
        market_compensation_json = @marketCompensationJson,
        compensation_sources_json = @compensationSourcesJson,
        compensation_research_status = @compensationResearchStatus,
        research_provider = @researchProvider,
        suggested_compensation_response = @suggestedCompensationResponse,
        updated_at = current_timestamp
      where job_id = @jobId and jd_hash = @jdHash and evidence_hash = @evidenceHash
        and compensation_research_status = 'not_run'`
    )
    .run({
      jobId,
      jdHash: expected.jdHash,
      evidenceHash: expected.evidenceHash,
      marketCompensationJson: JSON.stringify(fields.marketCompensation ?? {}),
      compensationSourcesJson: JSON.stringify(fields.compensationSources),
      compensationResearchStatus: fields.compensationResearchStatus,
      researchProvider: fields.researchProvider,
      suggestedCompensationResponse: fields.suggestedCompensationResponse,
    });
  return result.changes > 0;
}

export function saveApplicationPreparation(input: ApplicationPreparationInput) {
  markJobUserActivity(input.jobId);
  const database = getDatabase();
  database
    .prepare(
      `insert into application_preparation (
        id, job_id, evaluation_id, status, jd_hash, evidence_hash,
        requirements_json, keyword_signals_json, evidence_map_json,
        posted_compensation_json, market_compensation_json, compensation_sources_json,
        compensation_research_status, suggested_compensation_response,
        provider_used, model_used, research_provider, generation_ms
      ) values (
        @id, @jobId, @evaluationId, @status, @jdHash, @evidenceHash,
        @requirementsJson, @keywordSignalsJson, @evidenceMapJson,
        @postedCompensationJson, @marketCompensationJson, @compensationSourcesJson,
        @compensationResearchStatus, @suggestedCompensationResponse,
        @providerUsed, @modelUsed, @researchProvider, @generationMs
      )
      on conflict(job_id) do update set
        evaluation_id = excluded.evaluation_id,
        status = excluded.status,
        jd_hash = excluded.jd_hash,
        evidence_hash = excluded.evidence_hash,
        requirements_json = excluded.requirements_json,
        keyword_signals_json = excluded.keyword_signals_json,
        evidence_map_json = excluded.evidence_map_json,
        posted_compensation_json = excluded.posted_compensation_json,
        market_compensation_json = excluded.market_compensation_json,
        compensation_sources_json = excluded.compensation_sources_json,
        compensation_research_status = excluded.compensation_research_status,
        suggested_compensation_response = excluded.suggested_compensation_response,
        provider_used = excluded.provider_used,
        model_used = excluded.model_used,
        research_provider = excluded.research_provider,
        generation_ms = excluded.generation_ms,
        updated_at = current_timestamp`
    )
    .run({
      ...input,
      requirementsJson: JSON.stringify(input.requirements),
      keywordSignalsJson: JSON.stringify(input.keywordSignals),
      evidenceMapJson: JSON.stringify(input.evidenceMap),
      postedCompensationJson: JSON.stringify(input.postedCompensation ?? {}),
      marketCompensationJson: JSON.stringify(input.marketCompensation ?? {}),
      compensationSourcesJson: JSON.stringify(input.compensationSources),
    });

  // §25.3: taxonomy ingestion happens here now, not at evaluation time.
  if (input.keywordSignals.length > 0) {
    const job = getJobById(input.jobId);
    linkJobKeywordConcepts(
      input.jobId,
      input.evaluationId,
      [job?.roleArchetype ?? "", ...input.keywordSignals.map((signal) => signal.keyword)],
      "application_preparation"
    );
  }

  logActivity("job", input.jobId, "Application preparation saved", {
    requirements: input.requirements.length,
    keywords: input.keywordSignals.length,
  });
}

/**
 * Effective keywords for a job, loading each tier from the database.
 *
 * Every consumer — resume tailoring, the resume editor, story matching, taxonomy
 * ingestion, story creation from a job — must come through here rather than
 * reading `evaluation.keywords`, so all of them see Application Preparation the
 * moment it exists.
 */
/**
 * Refresh a job's taxonomy links from its effective keywords, and return the
 * phrases for text matching.
 *
 * The three story-matching call sites each read `evaluation.keywords` and, when
 * empty, relinked from title and archetype alone. `linkJobKeywordConcepts()`
 * clears the job's rows before inserting, so that thin path is a *replace* — fine
 * when it meant "this job has no evaluation yet, seed it", destructive now that
 * fast-v2 evaluations legitimately carry no keywords and the job may already hold
 * rich links from a legacy evaluation or from Application Preparation.
 *
 * So: link richly whenever there are keywords, seed title and archetype only when
 * the job has nothing at all, and otherwise leave what is there alone.
 */
function syncJobKeywordConcepts(jobId: string, job: JobRecord): string[] {
  const signals = getEffectiveKeywordSignals(jobId);
  const keywords = toKeywordPhrases(signals);

  if (keywords.length > 0) {
    const preparation = getApplicationPreparation(jobId);
    const evaluation = getEvaluationByJobId(jobId);
    const fromPreparation = (preparation?.keywordSignals.length ?? 0) > 0;
    linkJobKeywordConcepts(
      jobId,
      fromPreparation ? preparation!.evaluationId : evaluation?.id ?? null,
      [job.title, job.roleArchetype, ...keywords],
      fromPreparation ? "application_preparation" : "job_evaluation"
    );
    return keywords;
  }

  if (getJobConceptIds(jobId).size === 0) {
    linkJobKeywordConcepts(jobId, null, [job.title, job.roleArchetype], "job_status");
  }
  return [];
}

export function getEffectiveKeywordSignals(jobId: string): JobKeywordSignal[] {
  const job = getJobById(jobId);
  if (!job) return [];
  return resolveEffectiveKeywordSignals({
    preparation: getApplicationPreparation(jobId) ?? null,
    evaluation: getEvaluationByJobId(jobId) ?? null,
    job,
  });
}

/** Effective keywords as plain phrases. */
export function getEffectiveKeywords(jobId: string): string[] {
  return toKeywordPhrases(getEffectiveKeywordSignals(jobId));
}

// ─── External integrations (PRD v0.2.1 §61–§63) ────────────────────────────

type ExternalIntegrationRow = {
  id: string;
  provider: string;
  auth_type: string;
  credential: string;
  account_label: string;
  connection_status: string;
  enabled: number;
  metadata_json: string;
  last_tested_at: string | null;
  created_at: string;
  updated_at: string;
};

/**
 * Masked on the way out, always. There is deliberately no query that returns the
 * raw credential to a caller that might serialize it — server code that needs the
 * real value calls getIntegrationCredential() explicitly, which is easy to audit.
 */
function mapExternalIntegration(row: ExternalIntegrationRow): ExternalIntegrationRecord {
  return {
    id: row.id,
    provider: row.provider as IntegrationProvider,
    authType: row.auth_type,
    maskedCredential: maskApiKey(row.credential),
    hasCredential: row.credential.length > 0,
    accountLabel: row.account_label,
    connectionStatus: (row.connection_status || "not_connected") as IntegrationConnectionStatus,
    enabled: row.enabled === 1,
    metadata: parseJson<Record<string, JsonValue>>(row.metadata_json || "{}"),
    lastTestedAt: row.last_tested_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function getIntegration(provider: IntegrationProvider): ExternalIntegrationRecord | undefined {
  const row = getDatabase()
    .prepare("select * from external_integrations where provider = @provider")
    .get({ provider }) as ExternalIntegrationRow | undefined;
  return row ? mapExternalIntegration(row) : undefined;
}

export function getIntegrations(): ExternalIntegrationRecord[] {
  const rows = getDatabase()
    .prepare("select * from external_integrations order by provider")
    .all() as ExternalIntegrationRow[];
  return rows.map(mapExternalIntegration);
}

/**
 * The raw credential, for server-side use against the provider only.
 * Never return this from a server action or put it in a page payload.
 */
export function getIntegrationCredential(provider: IntegrationProvider): string {
  const row = getDatabase()
    .prepare("select credential from external_integrations where provider = @provider")
    .get({ provider }) as { credential: string } | undefined;
  return row?.credential ?? "";
}

export function saveIntegrationCredential(input: {
  provider: IntegrationProvider;
  credential: string;
  accountLabel?: string;
}) {
  const stored = getIntegrationCredential(input.provider);
  // The client may echo back the mask rather than a real key — that means
  // "unchanged", not "set my key to a row of bullets".
  const credential = resolveMaskedKey(input.credential.trim(), stored);

  getDatabase()
    .prepare(
      `update external_integrations set
        credential = @credential,
        account_label = @accountLabel,
        -- A new key has not been tested yet; saying otherwise would let a stale
        -- "connected" badge outlive the credential that earned it.
        connection_status = case when @credential = '' then 'not_connected' else connection_status end,
        enabled = case when @credential = '' then 0 else enabled end,
        updated_at = current_timestamp
      where provider = @provider`
    )
    .run({
      provider: input.provider,
      credential,
      accountLabel: input.accountLabel ?? "",
    });

  logActivity("integration", input.provider, credential ? "Integration credential saved" : "Integration disconnected", {});
}

export function saveIntegrationTestResult(input: {
  provider: IntegrationProvider;
  status: IntegrationConnectionStatus;
  accountLabel?: string;
  metadata?: Record<string, JsonValue>;
}) {
  // A test reports connection facts — workspace and user ids — and knows nothing
  // about the settings stored beside them. Writing its metadata wholesale erased
  // the Clay enrichment routine and the auto-enrich flag, so testing a working
  // connection silently switched enrichment off. Merge, the way
  // saveIntegrationMetadata does.
  const merged = input.metadata
    ? JSON.stringify({ ...(getIntegration(input.provider)?.metadata ?? {}), ...input.metadata })
    : "";

  getDatabase()
    .prepare(
      `update external_integrations set
        connection_status = @status,
        account_label = coalesce(nullif(@accountLabel, ''), account_label),
        metadata_json = coalesce(nullif(@metadataJson, ''), metadata_json),
        enabled = case when @status = 'connected' then 1 else 0 end,
        last_tested_at = current_timestamp,
        updated_at = current_timestamp
      where provider = @provider`
    )
    .run({
      provider: input.provider,
      status: input.status,
      accountLabel: input.accountLabel ?? "",
      metadataJson: merged,
    });
}

/** Merge keys into an integration's metadata, leaving the rest untouched. */
export function saveIntegrationMetadata(provider: IntegrationProvider, patch: Record<string, JsonValue>) {
  const current = getIntegration(provider)?.metadata ?? {};
  getDatabase()
    .prepare("update external_integrations set metadata_json = @json, updated_at = current_timestamp where provider = @provider")
    .run({ provider, json: JSON.stringify({ ...current, ...patch }) });
}

export function disconnectIntegration(provider: IntegrationProvider) {
  getDatabase()
    .prepare(
      `update external_integrations set
        credential = '', account_label = '', connection_status = 'not_connected',
        enabled = 0, metadata_json = '{}', last_tested_at = null,
        updated_at = current_timestamp
      where provider = @provider`
    )
    .run({ provider });
  logActivity("integration", provider, "Integration disconnected", {});
}

// ─── Contacts (PRD v0.2.1 §36–§38, §56) ────────────────────────────────────

type ContactRow = {
  id: string; name: string; first_name: string; last_name: string; title: string;
  company: string; company_domain: string; linkedin_url: string; work_email: string;
  source_provider: string; source_record_id: string; profile_confidence: string;
  email_confidence: string; notes: string; created_at: string; updated_at: string;
};

type JobContactLinkRow = {
  id: string; job_id: string; contact_id: string; contact_role: string;
  relevance_score: number; relevance_reason_json: string; status: string;
  last_contacted_at: string | null; responded_at: string | null;
  created_at: string; updated_at: string;
};

function mapContact(row: ContactRow): ContactRecord {
  return {
    id: row.id, name: row.name, firstName: row.first_name, lastName: row.last_name,
    title: row.title, company: row.company, companyDomain: row.company_domain,
    linkedinUrl: row.linkedin_url, workEmail: row.work_email,
    sourceProvider: row.source_provider, sourceRecordId: row.source_record_id,
    profileConfidence: row.profile_confidence, emailConfidence: row.email_confidence,
    notes: row.notes, createdAt: row.created_at, updatedAt: row.updated_at,
  };
}

function mapJobContactLink(row: JobContactLinkRow): JobContactLinkRecord {
  return {
    id: row.id, jobId: row.job_id, contactId: row.contact_id,
    contactRole: row.contact_role as ContactRole,
    relevanceScore: row.relevance_score,
    relevanceReasons: parseJson<string[]>(row.relevance_reason_json || "[]"),
    status: row.status as ContactStatus,
    lastContactedAt: row.last_contacted_at, respondedAt: row.responded_at,
    createdAt: row.created_at, updatedAt: row.updated_at,
  };
}

/** True when this person has been forgotten and must not be recreated (§37). */
export function isContactSuppressed(contact: Parameters<typeof fingerprintsFor>[0]): boolean {
  const prints = fingerprintsFor(contact);
  if (prints.length === 0) return false;
  const placeholders = prints.map((_, i) => `@f${i}`).join(", ");
  const params = Object.fromEntries(prints.map((print, i) => [`f${i}`, print]));
  const row = getDatabase()
    .prepare(`select 1 as hit from contact_suppressions where identity_fingerprint in (${placeholders}) limit 1`)
    .get(params) as { hit: number } | undefined;
  return Boolean(row);
}

/**
 * Find an existing contact by the §37 priority order, so the same person
 * arriving from a different route does not become a second record.
 */
function findExistingContact(input: ContactInput): ContactRecord | undefined {
  const database = getDatabase();
  if (input.sourceProvider !== "manual" && input.sourceRecordId) {
    const row = database
      .prepare("select * from contacts where source_provider = @p and source_record_id = @r")
      .get({ p: input.sourceProvider, r: input.sourceRecordId }) as ContactRow | undefined;
    if (row) return mapContact(row);
  }
  const linkedin = normalizeLinkedInUrl(input.linkedinUrl);
  if (linkedin) {
    const row = database.prepare("select * from contacts where linkedin_url = @u").get({ u: linkedin }) as ContactRow | undefined;
    if (row) return mapContact(row);
  }
  const email = normalizeEmail(input.workEmail);
  if (email) {
    const row = database.prepare("select * from contacts where work_email = @e").get({ e: email }) as ContactRow | undefined;
    if (row) return mapContact(row);
  }
  return undefined;
}

export class ContactSuppressedError extends Error {
  constructor() {
    super("This person was forgotten. Restore them from Settings before adding them again.");
    this.name = "ContactSuppressedError";
  }
}

/** Upsert a contact, honouring suppression and the dedupe priority. */
export function saveContact(input: ContactInput): ContactRecord {
  if (isContactSuppressed(input)) throw new ContactSuppressedError();

  const normalized = {
    ...input,
    linkedinUrl: normalizeLinkedInUrl(input.linkedinUrl),
    workEmail: normalizeEmail(input.workEmail),
  };
  const existing = findExistingContact(normalized);
  const id = existing?.id ?? normalized.id;

  getDatabase()
    .prepare(
      `insert into contacts (
        id, name, first_name, last_name, title, company, company_domain,
        linkedin_url, work_email, source_provider, source_record_id,
        profile_confidence, email_confidence, notes
      ) values (
        @id, @name, @firstName, @lastName, @title, @company, @companyDomain,
        @linkedinUrl, @workEmail, @sourceProvider, @sourceRecordId,
        @profileConfidence, @emailConfidence, @notes
      )
      on conflict(id) do update set
        name = excluded.name, first_name = excluded.first_name, last_name = excluded.last_name,
        title = excluded.title, company = excluded.company, company_domain = excluded.company_domain,
        -- Never blank a known identifier with an empty one from a thinner source.
        linkedin_url = case when excluded.linkedin_url <> '' then excluded.linkedin_url else contacts.linkedin_url end,
        work_email = case when excluded.work_email <> '' then excluded.work_email else contacts.work_email end,
        profile_confidence = excluded.profile_confidence,
        email_confidence = excluded.email_confidence,
        -- Notes are the user's own writing and a provider refresh carries none,
        -- so the rule above applies here with more force: nothing else in the app
        -- can recover them.
        notes = case when excluded.notes <> '' then excluded.notes else contacts.notes end,
        updated_at = current_timestamp`
    )
    .run({ ...normalized, id });

  const row = getDatabase().prepare("select * from contacts where id = @id").get({ id }) as ContactRow;
  return mapContact(row);
}

export function getContact(contactId: string): ContactRecord | undefined {
  const row = getDatabase().prepare("select * from contacts where id = @id").get({ id: contactId }) as ContactRow | undefined;
  return row ? mapContact(row) : undefined;
}

export function linkContactToJob(input: {
  jobId: string; contactId: string; contactRole: ContactRole;
  relevanceScore: number; relevanceReasons: string[];
}) {
  markJobUserActivity(input.jobId);
  getDatabase()
    .prepare(
      `insert into job_contact_links (id, job_id, contact_id, contact_role, relevance_score, relevance_reason_json)
       values (@id, @jobId, @contactId, @contactRole, @relevanceScore, @reasonsJson)
       on conflict(job_id, contact_id) do update set
         contact_role = excluded.contact_role,
         relevance_score = excluded.relevance_score,
         relevance_reason_json = excluded.relevance_reason_json,
         updated_at = current_timestamp`
    )
    .run({
      id: `link-${input.jobId}-${input.contactId}`,
      jobId: input.jobId, contactId: input.contactId, contactRole: input.contactRole,
      relevanceScore: input.relevanceScore, reasonsJson: JSON.stringify(input.relevanceReasons),
    });
}

/** Contacts for one job, most relevant first. */
export function getJobContacts(jobId: string): JobContact[] {
  const rows = getDatabase()
    .prepare(
      `select c.*, l.id as link_id, l.job_id, l.contact_id, l.contact_role, l.relevance_score,
              l.relevance_reason_json, l.status, l.last_contacted_at, l.responded_at,
              l.created_at as link_created_at, l.updated_at as link_updated_at
       from job_contact_links l join contacts c on c.id = l.contact_id
       where l.job_id = @jobId
       order by l.relevance_score desc, c.name`
    )
    .all({ jobId }) as Array<ContactRow & JobContactLinkRow & { link_id: string; link_created_at: string; link_updated_at: string }>;

  return rows.map((row) => ({
    ...mapContact(row),
    link: mapJobContactLink({ ...row, id: row.link_id, created_at: row.link_created_at, updated_at: row.link_updated_at }),
  }));
}

export function updateJobContactStatus(jobId: string, contactId: string, status: ContactStatus) {
  getDatabase()
    .prepare(
      `update job_contact_links set
        status = @status,
        last_contacted_at = case when @status = 'Contacted' then current_timestamp else last_contacted_at end,
        responded_at = case when @status = 'Responded' then current_timestamp else responded_at end,
        updated_at = current_timestamp
      where job_id = @jobId and contact_id = @contactId`
    )
    .run({ jobId, contactId, status });
}

/** Remove this person from one opportunity, keeping the contact itself. */
export function unlinkContactFromJob(jobId: string, contactId: string) {
  getDatabase().prepare("delete from job_contact_links where job_id = @jobId and contact_id = @contactId").run({ jobId, contactId });
}

/**
 * Delete a contact and everything hanging off them. Cascades handle the links
 * and (from Phase 8) their outreach messages. The person may legitimately be
 * found again by a later search — that is what distinguishes this from Forget.
 */
export function deleteContact(contactId: string) {
  getDatabase().prepare("delete from contacts where id = @id").run({ id: contactId });
  logActivity("contact", contactId, "Contact deleted", {});
}

/**
 * Delete, and remember only enough to honour the request.
 *
 * Fingerprints are one-way, so a later provider result can be recognized and
 * discarded without JST holding the email address or profile URL it was asked to
 * forget. Deliberately no readable identifier is written here.
 */
export function forgetContact(contactId: string) {
  const contact = getContact(contactId);
  if (!contact) return;
  const prints = fingerprintsFor(contact);

  const database = getDatabase();
  const run = database.transaction(() => {
    const stmt = database.prepare(
      "insert or ignore into contact_suppressions (id, identity_fingerprint, source) values (@id, @print, 'user')"
    );
    for (const print of prints) stmt.run({ id: `suppression-${print.slice(0, 24)}`, print });
    database.prepare("delete from contacts where id = @id").run({ id: contactId });
  });
  run();

  logActivity("contact", contactId, "Contact forgotten", { fingerprints: prints.length });
}

export function getSuppressionCount(): number {
  const row = getDatabase().prepare("select count(*) as n from contact_suppressions").get() as { n: number };
  return row.n;
}

/** Lift every suppression. Restores nothing — the details were not kept. */
export function clearContactSuppressions() {
  getDatabase().prepare("delete from contact_suppressions").run();
  logActivity("contact", "suppressions", "Forgotten-contact list cleared", {});
}

// ─── Outreach messages (PRD v0.2.1 §51) ────────────────────────────────────

type OutreachMessageRow = {
  id: string; job_contact_link_id: string; channel: string; subject: string;
  message: string; status: string; provider_used: string; model_used: string;
  created_at: string; updated_at: string;
};

function mapOutreachMessage(row: OutreachMessageRow): OutreachMessageRecord {
  return {
    id: row.id,
    jobContactLinkId: row.job_contact_link_id,
    channel: row.channel as OutreachChannel,
    subject: row.subject,
    message: row.message,
    status: row.status as OutreachMessageStatus,
    providerUsed: row.provider_used,
    modelUsed: row.model_used,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Every draft written to one person about one opportunity. */
export function getOutreachMessages(jobContactLinkId: string): OutreachMessageRecord[] {
  const rows = getDatabase()
    .prepare("select * from outreach_messages where job_contact_link_id = @id order by created_at desc")
    .all({ id: jobContactLinkId }) as OutreachMessageRow[];
  return rows.map(mapOutreachMessage);
}

/** Drafts for every contact on a job, keyed by link id for rendering. */
export function getOutreachMessagesForJob(jobId: string): Map<string, OutreachMessageRecord[]> {
  const rows = getDatabase()
    .prepare(
      `select m.* from outreach_messages m
       join job_contact_links l on l.id = m.job_contact_link_id
       where l.job_id = @jobId order by m.created_at desc`
    )
    .all({ jobId }) as OutreachMessageRow[];

  const byLink = new Map<string, OutreachMessageRecord[]>();
  for (const row of rows) {
    const record = mapOutreachMessage(row);
    const existing = byLink.get(record.jobContactLinkId) ?? [];
    existing.push(record);
    byLink.set(record.jobContactLinkId, existing);
  }
  return byLink;
}

export function saveOutreachMessage(input: OutreachMessageInput) {
  getDatabase()
    .prepare(
      `insert into outreach_messages (
        id, job_contact_link_id, channel, subject, message, status, provider_used, model_used
      ) values (
        @id, @jobContactLinkId, @channel, @subject, @message, @status, @providerUsed, @modelUsed
      )
      on conflict(id) do update set
        channel = excluded.channel,
        subject = excluded.subject,
        message = excluded.message,
        status = excluded.status,
        provider_used = excluded.provider_used,
        model_used = excluded.model_used,
        updated_at = current_timestamp`
    )
    .run(input);
}

/** Edit a draft in place, keeping its provenance. */
export function updateOutreachMessageText(id: string, subject: string, message: string) {
  getDatabase()
    .prepare(
      `update outreach_messages set subject = @subject, message = @message, updated_at = current_timestamp
       where id = @id`
    )
    .run({ id, subject, message });
}

export function deleteOutreachMessage(id: string) {
  getDatabase().prepare("delete from outreach_messages where id = @id").run({ id });
}

export function getJobContactLink(jobId: string, contactId: string): JobContactLinkRecord | undefined {
  const row = getDatabase()
    .prepare("select * from job_contact_links where job_id = @jobId and contact_id = @contactId")
    .get({ jobId, contactId }) as JobContactLinkRow | undefined;
  return row ? mapJobContactLink(row) : undefined;
}

export function saveEvaluationCorrection(input: EvaluationCorrectionInput) {
  markJobUserActivity(input.jobId);
  const database = getDatabase();
  const correction = {
    correctedScore: input.fitScore,
    correctedRecommendation: input.recommendation,
    correctionNote: input.correctionNote,
    correctedAt: new Date().toISOString()
  };

  const save = database.transaction(() => {
    database
      .prepare(
        `update evaluations set
          fit_score = @fitScore,
          score_label = @scoreLabel,
          role_archetype = @roleArchetype,
          summary = @summary,
          strengths_json = @strengthsJson,
          gaps_json = @gapsJson,
          red_flags_json = @redFlagsJson,
          recommendation = @recommendation,
          user_correction_json = @userCorrectionJson
        where job_id = @jobId`
      )
      .run({
        ...input,
        scoreLabel: scoreLabelFor(input.fitScore),
        strengthsJson: JSON.stringify(input.strengths),
        gapsJson: JSON.stringify(input.gaps),
        redFlagsJson: JSON.stringify(input.redFlags),
        userCorrectionJson: JSON.stringify(correction)
      });

    database
      .prepare(
        `update jobs set
          fit_score = @fitScore,
          role_archetype = @roleArchetype,
          recommendation = @recommendation,
          summary = @summary,
          requirement_match_json = @strengthsJson,
          gaps_json = @gapsJson,
          red_flags_json = @redFlagsJson,
          updated_at = current_timestamp
        where id = @jobId`
      )
      .run({
        ...input,
        strengthsJson: JSON.stringify(input.strengths),
        gapsJson: JSON.stringify(input.gaps),
        redFlagsJson: JSON.stringify(input.redFlags)
      });

    database
      .prepare(
        `insert into evaluation_feedback (
          id,
          job_id,
          role_archetype,
          corrected_score,
          corrected_recommendation,
          correction_note
        ) values (
          @id,
          @jobId,
          @roleArchetype,
          @fitScore,
          @recommendation,
          @correctionNote
        )`
      )
      .run({
        id: `feedback-${input.jobId}-${Date.now()}`,
        ...input
      });
  });

  save();
  logActivity("evaluation_feedback", input.jobId, "Evaluation corrected from dashboard", correction);
}

export function saveGeneratedDocument(input: GeneratedDocumentInput) {
  markJobUserActivity(input.jobId);
  getDatabase()
    .prepare(
      `insert or replace into generated_documents (
        id,
        job_id,
        document_type,
        title,
        content,
        pdf_url,
        html_url,
        base_resume,
        generated_date,
        status,
        tailoring_summary,
        keyword_coverage,
        tailoring_plan_json,
        draft_json,
        base_resume_id,
        tailoring_status,
        evidence_audit_json,
        fallback_reason,
        generation_ms,
        provider_used,
        model_used,
        generation_stages_json
      ) values (
        @id,
        @jobId,
        @documentType,
        @title,
        @content,
        @pdfUrl,
        @htmlUrl,
        @baseResume,
        @generatedDate,
        @status,
        @tailoringSummary,
        @keywordCoverage,
        @tailoringPlanJson,
        @draftJson,
        @baseResumeId,
        @tailoringStatus,
        @evidenceAuditJson,
        @fallbackReason,
        @generationMs,
        @providerUsed,
        @modelUsed,
        @generationStagesJson
      )`
    )
    .run({
      ...input,
      tailoringPlanJson: JSON.stringify(input.tailoringPlan),
      baseResumeId: input.baseResumeId ?? "",
      tailoringStatus: input.tailoringStatus ?? "source-only",
      evidenceAuditJson: input.evidenceAuditJson ?? "{}",
      fallbackReason: input.fallbackReason ?? "",
      generationMs: Math.round(input.generationMs ?? 0),
      providerUsed: input.providerUsed ?? "",
      modelUsed: input.modelUsed ?? "",
      generationStagesJson: JSON.stringify(input.generationStages ?? [])
    });

  getDatabase()
    .prepare("update jobs set status = 'Resume generated', recommended_resume = @baseResume, updated_at = current_timestamp where id = @jobId")
    .run({
      jobId: input.jobId,
      baseResume: input.baseResume
    });

  logActivity("generated_document", input.id, `Tailored resume generated for ${input.title}`, {
    jobId: input.jobId,
    baseResume: input.baseResume,
    keywordCoverage: input.keywordCoverage
  });
}

/**
 * Every listing, posting, and source URL on file. The employer-posting lookup
 * uses it to skip a Himalayas listing it has already seen; unlike the dedup
 * keys, it includes `source_url`, which is where a resolved job keeps the
 * Himalayas link.
 */
export function getKnownJobUrls(): Set<string> {
  const rows = getDatabase()
    .prepare("select url, source_url, original_posting_url from jobs")
    .all() as Array<{ url: string; source_url: string; original_posting_url: string }>;
  return new Set(rows.flatMap((r) => [r.url, r.source_url, r.original_posting_url]).filter(Boolean));
}

export function getJobDedupKeys() {
  const rows = getDatabase()
    .prepare("select id, url, source_url, original_posting_url, original_posting_key, company, title, location, status from jobs")
    .all() as Array<{
      id: string;
      url: string;
      source_url: string;
      original_posting_url: string;
      original_posting_key: string;
      company: string;
      title: string;
      location: string;
      status: string;
    }>;

  const urlToIds = new Map<string, string[]>();
  const originalPostingKeyToIds = new Map<string, string[]>();
  const companyRoleLocationToIds = new Map<string, string[]>();
  const companyRoleToIds = new Map<string, string[]>();
  // Ids whose row still blocks the same role from being re-imported; a collision
  // against an id outside this set is a re-post, not a duplicate.
  const openIds = new Set<string>();

  const add = (map: Map<string, string[]>, key: string, id: string) => {
    if (!key) return;
    const existing = map.get(key) ?? [];
    existing.push(id);
    map.set(key, existing);
  };

  for (const row of rows) {
    add(urlToIds, row.url, row.id);
    add(urlToIds, row.original_posting_url, row.id);
    add(originalPostingKeyToIds, row.original_posting_key, row.id);
    add(companyRoleToIds, `${row.company.toLowerCase()}::${row.title.toLowerCase()}`, row.id);
    add(companyRoleLocationToIds, `${row.company.toLowerCase()}::${row.title.toLowerCase()}::${row.location.toLowerCase()}`, row.id);
    if (suppressesRepost(row.status)) openIds.add(row.id);
  }

  return {
    urls: new Set(rows.flatMap((row) => [row.url, row.original_posting_url]).filter(Boolean)),
    companyRoles: new Set(rows.map((row) => `${row.company.toLowerCase()}::${row.title.toLowerCase()}`)),
    companyRoleLocations: new Set(
      rows.map((row) => `${row.company.toLowerCase()}::${row.title.toLowerCase()}::${row.location.toLowerCase()}`)
    ),
    urlToIds,
    originalPostingKeyToIds,
    companyRoleToIds,
    companyRoleLocationToIds,
    openIds
  };
}

export function insertScannedJobs(jobs: ScannedJobInput[]) {
  if (jobs.length === 0) {
    return 0;
  }

  const database = getDatabase();
  const insert = database.prepare(
    `insert or ignore into jobs (
      id,
      company,
      title,
      url,
      source,
      location,
      remote_type,
      date_posted,
      first_seen_date,
      freshness_label,
      raw_description,
      parsed_description,
      status,
      fit_score,
      role_archetype,
      recommendation,
      summary,
      why_it_matches,
      main_concern,
      recommended_resume,
      salary_notes,
      requirement_match_json,
      resume_evidence_json,
      gaps_json,
      red_flags_json
    ) values (
      @id,
      @company,
      @title,
      @url,
      @source,
      @location,
      @remoteType,
      @datePosted,
      @firstSeenDate,
      @freshnessLabel,
      @rawDescription,
      @parsedDescription,
      @status,
      @fitScore,
      @roleArchetype,
      @recommendation,
      @summary,
      @whyItMatches,
      @mainConcern,
      @recommendedResume,
      @salaryNotes,
      @requirementMatchJson,
      @resumeEvidenceJson,
      @gapsJson,
      @redFlagsJson
    )`
  );

  const insertMany = database.transaction((items: ScannedJobInput[]) => {
    let inserted = 0;
    for (const job of items) {
      const result = insert.run({
        ...job,
        remoteType: inferRemoteType(job.location),
        freshnessLabel: freshnessLabelFor(job.datePosted),
        rawDescription: "",
        parsedDescription: "",
        status: "Found",
        fitScore: 0,
        roleArchetype: "Unreviewed",
        recommendation: "Needs review",
        summary: "Discovered by the CareerOps scanner pattern. Evaluate this role before acting.",
        whyItMatches: "Pending evaluation against profile, resume lanes, and constraints.",
        mainConcern: "Not evaluated yet.",
        recommendedResume: "To be selected",
        salaryNotes: "Not captured by scanner.",
        requirementMatchJson: JSON.stringify([]),
        resumeEvidenceJson: JSON.stringify([]),
        gapsJson: JSON.stringify([]),
        redFlagsJson: JSON.stringify([])
      });
      inserted += Number(result.changes);
    }
    return inserted;
  });

  return insertMany(jobs);
}

export type BrowserBoardJobInput = {
  id: string;
  company: string;
  title: string;
  url: string;
  sourceUrl: string;
  originalPostingUrl: string;
  originalPostingKey: string;
  source: BrowserBoardScanType;
  location: string;
  rawDescription: string;
  datePosted: string | null;
  firstSeenDate: string;
  salaryNotes: string;
  isDuplicate: boolean;
  duplicateOf: string[] | null;
  reviewStatus?: "none" | "pending_review";
  postingResolutionStatus?: "resolved" | "needs_resolution";
  postingSearchQuery?: string;
};

export type LinkedInJobInput = Omit<
  BrowserBoardJobInput,
  "source" | "sourceUrl" | "originalPostingUrl" | "originalPostingKey" | "salaryNotes"
>;

export function insertBrowserBoardJobs(jobs: BrowserBoardJobInput[]): { inserted: number; jobIds: string[] } {
  if (jobs.length === 0) return { inserted: 0, jobIds: [] };

  const database = getDatabase();
  const insert = database.prepare(
    `insert or ignore into jobs (
      id, company, title, url, source_url, original_posting_url, original_posting_key, source, location, remote_type,
      date_posted, first_seen_date, freshness_label, raw_description,
      parsed_description, status, fit_score, role_archetype, recommendation,
      summary, why_it_matches, main_concern, recommended_resume, salary_notes,
      requirement_match_json, resume_evidence_json, gaps_json, red_flags_json,
      is_duplicate, duplicate_of, review_status, posting_resolution_status, posting_search_query
    ) values (
      @id, @company, @title, @url, @sourceUrl, @originalPostingUrl, @originalPostingKey, @source, @location, @remoteType,
      @datePosted, @firstSeenDate, @freshnessLabel, @rawDescription,
      '', 'Found', 0, 'Unreviewed', 'Needs review',
      @summary,
      'Pending evaluation against profile, resume lanes, and constraints.',
      'Not evaluated yet.', 'To be selected', @salaryNotes,
      '[]', '[]', '[]', '[]',
      @isDuplicate, @duplicateOf, @reviewStatus, @postingResolutionStatus, @postingSearchQuery
    )`
  );

  const jobIds: string[] = [];
  const insertMany = database.transaction((items: BrowserBoardJobInput[]) => {
    let inserted = 0;
    for (const job of items) {
      const result = insert.run({
        ...job,
        freshnessLabel: freshnessLabelFor(job.datePosted),
        remoteType: inferRemoteType(job.location),
        summary: `Discovered via ${sourceNameForSummary(job.source)} browser scan. Evaluate this role before acting.`,
        salaryNotes: job.salaryNotes || "Not captured by scanner.",
        isDuplicate: job.isDuplicate ? 1 : 0,
        duplicateOf: job.duplicateOf ? JSON.stringify(job.duplicateOf) : null,
        reviewStatus: job.reviewStatus ?? "none",
        postingResolutionStatus: job.postingResolutionStatus ?? "resolved",
        postingSearchQuery: job.postingSearchQuery ?? ""
      });
      if (Number(result.changes) > 0) {
        inserted++;
        jobIds.push(job.id);
      }
    }
    return inserted;
  });

  const inserted = insertMany(jobs);
  return { inserted, jobIds };
}

export function insertLinkedInJobs(jobs: LinkedInJobInput[]): { inserted: number; jobIds: string[] } {
  return insertBrowserBoardJobs(
    jobs.map((job) => ({
      ...job,
      source: "linkedin-claude-scan",
      sourceUrl: job.url,
      originalPostingUrl: "",
      originalPostingKey: "",
      salaryNotes: "Not captured by scanner."
    }))
  );
}

export function getLatestLinkedInImport() {
  return getDatabase()
    .prepare(
      `select id, new_jobs_count, duplicate_count, completed_at
       from scan_runs
       where scan_type = 'linkedin-claude-scan'
       order by started_at desc
       limit 1`
    )
    .get() as
    | { id: string; new_jobs_count: number; duplicate_count: number; completed_at: string | null }
    | undefined;
}

export function getLatestBrowserBoardImport() {
  return getDatabase()
    .prepare(
      `select id, new_jobs_count, duplicate_count, completed_at, scan_type
       from scan_runs
       where scan_type in (
         'linkedin-claude-scan',
         'wellfound-browser-scan',
         'workatastartup-browser-scan',
         'glassdoor-browser-scan',
         'indeed-browser-scan',
         'monster-browser-scan',
         'adzuna-api-scan',
         'email-alert-import',
         'dice-mcp-scan'
       )
       order by started_at desc
       limit 1`
    )
    .get() as
    | {
      id: string;
      new_jobs_count: number;
      duplicate_count: number;
      completed_at: string | null;
      scan_type: string;
    }
    | undefined;
}

export type EmailImportEvidenceInput = {
  id: string;
  jobId: string;
  sourceFilename: string;
  emailSubject: string;
  emailFrom: string;
  emailDate: string;
  extractedSnippet: string;
  candidateLinks: string[];
  confidence: "high" | "medium" | "low";
  extractionNotes: string;
};

export type EmailImportEvidenceRecord = Omit<EmailImportEvidenceInput, "jobId"> & {
  jobId: string;
  createdAt: string;
};

export function saveEmailImportEvidence(items: EmailImportEvidenceInput[]) {
  if (items.length === 0) return;
  const insert = getDatabase().prepare(
    `insert or ignore into job_email_import_evidence (
      id, job_id, source_filename, email_subject, email_from, email_date,
      extracted_snippet, candidate_links_json, confidence, extraction_notes
    ) values (
      @id, @jobId, @sourceFilename, @emailSubject, @emailFrom, @emailDate,
      @extractedSnippet, @candidateLinksJson, @confidence, @extractionNotes
    )`
  );
  const tx = getDatabase().transaction((records: EmailImportEvidenceInput[]) => {
    for (const item of records) {
      insert.run({
        ...item,
        candidateLinksJson: JSON.stringify(item.candidateLinks),
      });
    }
  });
  tx(items);
}

export function getEmailImportEvidence(jobId: string): EmailImportEvidenceRecord[] {
  const rows = getDatabase()
    .prepare(
      `select
        id,
        job_id,
        source_filename,
        email_subject,
        email_from,
        email_date,
        extracted_snippet,
        candidate_links_json,
        confidence,
        extraction_notes,
        created_at
      from job_email_import_evidence
      where job_id = @jobId
      order by created_at desc`
    )
    .all({ jobId }) as Array<{
      id: string;
      job_id: string;
      source_filename: string;
      email_subject: string;
      email_from: string;
      email_date: string;
      extracted_snippet: string;
      candidate_links_json: string;
      confidence: "high" | "medium" | "low";
      extraction_notes: string;
      created_at: string;
    }>;

  return rows.map((row) => ({
    id: row.id,
    jobId: row.job_id,
    sourceFilename: row.source_filename,
    emailSubject: row.email_subject,
    emailFrom: row.email_from,
    emailDate: row.email_date,
    extractedSnippet: row.extracted_snippet,
    candidateLinks: parseJson<string[]>(row.candidate_links_json, []),
    confidence: row.confidence,
    extractionNotes: row.extraction_notes,
    createdAt: row.created_at,
  }));
}

// ─── Pending Email Candidates ────────────────────────────────────────────────

export function savePendingEmailCandidates(candidates: PendingEmailJobCandidateInput[]): void {
  if (candidates.length === 0) return;
  const insert = getDatabase().prepare(
    `insert or ignore into pending_email_job_candidates (
      id, batch_id, email_subject, email_from, email_date, source_filename,
      company, position, location, url, source_url, original_posting_url,
      job_description, salary_notes, snippet, confidence, extraction_notes,
      posting_resolution_status, posting_search_query, candidate_links_json,
      discovered_at, title_match
    ) values (
      @id, @batchId, @emailSubject, @emailFrom, @emailDate, @sourceFilename,
      @company, @position, @location, @url, @sourceUrl, @originalPostingUrl,
      @jobDescription, @salaryNotes, @snippet, @confidence, @extractionNotes,
      @postingResolutionStatus, @postingSearchQuery, @candidateLinksJson,
      @discoveredAt, @titleMatch
    )`
  );
  const tx = getDatabase().transaction((items: PendingEmailJobCandidateInput[]) => {
    for (const c of items) {
      insert.run({ ...c, candidateLinksJson: JSON.stringify(c.candidateLinks) });
    }
  });
  tx(candidates);
}

type PendingEmailCandidateRow = {
  id: string;
  batch_id: string;
  email_subject: string;
  email_from: string;
  email_date: string;
  source_filename: string;
  company: string;
  position: string;
  location: string;
  url: string;
  source_url: string;
  original_posting_url: string;
  job_description: string;
  salary_notes: string;
  snippet: string;
  confidence: "high" | "medium" | "low";
  extraction_notes: string;
  posting_resolution_status: "resolved" | "needs_resolution";
  posting_search_query: string;
  candidate_links_json: string;
  discovered_at: string;
  title_match: "good" | "weak" | "unknown";
  created_at: string;
};

function rowToPendingEmailCandidate(row: PendingEmailCandidateRow): PendingEmailJobCandidate {
  return {
    id: row.id,
    batchId: row.batch_id,
    emailSubject: row.email_subject,
    emailFrom: row.email_from,
    emailDate: row.email_date,
    sourceFilename: row.source_filename,
    company: row.company,
    position: row.position,
    location: row.location,
    url: row.url,
    sourceUrl: row.source_url,
    originalPostingUrl: row.original_posting_url,
    jobDescription: row.job_description,
    salaryNotes: row.salary_notes,
    snippet: row.snippet,
    confidence: row.confidence,
    extractionNotes: row.extraction_notes,
    postingResolutionStatus: row.posting_resolution_status,
    postingSearchQuery: row.posting_search_query,
    candidateLinks: parseJson<string[]>(row.candidate_links_json, []),
    discoveredAt: row.discovered_at,
    titleMatch: row.title_match,
    createdAt: row.created_at,
  };
}

export function getPendingEmailCandidates(): PendingEmailJobCandidate[] {
  const rows = getDatabase()
    .prepare(
      `select * from pending_email_job_candidates
       order by title_match asc, created_at asc`
    )
    .all() as PendingEmailCandidateRow[];
  return rows.map(rowToPendingEmailCandidate);
}

export function countPendingEmailCandidates(): number {
  const row = getDatabase()
    .prepare("select count(*) as n from pending_email_job_candidates")
    .get() as { n: number };
  return row.n;
}

export function getPendingEmailCandidatesByIds(ids: string[]): PendingEmailJobCandidate[] {
  if (ids.length === 0) return [];
  const placeholders = ids.map(() => "?").join(",");
  const rows = getDatabase()
    .prepare(`select * from pending_email_job_candidates where id in (${placeholders})`)
    .all(...ids) as PendingEmailCandidateRow[];
  return rows.map(rowToPendingEmailCandidate);
}

export function deletePendingEmailCandidates(ids: string[]): void {
  if (ids.length === 0) return;
  const placeholders = ids.map(() => "?").join(",");
  getDatabase()
    .prepare(`delete from pending_email_job_candidates where id in (${placeholders})`)
    .run(...ids);
}

export function deleteAllPendingEmailCandidates(): void {
  getDatabase().prepare("delete from pending_email_job_candidates").run();
}

export function insertManualJob(job: {
  id: string;
  company: string;
  title: string;
  url: string;
  rawDescription: string;
  datePosted: string | null;
  firstSeenDate: string;
}) {
  const database = getDatabase();
  const insert = database.prepare(
    `insert or ignore into jobs (
      id,
      company,
      title,
      url,
      source,
      location,
      remote_type,
      date_posted,
      first_seen_date,
      freshness_label,
      raw_description,
      parsed_description,
      status,
      fit_score,
      role_archetype,
      recommendation,
      summary,
      why_it_matches,
      main_concern,
      recommended_resume,
      salary_notes,
      requirement_match_json,
      resume_evidence_json,
      gaps_json,
      red_flags_json
    ) values (
      @id,
      @company,
      @title,
      @url,
      @source,
      @location,
      @remoteType,
      @datePosted,
      @firstSeenDate,
      @freshnessLabel,
      @rawDescription,
      @parsedDescription,
      @status,
      @fitScore,
      @roleArchetype,
      @recommendation,
      @summary,
      @whyItMatches,
      @mainConcern,
      @recommendedResume,
      @salaryNotes,
      @requirementMatchJson,
      @resumeEvidenceJson,
      @gapsJson,
      @redFlagsJson
    )`
  );

  const result = insert.run({
    ...job,
    source: "manual",
    location: "Not specified",
    remoteType: "Not specified",
    freshnessLabel: "New today",
    parsedDescription: "",
    status: "Found",
    fitScore: 0,
    roleArchetype: "Unreviewed",
    recommendation: "Needs review",
    summary: "Manually added. Evaluate this role before acting.",
    whyItMatches: "Pending evaluation against profile, resume lanes, and constraints.",
    mainConcern: "Not evaluated yet.",
    recommendedResume: "To be selected",
    salaryNotes: "Not captured.",
    requirementMatchJson: JSON.stringify([]),
    resumeEvidenceJson: JSON.stringify([]),
    gapsJson: JSON.stringify([]),
    redFlagsJson: JSON.stringify([])
  });

  markJobUserActivity(job.id);
  return Number(result.changes);
}

export function recordScanRun(run: ScanRunRecord) {
  getDatabase()
    .prepare(
      `insert into scan_runs (
        id,
        status,
        started_at,
        completed_at,
        companies_scanned,
        skipped_companies,
        total_jobs_found,
        filtered_count,
        duplicate_count,
        new_jobs_count,
        errors_json,
        scan_type,
        trigger,
        freshness_window_hours,
        fresh_count,
        unknown_date_count,
        stale_filtered_count,
        repost_count
      ) values (
        @id,
        @status,
        @startedAt,
        @completedAt,
        @companiesScanned,
        @skippedCompanies,
        @totalJobsFound,
        @filteredCount,
        @duplicateCount,
        @newJobsCount,
        @errorsJson,
        @scanType,
        @trigger,
        @freshnessWindowHours,
        @freshCount,
        @unknownDateCount,
        @staleFilteredCount,
        @repostCount
      )`
    )
    .run({
      ...run,
      errorsJson: JSON.stringify(run.errors),
      scanType: run.scanType ?? "careerops",
      trigger: run.trigger ?? "manual",
      freshnessWindowHours: run.freshnessWindowHours ?? 72,
      freshCount: run.freshCount ?? run.newJobsCount,
      unknownDateCount: run.unknownDateCount ?? 0,
      staleFilteredCount: run.staleFilteredCount ?? 0,
      repostCount: run.repostCount ?? 0
    });

  logActivity("scan", run.id, scanActivityLabel(run), {
    companiesScanned: run.companiesScanned,
    newJobs: run.newJobsCount,
    duplicates: run.duplicateCount,
    errors: run.errors.length
  });
}

export function logActivity(entityType: string, entityId: string, action: string, details: Record<string, unknown>) {
  if ((entityType === "job" && (action === "Job details updated manually" || action === "Job posting resolution updated" || action === "Application preparation saved" || action.startsWith("Job evaluated:")))
    || ["application", "application_answers", "company_research", "outreach", "gap_response"].includes(entityType)) {
    markJobUserActivity(entityId);
  }
  getDatabase()
    .prepare(
      `insert into activity_log (id, entity_type, entity_id, action, timestamp, details_json)
       values (@id, @entityType, @entityId, @action, @timestamp, @detailsJson)`
    )
    .run({
      id: `${entityType}-${entityId}-${Date.now()}-${randomUUID().slice(0, 8)}`,
      entityType,
      entityId,
      action,
      timestamp: new Date().toISOString(),
      detailsJson: JSON.stringify(details)
    });
}

function mapJob(row: JobRow): JobRecord {
  // Adzuna rows saved before 0.21.0 hold a click-tracking link; present the
  // listing page instead, without rewriting the stored row.
  return presentAdzunaLinks({
    id: row.id,
    company: row.company,
    title: row.title,
    url: row.url,
    sourceUrl: row.source_url ?? "",
    originalPostingUrl: row.original_posting_url ?? "",
    originalPostingKey: row.original_posting_key ?? "",
    source: row.source,
    location: row.location,
    remoteType: row.remote_type,
    datePosted: row.date_posted,
    firstSeenDate: row.first_seen_date,
    freshnessLabel: row.freshness_label,
    rawDescription: row.raw_description,
    parsedDescription: row.parsed_description,
    status: row.status,
    fitScore: row.fit_score,
    roleArchetype: row.role_archetype,
    recommendation: row.recommendation,
    summary: row.summary,
    whyItMatches: row.why_it_matches,
    mainConcern: row.main_concern,
    recommendedResume: row.recommended_resume,
    salaryNotes: row.salary_notes,
    requirementMatch: parseJson<string[]>(row.requirement_match_json),
    resumeEvidence: parseJson<string[]>(row.resume_evidence_json),
    gaps: parseJson<string[]>(row.gaps_json),
    redFlags: parseJson<string[]>(row.red_flags_json),
    createdAt: row.created_at,
    userActivityAt: row.user_activity_at,
    livenessReason: row.liveness_reason,
    livenessEvidenceUrl: row.liveness_evidence_url,
    cleanupArchiveReason: row.cleanup_archive_reason,
    livenessStatus: row.liveness_status ?? "",
    livenessCheckedAt: row.liveness_checked_at ?? "",
    scopeStatus: row.scope_status ?? "",
    reviewStatus: (row.review_status === "pending_review" ? "pending_review" : "none") as "none" | "pending_review",
    postingResolutionStatus: (row.posting_resolution_status === "needs_resolution" ? "needs_resolution" : "resolved") as "resolved" | "needs_resolution",
    postingSearchQuery: row.posting_search_query ?? "",
    archived: (row.archived ?? 0) === 1,
    isDuplicate: (row.is_duplicate ?? 0) === 1,
    duplicateOf: row.duplicate_of ? (parseJson<string[]>(row.duplicate_of)) : null
  });
}

function getExplicitWorkModes(values: string[]): WorkMode[] {
  return [...new Set(values.filter((value): value is WorkMode => WORK_MODE_VALUES.has(value as WorkMode)))];
}

function normalizeWorkModes(values: string[], workPreferences: string[], remotePreference: string): WorkMode[] {
  const explicit = getExplicitWorkModes(values);
  if (explicit.length > 0) {
    return explicit;
  }

  const inferred = new Set<WorkMode>();
  const normalizedPreferences = workPreferences.map((item) => item.toLowerCase());
  if (remotePreference === "remote-only" || normalizedPreferences.some((item) => item.includes("remote"))) inferred.add("remote");
  if (remotePreference === "local-or-remote" || normalizedPreferences.some((item) => item.includes("hybrid"))) inferred.add("hybrid");
  if (remotePreference === "all" || normalizedPreferences.some((item) => item.includes("on-site") || item.includes("onsite"))) inferred.add("onsite");
  return [...inferred];
}

function mapScanRun(row: ScanRunRow): ScanRunRecord {
  return {
    id: row.id,
    status: row.status,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    companiesScanned: row.companies_scanned,
    skippedCompanies: row.skipped_companies,
    totalJobsFound: row.total_jobs_found,
    filteredCount: row.filtered_count,
    duplicateCount: row.duplicate_count,
    newJobsCount: row.new_jobs_count,
    errors: parseJson<ScanRunErrorEntry[]>(row.errors_json),
    scanType: (row.scan_type ?? "careerops") as ScanRunRecord["scanType"],
    trigger: (row.trigger ?? "manual") as ScanTrigger,
    freshnessWindowHours: (row.freshness_window_hours ?? 72) as FreshnessWindowHours,
    freshCount: row.fresh_count ?? row.new_jobs_count,
    unknownDateCount: row.unknown_date_count ?? 0,
    staleFilteredCount: row.stale_filtered_count ?? 0,
    repostCount: row.repost_count ?? 0
  };
}

function mapEvaluation(row: EvaluationRow): EvaluationRecord {
  const sections = {
    ...parseJson<Partial<EvaluationRecord["sections"]>>(row.sections_json || "{}")
  };

  return {
    id: row.id,
    jobId: row.job_id,
    fitScore: row.fit_score,
    scoreLabel: row.score_label,
    roleArchetype: row.role_archetype,
    summary: row.summary,
    strengths: parseJson<string[]>(row.strengths_json),
    gaps: parseJson<string[]>(row.gaps_json),
    redFlags: parseJson<string[]>(row.red_flags_json),
    recommendation: row.recommendation,
    resumeBaseRecommendation: row.resume_base_recommendation,
    requirementMatch: parseJson<string[]>(row.requirement_match_json),
    resumeEvidence: parseJson<string[]>(row.resume_evidence_json),
    sections: {
      roleSummary: sections.roleSummary ?? [],
      matchWithResume: sections.matchWithResume ?? [],
      levelStrategy: sections.levelStrategy ?? [],
      compensationDemand: sections.compensationDemand ?? [],
      tailoringPlan: sections.tailoringPlan ?? [],
      interviewPlan: sections.interviewPlan ?? [],
      postingLegitimacy: sections.postingLegitimacy ?? []
    },
    legitimacyLabel: row.legitimacy_label,
    keywords: parseJson<string[]>(row.keywords_json || "[]"),
    keywordSignals: parseJson<JobKeywordSignal[]>(row.keyword_signals_json || "[]"),
    userCorrection: parseJson<Record<string, JsonValue>>(row.user_correction_json || "{}"),
    providerUsed: row.provider_used ?? "",
    modelUsed: row.model_used ?? "",
    tokensUsed: row.tokens_used ?? 0,
    generationMs: row.generation_ms ?? 0,
    evaluationVersion: row.evaluation_version || "legacy-v1",
    seniority: row.seniority ?? "",
    domain: row.domain ?? "",
    directionAlignment: row.direction_alignment ?? "",
    confidenceLabel: row.confidence_label ?? "",
    fitComponents: parseJsonOrNull<FitComponents>(row.fit_components_json),
    hardBlockers: parseJson<HardBlocker[]>(row.hard_blockers_json || "[]"),
    requirementsSummary: parseJsonOrNull<RequirementSummary>(row.requirements_summary_json),
    jdHash: row.jd_hash ?? "",
    modelOutput: parseJsonOrNull<FastEvaluationModelOutput>(row.model_output_json),
    completenessWarnings: parseJson<string[]>(row.completeness_warnings_json || "[]"),
    createdAt: row.created_at
  };
}

/**
 * `{}` is the column default for the fast-v2 JSON objects, and an empty object is
 * not a usable `FitComponents` or `RequirementSummary` — legacy rows have simply
 * never had one. Collapse it to null so callers branch on absence rather than on
 * a shape with every field undefined.
 */
function parseJsonOrNull<T>(raw: string | null | undefined): T | null {
  if (!raw || raw === "{}") return null;
  const parsed = parseJson<T | null>(raw);
  return parsed && Object.keys(parsed).length > 0 ? parsed : null;
}

function mapGeneratedDocument(row: GeneratedDocumentRow): GeneratedDocumentRecord {
  return {
    id: row.id,
    jobId: row.jobId,
    company: row.company,
    role: row.role,
    documentType: row.documentType,
    title: row.title,
    content: row.content,
    pdfUrl: row.pdfUrl,
    htmlUrl: row.htmlUrl,
    baseResume: row.baseResume,
    generatedDate: row.generatedDate,
    status: row.status,
    tailoringSummary: row.tailoringSummary,
    keywordCoverage: row.keywordCoverage,
    tailoringPlan: parseJson<string[]>(row.tailoringPlanJson || "[]"),
    draftJson: row.draftJson || "{}",
    baseResumeId: row.baseResumeId || "",
    tailoringStatus: row.tailoringStatus || "source-only",
    evidenceAuditJson: row.evidenceAuditJson || "{}",
    fallbackReason: row.fallbackReason || "",
    generationMs: row.generationMs ?? 0,
    providerUsed: row.providerUsed ?? "",
    modelUsed: row.modelUsed ?? "",
    generationStages: parseJson<GenerationStageTiming[]>(row.generationStagesJson || "[]")
  };
}

export function updateDocumentDraft(id: string, draftJson: string) {
  getDatabase()
    .prepare("update generated_documents set draft_json = @draftJson where id = @id")
    .run({ id, draftJson });
}

export function updateDocumentPdf(id: string, html: string, htmlUrl: string, pdfUrl: string, evidenceAuditJson: string) {
  getDatabase()
    .prepare(
      `update generated_documents set
        content = @html,
        html_url = @htmlUrl,
        pdf_url = @pdfUrl,
        evidence_audit_json = @evidenceAuditJson,
        status = 'Ready'
      where id = @id`
    )
    .run({ id, html, htmlUrl, pdfUrl, evidenceAuditJson });
  getDatabase()
    .prepare("update jobs set status = 'Resume generated' where id = (select job_id from generated_documents where id = @id)")
    .run({ id });
}

function scoreLabelFor(score: number) {
  if (score >= 85) return "Strong fit";
  if (score >= 70) return "Review";
  if (score >= 55) return "Selective";
  return "Weak fit";
}

function inferRemoteType(location: string) {
  return location.toLowerCase().includes("remote") ? "Remote" : "Not specified";
}

/**
 * Reads the label from the shared registry instead of an if-chain, which ended
 * in `return "Email"` and so mislabelled every newly added board as Email.
 */
function sourceNameForSummary(source: BrowserBoardJobInput["source"]) {
  return browserBoardSourceLabel(scanTypeToBrowserBoardSource(source));
}

function scanActivityLabel(run: ScanRunRecord) {
  if (run.status === "failed") {
    return "Job scan failed";
  }

  if (run.errors.length > 0) {
    return `Job scan completed with ${run.newJobsCount} new jobs and ${run.errors.length} errors`;
  }

  return `Job scan completed with ${run.newJobsCount} new jobs`;
}

// ─── AI Settings ─────────────────────────────────────────────────────────────

type AISettingsRow = {
  id: string;
  active_provider: string;
  anthropic_api_key: string;
  gemini_api_key: string;
  openai_api_key: string;
  anthropic_model: string;
  gemini_model: string;
  openai_model: string;
  ollama_base_url: string;
  ollama_model: string;
  fallback_provider: string;
  provider_order_json: string;
  provider_enabled_json: string;
  onboarding_dismissed: number;
  onboarding_preferences_confirmed: number;
  brave_search_api_key: string;
  adzuna_app_id: string;
  adzuna_api_key: string;
  resume_writer_provider: string;
  updated_at: string;
};

export function getAISettings(): AISettingsRecord {
  const row = getDatabase().prepare("select * from ai_settings where id = 'singleton'").get() as AISettingsRow | undefined;
  if (!row) {
    return {
      id: "singleton",
      activeProvider: "openai",
      anthropicApiKey: "",
      geminiApiKey: "",
      openaiApiKey: "",
      anthropicModel: "latest-sonnet",
      geminiModel: "latest-flash",
      openaiModel: "latest",
      ollamaBaseUrl: "http://localhost:11434",
      ollamaModel: "llama3.1:8b",
      fallbackProvider: "",
      providerOrderJson: ["openai", "anthropic", "gemini"],
      providerEnabledJson: null,
      onboardingDismissed: false,
      onboardingPreferencesConfirmed: false,
      braveSearchApiKey: "",
      adzunaAppId: "",
      adzunaApiKey: "",
      resumeWriterProvider: "",
      updatedAt: new Date().toISOString()
    };
  }
  let providerOrderJson: AIProviderName[];
  try {
    providerOrderJson = JSON.parse(row.provider_order_json || "[]") as AIProviderName[];
  } catch {
    providerOrderJson = ["openai", "anthropic", "gemini"];
  }
  // An empty string is a row saved before order and membership were split; null tells
  // every reader to keep treating provider_order_json as both.
  let providerEnabledJson: AIProviderName[] | null = null;
  if (row.provider_enabled_json) {
    try {
      providerEnabledJson = JSON.parse(row.provider_enabled_json) as AIProviderName[];
    } catch {
      providerEnabledJson = null;
    }
  }
  return {
    id: row.id,
    activeProvider: row.active_provider as AIProviderName,
    anthropicApiKey: row.anthropic_api_key,
    geminiApiKey: row.gemini_api_key,
    openaiApiKey: row.openai_api_key,
    anthropicModel: row.anthropic_model,
    geminiModel: row.gemini_model,
    openaiModel: row.openai_model,
    ollamaBaseUrl: row.ollama_base_url ?? "http://localhost:11434",
    ollamaModel: row.ollama_model ?? "llama3.1:8b",
    fallbackProvider: row.fallback_provider,
    providerOrderJson,
    providerEnabledJson,
    onboardingDismissed: Boolean(row.onboarding_dismissed),
    onboardingPreferencesConfirmed: Boolean(row.onboarding_preferences_confirmed),
    braveSearchApiKey: row.brave_search_api_key ?? "",
    adzunaAppId: row.adzuna_app_id ?? "",
    adzunaApiKey: row.adzuna_api_key ?? "",
    resumeWriterProvider: (row.resume_writer_provider ?? "") as AIProviderName | "",
    updatedAt: row.updated_at
  };
}

/**
 * Every field not named in `input` keeps its stored value. It used to demand the whole
 * record, so callers hand-copied seventeen fields and coerced anything missing to a
 * falsy default — which is how one caller silently cleared both onboarding flags on
 * every integrations save. Passing only what changed is now the safe default.
 */
export function saveAISettings(input: Partial<AISettingsUpdateInput>) {
  const existing = getAISettings();
  const merged: AISettingsUpdateInput = {
    activeProvider: input.activeProvider ?? existing.activeProvider,
    anthropicApiKey: input.anthropicApiKey ?? existing.anthropicApiKey,
    geminiApiKey: input.geminiApiKey ?? existing.geminiApiKey,
    openaiApiKey: input.openaiApiKey ?? existing.openaiApiKey,
    anthropicModel: input.anthropicModel ?? existing.anthropicModel,
    geminiModel: input.geminiModel ?? existing.geminiModel,
    openaiModel: input.openaiModel ?? existing.openaiModel,
    ollamaBaseUrl: input.ollamaBaseUrl ?? existing.ollamaBaseUrl,
    ollamaModel: input.ollamaModel ?? existing.ollamaModel,
    fallbackProvider: input.fallbackProvider ?? existing.fallbackProvider,
    providerOrderJson: input.providerOrderJson ?? existing.providerOrderJson,
    // `null` is a real value here ("not split yet"), so only an absent key inherits.
    providerEnabledJson: "providerEnabledJson" in input
      ? input.providerEnabledJson ?? null
      : existing.providerEnabledJson,
    onboardingDismissed: input.onboardingDismissed ?? existing.onboardingDismissed,
    onboardingPreferencesConfirmed:
      input.onboardingPreferencesConfirmed ?? existing.onboardingPreferencesConfirmed,
    braveSearchApiKey: input.braveSearchApiKey ?? existing.braveSearchApiKey,
    adzunaAppId: input.adzunaAppId ?? existing.adzunaAppId,
    adzunaApiKey: input.adzunaApiKey ?? existing.adzunaApiKey,
    resumeWriterProvider: input.resumeWriterProvider ?? existing.resumeWriterProvider,
  };
  getDatabase()
    .prepare(
      `update ai_settings set
        active_provider = @activeProvider,
        anthropic_api_key = @anthropicApiKey,
        gemini_api_key = @geminiApiKey,
        openai_api_key = @openaiApiKey,
        anthropic_model = @anthropicModel,
        gemini_model = @geminiModel,
        openai_model = @openaiModel,
        ollama_base_url = @ollamaBaseUrl,
        ollama_model = @ollamaModel,
        fallback_provider = @fallbackProvider,
        provider_order_json = @providerOrderJson,
        provider_enabled_json = @providerEnabledJson,
        onboarding_dismissed = @onboardingDismissed,
        onboarding_preferences_confirmed = @onboardingPreferencesConfirmed,
        brave_search_api_key = @braveSearchApiKey,
        adzuna_app_id = @adzunaAppId,
        adzuna_api_key = @adzunaApiKey,
        resume_writer_provider = @resumeWriterProvider,
        updated_at = current_timestamp
      where id = 'singleton'`
    )
    .run({
      ...merged,
      providerOrderJson: JSON.stringify(merged.providerOrderJson),
      providerEnabledJson: merged.providerEnabledJson === null ? "" : JSON.stringify(merged.providerEnabledJson),
      onboardingDismissed: merged.onboardingDismissed ? 1 : 0,
      onboardingPreferencesConfirmed: merged.onboardingPreferencesConfirmed ? 1 : 0,
      resumeWriterProvider: merged.resumeWriterProvider ?? "",
    });

  // A new key or server is a new account as far as credits go: the exhausted flag
  // described the old one, and leaving it would keep a freshly topped-up provider at
  // the back of the chain behind a banner that is no longer true.
  const credentialChanged: Array<[AIProviderName, string, string]> = [
    ["openai", existing.openaiApiKey, merged.openaiApiKey],
    ["anthropic", existing.anthropicApiKey, merged.anthropicApiKey],
    ["gemini", existing.geminiApiKey, merged.geminiApiKey],
    ["ollama", existing.ollamaBaseUrl, merged.ollamaBaseUrl],
  ];
  for (const [provider, before, after] of credentialChanged) {
    if (before !== after) clearAIProviderStatus(provider);
  }
}

// ─── AI Provider Status ──────────────────────────────────────────────────────

type AIProviderStatusRow = {
  provider: string;
  status: string;
  message: string;
  detected_at: string;
};

/** Providers currently remembered as out of paid credits. */
export function getAIProviderStatuses(): AIProviderStatusRecord[] {
  const rows = getDatabase()
    .prepare("select provider, status, message, detected_at from ai_provider_status order by detected_at")
    .all() as AIProviderStatusRow[];
  return rows.map((row) => ({
    provider: row.provider as AIProviderName,
    status: row.status as AIProviderStatusRecord["status"],
    message: row.message,
    detectedAt: row.detected_at,
  }));
}

export function markAIProviderCreditsExhausted(provider: AIProviderName, message: string) {
  getDatabase()
    .prepare(
      `insert into ai_provider_status (provider, status, message, detected_at)
       values (@provider, 'credits_exhausted', @message, current_timestamp)
       on conflict(provider) do update set status = excluded.status, message = excluded.message`
    )
    .run({ provider, message: message.slice(0, 500) });
}

export function clearAIProviderStatus(provider: AIProviderName) {
  getDatabase().prepare("delete from ai_provider_status where provider = ?").run(provider);
}

/** Deliberately leaves `onboarding_dismissed` alone. It used to clear the flag here,
 *  which meant every resume upload — including a routine replacement years into a
 *  search — reopened the full first-run wizard over the dashboard. Dismissal is the
 *  user's decision and only the user reverses it. */
export function setOnboardingPreferencesConfirmed(confirmed: boolean) {
  getDatabase()
    .prepare(
      `update ai_settings set
        onboarding_preferences_confirmed = @confirmed,
        updated_at = current_timestamp
      where id = 'singleton'`
    )
    .run({ confirmed: confirmed ? 1 : 0 });
}

type AIPromptOverrideRow = {
  prompt_id: string;
  custom_prompt: string;
  updated_at: string;
};

function mapPromptOverride(row: AIPromptOverrideRow): AIPromptOverrideRecord {
  return {
    promptId: row.prompt_id as AIPromptId,
    customPrompt: row.custom_prompt,
    updatedAt: row.updated_at
  };
}

export function getAIPromptOverrides(): AIPromptOverrideRecord[] {
  const rows = getDatabase()
    .prepare("select * from ai_prompt_overrides order by prompt_id")
    .all() as AIPromptOverrideRow[];
  return rows.map(mapPromptOverride);
}

export function getAIPromptOverride(promptId: AIPromptId): AIPromptOverrideRecord | undefined {
  const row = getDatabase()
    .prepare("select * from ai_prompt_overrides where prompt_id = ?")
    .get(promptId) as AIPromptOverrideRow | undefined;
  return row ? mapPromptOverride(row) : undefined;
}

export function saveAIPromptOverride(promptId: AIPromptId, customPrompt: string) {
  getDatabase()
    .prepare(
      `insert into ai_prompt_overrides (prompt_id, custom_prompt)
      values (@promptId, @customPrompt)
      on conflict(prompt_id) do update set
        custom_prompt = excluded.custom_prompt,
        updated_at = current_timestamp`
    )
    .run({ promptId, customPrompt });
  logActivity("ai_prompt", promptId, "AI prompt override updated", {});
}

export function resetAIPromptOverride(promptId: AIPromptId) {
  getDatabase()
    .prepare("delete from ai_prompt_overrides where prompt_id = ?")
    .run(promptId);
  logActivity("ai_prompt", promptId, "AI prompt override reset", {});
}

// ─── Story Bank ───────────────────────────────────────────────────────────────

type StoryRow = {
  id: string;
  title: string;
  situation: string;
  task: string;
  action: string;
  result: string;
  reflection: string;
  skills_json: string;
  themes_json: string;
  tags_json: string;
  source_job_id: string | null;
  // Column keeps its original name; the TypeScript field is `storySource`.
  // Renaming the column would be a data migration for cosmetics, and the values
  // it holds ('evaluation', 'voice-practice', 'interview-prep') were never
  // Block-F-specific in the first place.
  source_block_f: string;
  story_kind: string;
  question_id: string | null;
  prompt_text: string;
  quality_status: string;
  quality_notes: string;
  last_evaluated_at: string | null;
  source_job_company?: string | null;
  source_job_title?: string | null;
  created_at: string;
  updated_at: string;
};

type InterviewQuestionRow = {
  id: string;
  prompt: string;
  category: string;
  source: string;
  active: number;
  created_at: string;
  updated_at: string;
};

type StoryJobLinkRow = {
  story_id: string;
  job_id: string;
  company: string;
  role: string;
  status: string;
  source: string;
};

type TaxonomyConceptRow = {
  id: string;
  label: string;
  normalized_label: string;
  parent_id: string | null;
  depth: number;
  description: string;
  status: string;
  created_from: string;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
  story_count?: number;
  job_count?: number;
};

type TaxonomyAliasRow = {
  id: string;
  concept_id: string;
  raw_phrase: string;
  normalized_phrase: string;
  source: string;
  confidence: number;
  verified_at: string | null;
  created_at: string;
};

type StoryConceptRow = {
  story_id: string;
  raw_keyword: string;
  normalized_keyword: string;
  concept_id: string;
  source: string;
  confidence: number;
  label: string;
  normalized_label: string;
  parent_id: string | null;
  depth: number;
  description: string;
  status: string;
  created_from: string;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
};

type TaxonomyActivityRow = {
  id: string;
  action: string;
  concept_id: string | null;
  related_id: string | null;
  details_json: string;
  actor: string;
  created_at: string;
};

const TAXONOMY_MAX_DEPTH = 5;
const GENERIC_CONCEPTS = new Set([
  "collaboration",
  "communication",
  "leadership",
  "strategy",
  "management",
  "teamwork",
  "execution",
  "planning"
]);

function normalizeKeywordPhrase(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9+#.\s/-]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\bux\b/g, "user experience")
    .trim();
}

function titleCasePhrase(value: string): string {
  const normalized = value.trim().replace(/\s+/g, " ");
  if (!normalized) return "";
  const acronyms = new Set(["ai", "api", "ats", "b2b", "b2c", "crm", "css", "html", "kpi", "ml", "saas", "sql", "ui", "ux"]);
  return normalized
    .split(" ")
    .map((part) => {
      const lower = part.toLowerCase();
      if (acronyms.has(lower)) return lower.toUpperCase();
      if (lower === "and" || lower === "or" || lower === "with") return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

function canonicalConceptLabel(raw: string): string {
  const normalized = normalizeKeywordPhrase(raw);
  if (normalized === "ux" || normalized === "user experience" || normalized === "user-experience") return "User experience";
  if (normalized === "user interview" || normalized === "user interviews" || normalized === "interviewing users") return "User interviews";
  if (normalized === "shadowing" || normalized === "field shadowing") return "Contextual inquiry";
  if (normalized === "contextual inquiries") return "Contextual inquiry";
  if (normalized === "diary study" || normalized === "diary studies") return "Diary studies";
  if (normalized === "ethnographic studies" || normalized === "ethnographic research") return "Ethnographic research";
  return titleCasePhrase(raw);
}

function inferConceptPath(raw: string): string[] {
  const normalized = normalizeKeywordPhrase(raw);
  const label = canonicalConceptLabel(raw);
  const has = (pattern: RegExp) => pattern.test(normalized);

  if (has(/\b(user research|research|interview|diary stud|contextual|ethnograph|shadowing|usability test|survey|quantitative|qualitative)\b/)) {
    if (normalized === "research") return ["Research"];
    if (normalized === "user research") return ["Research", "User research"];
    if (normalized === "qualitative research") return ["Research", "User research", "Qualitative research"];
    if (normalized === "quantitative research") return ["Research", "User research", "Quantitative research"];
    if (has(/\b(survey|quantitative|analytics|experiment|a\/b|ab test|metrics|statistical)\b/)) {
      return ["Research", "User research", "Quantitative research", label].slice(0, TAXONOMY_MAX_DEPTH);
    }
    if (has(/\b(interview|diary stud|contextual|ethnograph|shadowing|qualitative|usability test)\b/)) {
      return ["Research", "User research", "Qualitative research", label].slice(0, TAXONOMY_MAX_DEPTH);
    }
    return ["Research", "User research"].slice(0, TAXONOMY_MAX_DEPTH);
  }

  if (has(/\b(design system|component librar|figma|prototype|wireframe|interaction design|information architecture|visual design|product design|user experience)\b/)) {
    if (normalized === "product design") return ["Design", "Product design"];
    if (normalized === "design systems" || normalized === "design system") return ["Design", "Product design", "Design systems"];
    if (normalized === "user experience") return ["Design", "User experience"];
    if (has(/\b(design system|component librar)\b/)) return ["Design", "Product design", "Design systems", label].slice(0, TAXONOMY_MAX_DEPTH);
    if (has(/\bfigma|prototype|wireframe|visual design|interaction design|information architecture\b/)) return ["Design", "Product design", label].slice(0, TAXONOMY_MAX_DEPTH);
    return ["Design", "Product design"].slice(0, TAXONOMY_MAX_DEPTH);
  }

  if (has(/\b(stakeholder|cross-functional|alignment|facilitation|workshop|communication|influence)\b/)) {
    return ["Collaboration", "Stakeholder management", label].slice(0, TAXONOMY_MAX_DEPTH);
  }

  if (has(/\b(leadership|manager|management|mentoring|coaching|hiring|director|vp|head of|principal|staff)\b/)) {
    return ["Leadership", label].slice(0, TAXONOMY_MAX_DEPTH);
  }

  if (has(/\b(strategy|roadmap|vision|prioritization|planning|go-to-market|business)\b/)) {
    return ["Strategy", label].slice(0, TAXONOMY_MAX_DEPTH);
  }

  if (has(/\b(data|analytics|metric|dashboard|sql|experiment|a\/b|insight)\b/)) {
    return ["Data and analytics", label].slice(0, TAXONOMY_MAX_DEPTH);
  }

  if (has(/\b(engineering|developer|software|architecture|api|frontend|backend|platform|technical)\b/)) {
    return ["Technology", label].slice(0, TAXONOMY_MAX_DEPTH);
  }

  if (has(/\b(healthcare|medical|device|compliance|quality|risk|security|privacy|regulated)\b/)) {
    return ["Domain knowledge", label].slice(0, TAXONOMY_MAX_DEPTH);
  }

  return ["Other keywords", label].slice(0, TAXONOMY_MAX_DEPTH);
}

function mapTaxonomyAlias(row: TaxonomyAliasRow): TaxonomyAliasRecord {
  return {
    id: row.id,
    conceptId: row.concept_id,
    rawPhrase: row.raw_phrase,
    normalizedPhrase: row.normalized_phrase,
    source: row.source,
    confidence: row.confidence,
    verifiedAt: row.verified_at,
    createdAt: row.created_at
  };
}

function mapConceptRow(row: TaxonomyConceptRow, aliases: TaxonomyAliasRecord[] = []): TaxonomyConceptRecord {
  return {
    id: row.id,
    label: row.label,
    normalizedLabel: row.normalized_label,
    parentId: row.parent_id,
    depth: row.depth,
    description: row.description,
    status: row.status === "archived" ? "archived" : row.status === "candidate" ? "candidate" : "active",
    createdFrom: row.created_from,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    archivedAt: row.archived_at,
    aliases,
    storyCount: row.story_count ?? 0,
    jobCount: row.job_count ?? 0,
    path: [],
    children: []
  };
}

function logTaxonomyActivity(action: string, conceptId: string | null, relatedId: string | null, details: Record<string, unknown>, actor = "system") {
  getDatabase()
    .prepare(
      `insert into taxonomy_activity_log (id, action, concept_id, related_id, details_json, actor)
       values (@id, @action, @conceptId, @relatedId, @detailsJson, @actor)`
    )
    .run({
      id: `taxonomy-${Date.now()}-${randomUUID().slice(0, 8)}`,
      action,
      conceptId,
      relatedId,
      detailsJson: JSON.stringify(details),
      actor
    });
}

function findConceptByLabel(label: string, parentId: string | null): TaxonomyConceptRow | undefined {
  return getDatabase()
    .prepare("select * from keyword_concepts where normalized_label = @label and coalesce(parent_id, '') = coalesce(@parentId, '') limit 1")
    .get({ label: normalizeKeywordPhrase(label), parentId }) as TaxonomyConceptRow | undefined;
}

function getConceptDepth(parentId: string | null): number {
  if (!parentId) return 1;
  const row = getDatabase().prepare("select depth from keyword_concepts where id = @parentId").get({ parentId }) as { depth: number } | undefined;
  return Math.min((row?.depth ?? 0) + 1, TAXONOMY_MAX_DEPTH);
}

/**
 * Sources whose concepts are born as 'candidate' rather than 'active'. Machine
 * extraction from job postings (Block E keywords, status-based fallbacks) fills the
 * candidate pool; real user story tags and hand-authored concepts go straight to
 * active. A candidate is promoted the moment it earns a story link or recurs across
 * enough jobs (see promoteConceptWithAncestors / linkJobKeywordConcepts).
 */
const CANDIDATE_CONCEPT_SOURCES = new Set(["job_evaluation", "job_status", "job_evaluation_story"]);

/** Story tags injected purely as UI filler by normalizeTags — never real skills. */
const FILLER_TAG_PHRASES = new Set(["interview prep", "interview answer", "standalone story"]);

function statusForConceptSource(source: string): "active" | "candidate" {
  return CANDIDATE_CONCEPT_SOURCES.has(source) ? "candidate" : "active";
}

const CREDENTIAL_KEYWORD_RE =
  /\b(bachelor|bachelors|master|masters|mba|phd|ph\.?d|doctorate|degree|diploma|ged|associate'?s? degree|certification|certificate|licensure)\b/;
// Role-agnostic seniority-title shape: seniority prefix + generic role noun. Not a
// design/UX word list — the role nouns span industries so a fresh non-design user is
// covered too. Best-effort only; the candidate status is the real safety net.
const SENIORITY_TITLE_RE =
  /^(senior|sr|junior|jr|staff|principal|lead|director|vp|vice president|head of|chief|entry[ -]?level|mid[ -]?level|associate)\b.*\b(designer|engineer|manager|researcher|analyst|developer|scientist|architect|consultant|specialist|director|officer|strategist|marketer|writer|producer|coordinator|administrator|technician|accountant|recruiter|nurse|lead)s?$/;

// Cached and self-invalidating: a cheap count query rebuilds the set only when the
// jobs table changes, so a newly-tracked company starts being blocked without a restart.
let companyNamePhraseCache: { count: number; set: Set<string> } | null = null;
function getCompanyNamePhrases(): Set<string> {
  const count = (getDatabase().prepare("select count(*) as n from jobs").get() as { n: number }).n;
  if (companyNamePhraseCache && companyNamePhraseCache.count === count) return companyNamePhraseCache.set;
  const rows = getDatabase().prepare("select distinct company from jobs").all() as Array<{ company: string }>;
  const set = new Set(rows.map((row) => normalizeKeywordPhrase(row.company)).filter((value) => value.length > 2));
  companyNamePhraseCache = { count, set };
  return set;
}

/**
 * True when a raw keyword should never become a taxonomy concept — credentials, job
 * titles, and the user's own tracked company names. Blocked phrases are dropped from
 * concept/alias creation only; they remain in evaluations.keywords_json and still
 * participate in rawKeywordMatchesHaystack, so job matching and resume tailoring are
 * unaffected.
 */
function isBlockedKeywordPhrase(normalizedPhrase: string): boolean {
  if (!normalizedPhrase) return true;
  if (CREDENTIAL_KEYWORD_RE.test(normalizedPhrase)) return true;
  if (SENIORITY_TITLE_RE.test(normalizedPhrase)) return true;
  if (getCompanyNamePhrases().has(normalizedPhrase)) return true;
  return false;
}

/**
 * Promotes a candidate concept (and any candidate ancestors, so the tree stays
 * connected) to active. No-op for concepts that are already active or archived —
 * archived concepts stay rejected.
 */
function promoteConceptWithAncestors(conceptId: string, reason: string, actor = "system") {
  let current: string | null = conceptId;
  const seen = new Set<string>();
  while (current && !seen.has(current)) {
    seen.add(current);
    const row = getDatabase()
      .prepare("select parent_id, status from keyword_concepts where id = @id")
      .get({ id: current }) as { parent_id: string | null; status: string } | undefined;
    if (!row) break;
    if (row.status === "candidate") {
      getDatabase()
        .prepare("update keyword_concepts set status = 'active', updated_at = current_timestamp where id = @id")
        .run({ id: current });
      logTaxonomyActivity("promoted", current, null, { reason }, actor);
    }
    current = row.parent_id;
  }
}

function ensureConcept(label: string, parentId: string | null, createdFrom: string, status: "active" | "candidate" = "active"): TaxonomyConceptRow {
  const existing = findConceptByLabel(label, parentId);
  if (existing) {
    // Never let a machine re-encounter resurrect an archived (user-rejected) concept.
    // Only an explicit user action restores it (see restoreTaxonomyConcept / saveTaxonomyConcept).
    if (existing.status === "archived" && createdFrom === "user") {
      getDatabase()
        .prepare("update keyword_concepts set status = 'active', archived_at = null, updated_at = current_timestamp where id = @id")
        .run({ id: existing.id });
      logTaxonomyActivity("restored", existing.id, null, { label: existing.label }, "user");
      return { ...existing, status: "active", archived_at: null };
    }
    return existing;
  }

  const id = `concept-${randomUUID()}`;
  const depth = getConceptDepth(parentId);
  getDatabase()
    .prepare(
      `insert into keyword_concepts (
        id, label, normalized_label, parent_id, depth, created_from, status
      ) values (
        @id, @label, @normalizedLabel, @parentId, @depth, @createdFrom, @status
      )`
    )
    .run({
      id,
      label,
      normalizedLabel: normalizeKeywordPhrase(label),
      parentId,
      depth,
      createdFrom,
      status
    });
  logTaxonomyActivity("created", id, parentId, { label, parentId, depth, createdFrom, status }, createdFrom === "user" ? "user" : "system");
  return getDatabase().prepare("select * from keyword_concepts where id = @id").get({ id }) as TaxonomyConceptRow;
}

function ensureConceptPath(path: string[], createdFrom: string, status: "active" | "candidate" = "active"): TaxonomyConceptRow | null {
  let parentId: string | null = null;
  let current: TaxonomyConceptRow | null = null;
  for (const segment of path.slice(0, TAXONOMY_MAX_DEPTH)) {
    const label = segment.trim();
    if (!label) continue;
    // Ancestors of a candidate leaf are created as candidates too; they promote
    // together with the leaf. Existing ancestors keep their current status.
    current = ensureConcept(label, parentId, createdFrom, status);
    parentId = current.id;
  }
  return current;
}

function ensureAlias(conceptId: string, rawPhrase: string, source: string, confidence = 0.75) {
  const normalized = normalizeKeywordPhrase(rawPhrase);
  if (!normalized) return;
  getDatabase()
    .prepare(
      `insert into keyword_aliases (
        id, concept_id, raw_phrase, normalized_phrase, source, confidence, verified_at
      ) values (
        @id, @conceptId, @rawPhrase, @normalizedPhrase, @source, @confidence, @verifiedAt
      )
      on conflict(normalized_phrase) do update set
        concept_id = excluded.concept_id,
        raw_phrase = excluded.raw_phrase,
        source = case when keyword_aliases.source = 'user' then keyword_aliases.source else excluded.source end,
        confidence = max(keyword_aliases.confidence, excluded.confidence)`
    )
    .run({
      id: `alias-${randomUUID()}`,
      conceptId,
      rawPhrase,
      normalizedPhrase: normalized,
      source,
      confidence,
      verifiedAt: source === "user" ? new Date().toISOString() : null
    });
}

function conceptForKeyword(rawKeyword: string, source: string): TaxonomyConceptRow | null {
  const normalized = normalizeKeywordPhrase(rawKeyword);
  if (!normalized) return null;
  const alias = getDatabase()
    .prepare(
      `select keyword_concepts.*
       from keyword_aliases
       join keyword_concepts on keyword_concepts.id = keyword_aliases.concept_id
       where keyword_aliases.normalized_phrase = @normalized
       limit 1`
    )
    .get({ normalized }) as TaxonomyConceptRow | undefined;
  if (alias) return alias;

  // Filler and blocked phrases (credentials, job titles, company names) never mint a
  // concept. User- and story-sourced keywords bypass the blocklist so a deliberate tag
  // is always honored.
  const fromUserOrStory = source === "user" || source === "story_tag";
  if (FILLER_TAG_PHRASES.has(normalized)) return null;
  if (!fromUserOrStory && isBlockedKeywordPhrase(normalized)) return null;

  const status = statusForConceptSource(source);
  const concept = ensureConceptPath(inferConceptPath(rawKeyword), source, status);
  if (concept) ensureAlias(concept.id, rawKeyword, source, 0.75);
  return concept;
}

function linkStoryConcepts(storyId: string, rawKeywords: string[], source = "story_tag") {
  const unique = Array.from(new Set(rawKeywords.map((item) => item.trim()).filter(Boolean)));
  getDatabase().prepare("delete from story_keyword_concepts where story_id = @storyId").run({ storyId });
  const stmt = getDatabase().prepare(
    `insert or ignore into story_keyword_concepts (
      story_id, raw_keyword, normalized_keyword, concept_id, source, confidence
    ) values (
      @storyId, @rawKeyword, @normalizedKeyword, @conceptId, @source, @confidence
    )`
  );
  for (const rawKeyword of unique) {
    const concept = conceptForKeyword(rawKeyword, source);
    if (!concept) continue;
    stmt.run({
      storyId,
      rawKeyword,
      normalizedKeyword: normalizeKeywordPhrase(rawKeyword),
      conceptId: concept.id,
      source,
      confidence: 0.75
    });
    // A story link is the strongest possible signal — promote the concept (and its
    // candidate ancestors) into the curated active taxonomy.
    promoteConceptWithAncestors(concept.id, "story_link");
  }
}

/** Distinct-job threshold at which a recurring candidate concept auto-promotes to active. */
const CANDIDATE_JOB_PROMOTION_THRESHOLD = 3;

function linkJobKeywordConcepts(jobId: string, evaluationId: string | null, rawKeywords: string[], source = "job_evaluation") {
  const unique = Array.from(new Set(rawKeywords.map((item) => item.trim()).filter(Boolean)));
  getDatabase().prepare("delete from job_keyword_concepts where job_id = @jobId").run({ jobId });
  const stmt = getDatabase().prepare(
    `insert or ignore into job_keyword_concepts (
      job_id, evaluation_id, raw_keyword, normalized_keyword, concept_id, source, confidence
    ) values (
      @jobId, @evaluationId, @rawKeyword, @normalizedKeyword, @conceptId, @source, @confidence
    )`
  );
  for (const rawKeyword of unique) {
    const concept = conceptForKeyword(rawKeyword, source);
    if (!concept) continue;
    stmt.run({
      jobId,
      evaluationId,
      rawKeyword,
      normalizedKeyword: normalizeKeywordPhrase(rawKeyword),
      conceptId: concept.id,
      source,
      confidence: 0.75
    });
    // Recurrence across enough distinct jobs signals a genuinely relevant concept.
    if (concept.status === "candidate") {
      const jobCount = getDatabase()
        .prepare("select count(distinct job_id) as n from job_keyword_concepts where concept_id = @conceptId")
        .get({ conceptId: concept.id }) as { n: number };
      if (jobCount.n >= CANDIDATE_JOB_PROMOTION_THRESHOLD) {
        promoteConceptWithAncestors(concept.id, "job_recurrence");
      }
    }
  }
}

function getConceptAncestorIds(conceptIds: string[]): Set<string> {
  const all = new Set<string>(conceptIds);
  const queue = [...conceptIds];
  const stmt = getDatabase().prepare("select parent_id from keyword_concepts where id = @id");
  while (queue.length > 0) {
    const id = queue.pop();
    if (!id) continue;
    const row = stmt.get({ id }) as { parent_id: string | null } | undefined;
    if (row?.parent_id && !all.has(row.parent_id)) {
      all.add(row.parent_id);
      queue.push(row.parent_id);
    }
  }
  return all;
}

function getStoryConceptIds(storyId: string): Set<string> {
  const rows = getDatabase()
    .prepare("select concept_id from story_keyword_concepts where story_id = @storyId")
    .all({ storyId }) as Array<{ concept_id: string }>;
  return getConceptAncestorIds(rows.map((row) => row.concept_id));
}

function getJobConceptIds(jobId: string): Set<string> {
  const rows = getDatabase()
    .prepare("select concept_id from job_keyword_concepts where job_id = @jobId")
    .all({ jobId }) as Array<{ concept_id: string }>;
  return getConceptAncestorIds(rows.map((row) => row.concept_id));
}

function hasSpecificConceptOverlap(a: Set<string>, b: Set<string>): boolean {
  const rows = getDatabase()
    .prepare(`select id, normalized_label, depth from keyword_concepts where id in (${Array.from(new Set([...a, ...b])).map(() => "?").join(",") || "''"})`)
    .all(...Array.from(new Set([...a, ...b]))) as Array<{ id: string; normalized_label: string; depth: number }>;
  const meta = new Map(rows.map((row) => [row.id, row]));
  for (const id of a) {
    if (!b.has(id)) continue;
    const row = meta.get(id);
    if (!row) continue;
    if (row.depth > 1 || !GENERIC_CONCEPTS.has(row.normalized_label)) return true;
  }
  return false;
}

function rawKeywordMatchesHaystack(rawKeywords: string[], haystackParts: string[]): boolean {
  const haystack = haystackParts.map(normalizeKeywordPhrase).join(" ");
  return rawKeywords.some((keyword) => {
    const normalized = normalizeKeywordPhrase(keyword);
    return normalized.length > 4 && !GENERIC_CONCEPTS.has(normalized) && haystack.includes(normalized);
  });
}

/**
 * Auto-links a story to eligible application positions (Applied, Recruiter responded,
 * Interviewing) whose title/role archetype/ATS keywords overlap with the story's tags.
 * Positions the user has only found, reviewed, or generated a resume for are never
 * matched. Existing links (manual or auto) are left untouched — this only adds new ones.
 */
function autoMatchJobsForStory(storyId: string, tags: string[]) {
  if (tags.length === 0) return;
  linkStoryConcepts(storyId, tags, "story_tag");
  const storyConcepts = getStoryConceptIds(storyId);
  if (storyConcepts.size === 0) return;
  const eligibleJobs = getInterviewAssignmentJobs();
  if (eligibleJobs.length === 0) return;

  const stmt = getDatabase().prepare(
    "insert or ignore into story_job_links (story_id, job_id, source) values (@storyId, @jobId, 'auto')"
  );
  for (const application of eligibleJobs) {
    const job = getJobById(application.jobId);
    if (!job) continue;
    const jobKeywords = syncJobKeywordConcepts(application.jobId, job);
    const jobConcepts = getJobConceptIds(application.jobId);
    if (hasSpecificConceptOverlap(storyConcepts, jobConcepts) || rawKeywordMatchesHaystack(tags, [job.title, job.roleArchetype, ...jobKeywords])) {
      stmt.run({ storyId, jobId: application.jobId });
    }
  }
}

/**
 * Auto-links existing stories to a job the moment it becomes an eligible application
 * position. Called from updateApplicationStatus whenever a job's status enters
 * Applied, Recruiter responded, or Interviewing.
 */
function autoMatchStoriesForJob(jobId: string) {
  const job = getJobById(jobId);
  if (!job) return;
  const jobKeywords = syncJobKeywordConcepts(jobId, job);
  const jobConcepts = getJobConceptIds(jobId);
  if (jobConcepts.size === 0) return;

  const rows = getDatabase().prepare("select id, tags_json from story_bank").all() as Array<{ id: string; tags_json: string }>;
  if (rows.length === 0) return;

  const stmt = getDatabase().prepare(
    "insert or ignore into story_job_links (story_id, job_id, source) values (@storyId, @jobId, 'auto')"
  );
  for (const row of rows) {
    const tags = parseJson<string[]>(row.tags_json || "[]", []);
    if (tags.length > 0 && getStoryConceptIds(row.id).size === 0) {
      linkStoryConcepts(row.id, tags, "story_tag");
    }
    const storyConcepts = getStoryConceptIds(row.id);
    if (hasSpecificConceptOverlap(storyConcepts, jobConcepts) || rawKeywordMatchesHaystack(tags, [job.title, job.roleArchetype, ...jobKeywords])) {
      stmt.run({ storyId: row.id, jobId });
    }
  }
}

/**
 * Existing core stories (never evaluation-suggestion rows) that plausibly answer this
 * job's interview questions, ranked by taxonomy-concept / raw-keyword overlap. Powers
 * the "you may already have a story for this role" review panel on the job page, so a
 * user can link an existing story instead of drafting a duplicate. Read-only except for
 * lazily backfilling concept links; it does not create story_job_links itself.
 */
export function getMatchingStoriesForJob(jobId: string): Array<{
  id: string;
  title: string;
  qualityStatus: StoryQualityStatus;
  alreadyLinked: boolean;
}> {
  const job = getJobById(jobId);
  if (!job) return [];
  const jobKeywords = syncJobKeywordConcepts(jobId, job);
  const jobConcepts = getJobConceptIds(jobId);

  const linkedRows = getDatabase()
    .prepare("select story_id from story_job_links where job_id = @jobId")
    .all({ jobId }) as Array<{ story_id: string }>;
  const linked = new Set(linkedRows.map((row) => row.story_id));

  const rows = getDatabase()
    .prepare(
      "select id, title, tags_json, quality_status, situation, task, action, result from story_bank where story_kind <> 'evaluation_suggestion'"
    )
    .all() as Array<Pick<StoryRow, "id" | "title" | "tags_json" | "quality_status" | "situation" | "task" | "action" | "result">>;

  const matches: Array<{ id: string; title: string; qualityStatus: StoryQualityStatus; alreadyLinked: boolean }> = [];
  for (const row of rows) {
    const tags = parseJson<string[]>(row.tags_json || "[]", []);
    if (tags.length > 0 && getStoryConceptIds(row.id).size === 0) {
      linkStoryConcepts(row.id, tags, "story_tag");
    }
    const overlap =
      hasSpecificConceptOverlap(getStoryConceptIds(row.id), jobConcepts) ||
      rawKeywordMatchesHaystack(tags, [job.title, job.roleArchetype, ...jobKeywords]);
    if (overlap) {
      matches.push({
        id: row.id,
        title: row.title,
        qualityStatus: inferQualityStatus(row),
        alreadyLinked: linked.has(row.id)
      });
    }
  }
  // Already-linked first (so the user sees existing coverage), then by title.
  return matches.sort((a, b) => Number(b.alreadyLinked) - Number(a.alreadyLinked) || a.title.localeCompare(b.title));
}

/** Manually links or unlinks a single existing story to a job (source 'manual'). */
export function setStoryJobLink(storyId: string, jobId: string, linked: boolean) {
  markJobUserActivity(jobId);
  if (linked) {
    getDatabase()
      .prepare("insert or ignore into story_job_links (story_id, job_id, source) values (@storyId, @jobId, 'manual')")
      .run({ storyId, jobId });
  } else {
    getDatabase().prepare("delete from story_job_links where story_id = @storyId and job_id = @jobId").run({ storyId, jobId });
  }
  logActivity("story_bank", storyId, linked ? "Story linked to job" : "Story unlinked from job", { jobId });
}

const STORY_KIND_VALUES = new Set<StoryKind>(["answered_question", "standalone_story", "evaluation_suggestion"]);
const STORY_QUALITY_VALUES = new Set<StoryQualityStatus>(["ready", "needs_detail", "missing_result"]);

function coerceStoryKind(value: string | null | undefined): StoryKind {
  return STORY_KIND_VALUES.has(value as StoryKind) ? (value as StoryKind) : "standalone_story";
}

function inferQualityStatus(row: Pick<StoryRow, "situation" | "task" | "action" | "result" | "quality_status">): StoryQualityStatus {
  if (STORY_QUALITY_VALUES.has(row.quality_status as StoryQualityStatus)) {
    return row.quality_status as StoryQualityStatus;
  }
  if (!row.result.trim()) return "missing_result";
  if (!row.situation.trim() || !row.task.trim() || !row.action.trim()) return "needs_detail";
  return "ready";
}

function assessStoryInput(input: Pick<StoryInput, "situation" | "task" | "action" | "result">): { status: StoryQualityStatus; notes: string } {
  if (!input.result.trim()) {
    return { status: "missing_result", notes: "Add a concrete outcome or impact before using this in an interview." };
  }
  if (!input.situation.trim() || !input.task.trim() || !input.action.trim()) {
    return { status: "needs_detail", notes: "Add missing STAR details before using this in an interview." };
  }
  return { status: "ready", notes: "" };
}

function normalizeTags(input: Pick<StoryInput, "tags" | "skills" | "themes" | "storyKind">, limit = 8): string[] {
  const seen = new Set<string>();
  const source = [...(input.tags ?? []), ...input.skills, ...input.themes];
  for (const item of source) {
    const normalized = item.trim().replace(/\s+/g, " ");
    if (normalized) seen.add(normalized);
    if (seen.size >= limit) break;
  }
  if (seen.size === 0) {
    seen.add(input.storyKind === "standalone_story" ? "standalone story" : "interview answer");
  }
  if (seen.size === 1) {
    seen.add("interview prep");
  }
  return Array.from(seen).slice(0, limit);
}

function ensureTaxonomyForStories(rows: Array<Pick<StoryRow, "id" | "tags_json" | "skills_json" | "themes_json" | "story_kind">>) {
  if (rows.length === 0) return;
  const existing = getDatabase().prepare("select story_id from story_keyword_concepts").all() as Array<{ story_id: string }>;
  const alreadyMapped = new Set(existing.map((row) => row.story_id));
  for (const row of rows) {
    if (alreadyMapped.has(row.id)) continue;
    const tags = parseJson<string[]>(row.tags_json || "[]", []);
    const skills = parseJson<string[]>(row.skills_json || "[]", []);
    const themes = parseJson<string[]>(row.themes_json || "[]", []);
    const rawKeywords = tags.length > 0 ? tags : normalizeTags({ tags: [], skills, themes, storyKind: coerceStoryKind(row.story_kind) });
    linkStoryConcepts(row.id, rawKeywords, "story_tag");
  }
}

function mapInterviewQuestion(row: InterviewQuestionRow): InterviewQuestionRecord {
  return {
    id: row.id,
    prompt: row.prompt,
    category: row.category,
    source: row.source === "default" ? "default" : "custom",
    active: row.active === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapStory(row: StoryRow): StoryRecord {
  const tags = parseJson<string[]>(row.tags_json || "[]", []);
  const skills = parseJson<string[]>(row.skills_json || "[]", []);
  const themes = parseJson<string[]>(row.themes_json || "[]", []);
  return {
    id: row.id,
    title: row.title,
    situation: row.situation,
    task: row.task,
    action: row.action,
    result: row.result,
    reflection: row.reflection,
    skills,
    themes,
    tags: tags.length > 0 ? tags : normalizeTags({ tags: [], skills, themes, storyKind: coerceStoryKind(row.story_kind) }),
    conceptTags: [],
    rawKeywords: tags,
    sourceJobId: row.source_job_id,
    storySource: row.source_block_f,
    storyKind: coerceStoryKind(row.story_kind),
    questionId: row.question_id,
    promptText: row.prompt_text,
    qualityStatus: inferQualityStatus(row),
    qualityNotes: row.quality_notes,
    lastEvaluatedAt: row.last_evaluated_at,
    sourceJobCompany: row.source_job_company ?? "",
    sourceJobTitle: row.source_job_title ?? "",
    assignedJobs: [],
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function loadStoryConcepts(storyIds: string[]): Map<string, { concepts: TaxonomyConceptRecord[]; rawKeywords: string[] }> {
  if (storyIds.length === 0) return new Map();
  const placeholders = storyIds.map(() => "?").join(",");
  const rows = getDatabase()
    .prepare(
      `select
        story_keyword_concepts.story_id,
        story_keyword_concepts.raw_keyword,
        story_keyword_concepts.normalized_keyword,
        story_keyword_concepts.concept_id,
        story_keyword_concepts.source,
        story_keyword_concepts.confidence,
        keyword_concepts.label,
        keyword_concepts.normalized_label,
        keyword_concepts.parent_id,
        keyword_concepts.depth,
        keyword_concepts.description,
        keyword_concepts.status,
        keyword_concepts.created_from,
        keyword_concepts.created_at,
        keyword_concepts.updated_at,
        keyword_concepts.archived_at
       from story_keyword_concepts
       join keyword_concepts on keyword_concepts.id = story_keyword_concepts.concept_id
       where story_keyword_concepts.story_id in (${placeholders})
         and keyword_concepts.status <> 'archived'
       order by keyword_concepts.depth, keyword_concepts.label collate nocase`
    )
    .all(...storyIds) as StoryConceptRow[];

  const byStory = new Map<string, { concepts: TaxonomyConceptRecord[]; rawKeywords: string[] }>();
  for (const row of rows) {
    const entry = byStory.get(row.story_id) ?? { concepts: [], rawKeywords: [] };
    if (!entry.concepts.some((concept) => concept.id === row.concept_id)) {
      entry.concepts.push(mapConceptRow({
        id: row.concept_id,
        label: row.label,
        normalized_label: row.normalized_label,
        parent_id: row.parent_id,
        depth: row.depth,
        description: row.description,
        status: row.status,
        created_from: row.created_from,
        created_at: row.created_at,
        updated_at: row.updated_at,
        archived_at: row.archived_at
      }));
    }
    if (!entry.rawKeywords.includes(row.raw_keyword)) entry.rawKeywords.push(row.raw_keyword);
    byStory.set(row.story_id, entry);
  }
  return byStory;
}

function loadStoryAssignments(storyIds: string[]): Map<string, StoryRecord["assignedJobs"]> {
  if (storyIds.length === 0) return new Map();
  const placeholders = storyIds.map(() => "?").join(",");
  const rows = getDatabase()
    .prepare(
      `select
        story_job_links.story_id,
        story_job_links.job_id,
        story_job_links.source,
        coalesce(nullif(applications.company, ''), jobs.company, 'External opportunity') as company,
        coalesce(nullif(applications.role, ''), jobs.title, story_job_links.job_id) as role,
        coalesce(applications.status, jobs.status, '') as status
       from story_job_links
       left join applications on applications.job_id = story_job_links.job_id
       left join jobs on jobs.id = story_job_links.job_id
       where story_job_links.story_id in (${placeholders})
       order by company collate nocase, role collate nocase`
    )
    .all(...storyIds) as StoryJobLinkRow[];

  const byStory = new Map<string, StoryRecord["assignedJobs"]>();
  for (const row of rows) {
    const existing = byStory.get(row.story_id) ?? [];
    existing.push({
      jobId: row.job_id,
      company: row.company,
      role: row.role,
      status: row.status,
      source: row.source === "auto" ? "auto" : "manual"
    });
    byStory.set(row.story_id, existing);
  }
  return byStory;
}

function attachStoryAssignments(stories: StoryRecord[]): StoryRecord[] {
  const assignments = loadStoryAssignments(stories.map((story) => story.id));
  const concepts = loadStoryConcepts(stories.map((story) => story.id));
  return stories.map((story) => ({
    ...story,
    assignedJobs: assignments.get(story.id) ?? [],
    conceptTags: concepts.get(story.id)?.concepts ?? [],
    rawKeywords: concepts.get(story.id)?.rawKeywords ?? story.rawKeywords
  }));
}

export function getInterviewQuestions(includeInactive = false): InterviewQuestionRecord[] {
  const where = includeInactive ? "" : "where active = 1";
  const rows = getDatabase()
    .prepare(`select * from interview_questions ${where} order by source = 'custom' desc, category collate nocase asc, updated_at desc, prompt collate nocase asc`)
    .all() as InterviewQuestionRow[];
  return rows.map(mapInterviewQuestion);
}

export function saveInterviewQuestion(input: InterviewQuestionInput) {
  getDatabase()
    .prepare(
      `insert into interview_questions (
        id, prompt, category, source, active, updated_at
      ) values (
        @id, @prompt, @category, @source, @active, current_timestamp
      )
      on conflict(id) do update set
        prompt = excluded.prompt,
        category = excluded.category,
        source = excluded.source,
        active = excluded.active,
        updated_at = current_timestamp`
    )
    .run({
      id: input.id,
      prompt: input.prompt.trim(),
      category: input.category.trim() || "General",
      source: input.source ?? "custom",
      active: input.active === false ? 0 : 1
    });
  logActivity("interview_question", input.id, `Interview question saved: ${input.prompt.trim()}`, {});
}

export function setInterviewQuestionActive(id: string, active: boolean) {
  getDatabase()
    .prepare("update interview_questions set active = @active, updated_at = current_timestamp where id = @id")
    .run({ id, active: active ? 1 : 0 });
  logActivity("interview_question", id, active ? "Interview question restored" : "Interview question hidden", {});
}

// ─── Practice attempts & question↔story links ─────────────────────────────────

type PracticeAttemptRow = {
  id: string;
  question_id: string | null;
  story_id: string | null;
  transcript: string;
  parsed_json: string;
  quality_status: string;
  coaching_notes_json: string;
  created_at: string;
};

function mapPracticeAttempt(row: PracticeAttemptRow): PracticeAttemptRecord {
  const parsed = parseJson<Record<string, string>>(row.parsed_json || "{}", {});
  return {
    id: row.id,
    questionId: row.question_id,
    storyId: row.story_id,
    transcript: row.transcript,
    parsed: {
      title: parsed.title ?? "",
      situation: parsed.situation ?? "",
      task: parsed.task ?? "",
      action: parsed.action ?? "",
      result: parsed.result ?? "",
      reflection: parsed.reflection ?? ""
    },
    qualityStatus: STORY_QUALITY_VALUES.has(row.quality_status as StoryQualityStatus)
      ? (row.quality_status as StoryQualityStatus)
      : "needs_detail",
    coachingNotes: parseJson<string[]>(row.coaching_notes_json || "[]", []),
    createdAt: row.created_at
  };
}

/** Records one rehearsal of a question. Re-practicing appends; nothing is overwritten. */
export function savePracticeAttempt(input: {
  questionId: string | null;
  storyId: string | null;
  transcript: string;
  parsed: { title: string; situation: string; task: string; action: string; result: string; reflection: string };
  qualityStatus: StoryQualityStatus;
  coachingNotes: string[];
}): string {
  const id = `attempt-${randomUUID()}`;
  getDatabase()
    .prepare(
      `insert into practice_attempts (
        id, question_id, story_id, transcript, parsed_json, quality_status, coaching_notes_json
      ) values (
        @id, @questionId, @storyId, @transcript, @parsedJson, @qualityStatus, @coachingNotesJson
      )`
    )
    .run({
      id,
      questionId: input.questionId,
      storyId: input.storyId,
      transcript: input.transcript,
      parsedJson: JSON.stringify(input.parsed),
      qualityStatus: input.qualityStatus,
      coachingNotesJson: JSON.stringify(input.coachingNotes ?? [])
    });
  return id;
}

export function linkQuestionStory(questionId: string, storyId: string, source = "manual") {
  if (!questionId || !storyId) return;
  getDatabase()
    .prepare(
      "insert or ignore into question_story_links (question_id, story_id, source) values (@questionId, @storyId, @source)"
    )
    .run({ questionId, storyId, source });
}

export function unlinkQuestionStory(questionId: string, storyId: string) {
  getDatabase()
    .prepare("delete from question_story_links where question_id = @questionId and story_id = @storyId")
    .run({ questionId, storyId });
}

/**
 * Per-question practice state for the interview-prep workspace: linked canonical
 * stories plus full attempt history, keyed by question id. One query feeds every
 * question row's history drawer and the coverage matrix.
 */
export function getQuestionPracticeMap(): Map<string, QuestionPracticeRecord> {
  const attemptRows = getDatabase()
    .prepare("select * from practice_attempts where question_id is not null order by created_at asc")
    .all() as PracticeAttemptRow[];
  const linkRows = getDatabase()
    .prepare(
      `select qsl.question_id, qsl.story_id, story_bank.title, story_bank.quality_status,
              story_bank.situation, story_bank.task, story_bank.action, story_bank.result
       from question_story_links qsl
       join story_bank on story_bank.id = qsl.story_id`
    )
    .all() as Array<{
      question_id: string;
      story_id: string;
      title: string;
      quality_status: string;
      situation: string;
      task: string;
      action: string;
      result: string;
    }>;

  const map = new Map<string, QuestionPracticeRecord>();
  const ensure = (questionId: string): QuestionPracticeRecord => {
    let entry = map.get(questionId);
    if (!entry) {
      entry = { questionId, attemptCount: 0, lastPracticedAt: null, linkedStories: [], attempts: [] };
      map.set(questionId, entry);
    }
    return entry;
  };

  for (const row of linkRows) {
    ensure(row.question_id).linkedStories.push({
      id: row.story_id,
      title: row.title,
      qualityStatus: inferQualityStatus(row)
    });
  }
  for (const row of attemptRows) {
    if (!row.question_id) continue;
    const entry = ensure(row.question_id);
    entry.attempts.push(mapPracticeAttempt(row));
    entry.attemptCount += 1;
    entry.lastPracticedAt = row.created_at;
  }
  // Newest attempts first for display.
  for (const entry of map.values()) entry.attempts.reverse();
  return map;
}

// ─── Story consolidation wizard ───────────────────────────────────────────────

export function getEvaluationSuggestionCount(): number {
  const row = getDatabase()
    .prepare("select count(*) as n from story_bank where story_kind = 'evaluation_suggestion'")
    .get() as { n: number };
  return row.n;
}

/** Compact digests of the legacy evaluation-suggestion stories, for LLM clustering. */
export function getEvaluationSuggestionDigests(): EvaluationSuggestionDigest[] {
  const rows = getDatabase()
    .prepare(
      `select story_bank.id, story_bank.title, story_bank.situation, story_bank.action, story_bank.result,
              story_bank.tags_json, story_bank.source_job_id,
              coalesce(jobs.company || ' — ' || jobs.title, '') as source_job_title
       from story_bank
       left join jobs on jobs.id = story_bank.source_job_id
       where story_bank.story_kind = 'evaluation_suggestion'
       order by story_bank.created_at asc`
    )
    .all() as Array<{
      id: string;
      title: string;
      situation: string;
      action: string;
      result: string;
      tags_json: string;
      source_job_id: string | null;
      source_job_title: string;
    }>;
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    situation: row.situation,
    action: row.action,
    result: row.result,
    tags: parseJson<string[]>(row.tags_json || "[]", []),
    sourceJobId: row.source_job_id,
    sourceJobTitle: row.source_job_title
  }));
}

export function saveConsolidationRun(id: string, payload: ConsolidationPayload, status: ConsolidationRunRecord["status"] = "review") {
  getDatabase()
    .prepare(
      `insert into story_consolidation_runs (id, status, payload_json, updated_at)
       values (@id, @status, @payloadJson, current_timestamp)
       on conflict(id) do update set status = excluded.status, payload_json = excluded.payload_json, updated_at = current_timestamp`
    )
    .run({ id, status, payloadJson: JSON.stringify(payload) });
}

export function getLatestConsolidationRun(): ConsolidationRunRecord | null {
  const row = getDatabase()
    .prepare("select * from story_consolidation_runs order by created_at desc limit 1")
    .get() as { id: string; status: string; payload_json: string; created_at: string; updated_at: string } | undefined;
  if (!row) return null;
  return {
    id: row.id,
    status: (["review", "committed", "abandoned"].includes(row.status) ? row.status : "review") as ConsolidationRunRecord["status"],
    payload: parseJson<ConsolidationPayload>(row.payload_json || "{}", { totalSuggestions: 0, clusters: [] }),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

/**
 * Commits approved clusters: each becomes a canonical standalone story, the members'
 * job links are re-pointed to it, and the member suggestion rows are deleted. Runs in a
 * single transaction. Unapproved clusters are left untouched (their members stay).
 */
export function commitConsolidation(
  runId: string,
  approved: Array<{ canonical: ConsolidationCanonical; memberIds: string[] }>
): { createdStories: number; removedSuggestions: number } {
  const db = getDatabase();
  let removedSuggestions = 0;

  db.transaction(() => {
    for (const cluster of approved) {
      const memberIds = cluster.memberIds.filter(Boolean);
      if (memberIds.length === 0) continue;
      const storyId = `story-${randomUUID()}`;

      // Collect the members' job links so the new canonical inherits them.
      const placeholders = memberIds.map(() => "?").join(",");
      const jobLinks = db
        .prepare(`select distinct job_id from story_job_links where story_id in (${placeholders})`)
        .all(...memberIds) as Array<{ job_id: string }>;
      const sourceJobId = (db
        .prepare(`select source_job_id from story_bank where id in (${placeholders}) and source_job_id is not null limit 1`)
        .get(...memberIds) as { source_job_id: string | null } | undefined)?.source_job_id ?? null;

      saveStory(
        {
          id: storyId,
          title: cluster.canonical.title,
          situation: cluster.canonical.situation,
          task: cluster.canonical.task,
          action: cluster.canonical.action,
          result: cluster.canonical.result,
          reflection: cluster.canonical.reflection,
          skills: [],
          themes: [],
          tags: cluster.canonical.tags,
          sourceJobId,
          storySource: "",
          storyKind: "standalone_story",
          assignedJobIds: jobLinks.map((row) => row.job_id)
        },
        { skipAutoMatch: false }
      );

      const del = db.prepare("delete from story_bank where id = ?");
      for (const id of memberIds) {
        del.run(id);
        removedSuggestions += 1;
      }
    }
  })();

  const run = getLatestConsolidationRun();
  if (run && run.id === runId) saveConsolidationRun(runId, run.payload, "committed");

  return { createdStories: approved.filter((c) => c.memberIds.length > 0).length, removedSuggestions };
}

export function getStories(): StoryRecord[] {
  const rows = getDatabase()
    .prepare(
      `select
        story_bank.*,
        jobs.company as source_job_company,
        jobs.title as source_job_title
       from story_bank
       left join jobs on jobs.id = story_bank.source_job_id
       order by story_bank.updated_at desc`
    )
    .all() as StoryRow[];
  ensureTaxonomyForStories(rows);
  return attachStoryAssignments(rows.map(mapStory));
}

export function getStoriesByJobId(jobId: string): StoryRecord[] {
  const rows = getDatabase()
    .prepare(
      `select
        story_bank.*,
        jobs.company as source_job_company,
        jobs.title as source_job_title
       from story_bank
       left join jobs on jobs.id = story_bank.source_job_id
       where story_bank.source_job_id = @jobId
       order by story_bank.updated_at desc`
    )
    .all({ jobId }) as StoryRow[];
  ensureTaxonomyForStories(rows);
  return attachStoryAssignments(rows.map(mapStory));
}

export function saveStory(input: StoryInput, options?: { skipAutoMatch?: boolean }) {
  const assessed = assessStoryInput(input);
  const storyKind = input.storyKind ?? (input.storySource === "evaluation" ? "evaluation_suggestion" : input.storySource === "voice-practice" ? "answered_question" : "standalone_story");
  const tags = normalizeTags({ tags: input.tags, skills: input.skills, themes: input.themes, storyKind });
  getDatabase().transaction(() => {
    getDatabase()
      .prepare(
        `insert into story_bank (
          id, title, situation, task, action, result, reflection,
          skills_json, themes_json, tags_json, source_job_id, source_block_f,
          story_kind, question_id, prompt_text, quality_status, quality_notes,
          last_evaluated_at, updated_at
        ) values (
          @id, @title, @situation, @task, @action, @result, @reflection,
          @skillsJson, @themesJson, @tagsJson, @sourceJobId, @storySource,
          @storyKind, @questionId, @promptText, @qualityStatus, @qualityNotes,
          @lastEvaluatedAt, current_timestamp
        )
        on conflict(id) do update set
          title = excluded.title,
          situation = excluded.situation,
          task = excluded.task,
          action = excluded.action,
          result = excluded.result,
          reflection = excluded.reflection,
          skills_json = excluded.skills_json,
          themes_json = excluded.themes_json,
          tags_json = excluded.tags_json,
          source_job_id = excluded.source_job_id,
          source_block_f = excluded.source_block_f,
          story_kind = excluded.story_kind,
          question_id = excluded.question_id,
          prompt_text = excluded.prompt_text,
          quality_status = excluded.quality_status,
          quality_notes = excluded.quality_notes,
          last_evaluated_at = excluded.last_evaluated_at,
          updated_at = current_timestamp`
      )
      .run({
        ...input,
        skillsJson: JSON.stringify(input.skills),
        themesJson: JSON.stringify(input.themes),
        tagsJson: JSON.stringify(tags),
        sourceJobId: input.sourceJobId ?? null,
        storySource: input.storySource ?? "",
        storyKind,
        questionId: input.questionId ?? null,
        promptText: input.promptText ?? "",
        qualityStatus: input.qualityStatus ?? assessed.status,
        qualityNotes: input.qualityNotes ?? assessed.notes,
        lastEvaluatedAt: input.lastEvaluatedAt ?? null
      });
    linkStoryConcepts(input.id, tags, storyKind === "evaluation_suggestion" ? "job_evaluation_story" : "story_tag");

    if (input.assignedJobIds) {
      // Diff against existing links rather than delete-and-reinsert, so re-saving
      // unrelated fields doesn't collapse auto-matched links back to "manual".
      const desired = new Set(input.assignedJobIds.filter(Boolean));
      const existingRows = getDatabase()
        .prepare("select job_id from story_job_links where story_id = @storyId")
        .all({ storyId: input.id }) as Array<{ job_id: string }>;
      const existing = new Set(existingRows.map((row) => row.job_id));

      const removeStmt = getDatabase().prepare("delete from story_job_links where story_id = @storyId and job_id = @jobId");
      for (const jobId of existing) {
        if (!desired.has(jobId)) removeStmt.run({ storyId: input.id, jobId });
      }

      const addStmt = getDatabase().prepare("insert or ignore into story_job_links (story_id, job_id, source) values (@storyId, @jobId, 'manual')");
      for (const jobId of desired) {
        if (!existing.has(jobId)) addStmt.run({ storyId: input.id, jobId });
      }
    }

    // Skipped when this save *is* a manual assignment toggle — otherwise re-matching
    // would immediately re-add a position the user just unchecked.
    if (!options?.skipAutoMatch) {
      autoMatchJobsForStory(input.id, tags);
    }
  })();
  logActivity("story_bank", input.id, `Story saved: ${input.title}`, { sourceJobId: input.sourceJobId });
}

export function deleteStory(id: string) {
  getDatabase().prepare("delete from story_bank where id = @id").run({ id });
  logActivity("story_bank", id, "Story deleted", {});
}

function ensureTaxonomyForEvaluations() {
  const rows = getDatabase()
    .prepare(
      `select
        evaluations.id as evaluation_id,
        evaluations.job_id,
        evaluations.role_archetype,
        evaluations.keywords_json,
        jobs.title
       from evaluations
       left join jobs on jobs.id = evaluations.job_id`
    )
    .all() as Array<{ evaluation_id: string; job_id: string; role_archetype: string; keywords_json: string; title: string | null }>;
  for (const row of rows) {
    const existing = getDatabase().prepare("select 1 from job_keyword_concepts where job_id = @jobId limit 1").get({ jobId: row.job_id });
    if (existing) continue;
    linkJobKeywordConcepts(row.job_id, row.evaluation_id, [row.title ?? "", row.role_archetype, ...parseJson<string[]>(row.keywords_json || "[]", [])], "job_evaluation");
  }
}

function buildTaxonomyTree(rows: TaxonomyConceptRow[], aliasRows: TaxonomyAliasRow[]): TaxonomyConceptRecord[] {
  const aliasesByConcept = new Map<string, TaxonomyAliasRecord[]>();
  for (const row of aliasRows) {
    const aliases = aliasesByConcept.get(row.concept_id) ?? [];
    aliases.push(mapTaxonomyAlias(row));
    aliasesByConcept.set(row.concept_id, aliases);
  }

  const byId = new Map<string, TaxonomyConceptRecord>();
  for (const row of rows) {
    byId.set(row.id, mapConceptRow(row, aliasesByConcept.get(row.id) ?? []));
  }

  for (const concept of byId.values()) {
    concept.path = [concept.label];
    if (concept.parentId && byId.has(concept.parentId)) {
      byId.get(concept.parentId)?.children.push(concept);
    }
  }

  function hydratePath(concept: TaxonomyConceptRecord, parentPath: string[]) {
    concept.path = [...parentPath, concept.label];
    concept.children.sort((a, b) => a.label.localeCompare(b.label));
    concept.children.forEach((child) => hydratePath(child, concept.path));
  }

  const roots = Array.from(byId.values())
    .filter((concept) => !concept.parentId || !byId.has(concept.parentId))
    .sort((a, b) => a.label.localeCompare(b.label));
  roots.forEach((root) => hydratePath(root, []));
  return roots;
}

export function getKeywordTaxonomy(options?: { includeArchived?: boolean; includeCandidates?: boolean }): TaxonomyConceptRecord[] {
  ensureTaxonomyForEvaluations();
  // The default tree is the curated set: active (and archived when asked, so the user
  // can restore). Candidate concepts — the machine-generated pool — are excluded here
  // and surfaced separately through the review queue (getTaxonomyCandidates).
  const excluded: string[] = [];
  if (!options?.includeArchived) excluded.push("archived");
  if (!options?.includeCandidates) excluded.push("candidate");
  const statusWhere = excluded.length ? `where keyword_concepts.status not in (${excluded.map(() => "?").join(",")})` : "";
  const rows = getDatabase()
    .prepare(
      `select
        keyword_concepts.*,
        (select count(distinct story_id) from story_keyword_concepts where story_keyword_concepts.concept_id = keyword_concepts.id) as story_count,
        (select count(distinct job_id) from job_keyword_concepts where job_keyword_concepts.concept_id = keyword_concepts.id) as job_count
       from keyword_concepts
       ${statusWhere}
       order by depth asc, label collate nocase asc`
    )
    .all(...excluded) as TaxonomyConceptRow[];
  const aliases = getDatabase()
    .prepare("select * from keyword_aliases order by raw_phrase collate nocase asc")
    .all() as TaxonomyAliasRow[];
  return buildTaxonomyTree(rows, aliases);
}

export function getTaxonomyStatusCounts(): { active: number; candidate: number; archived: number } {
  const rows = getDatabase()
    .prepare("select status, count(*) as n from keyword_concepts group by status")
    .all() as Array<{ status: string; n: number }>;
  const counts = { active: 0, candidate: 0, archived: 0 };
  for (const row of rows) {
    if (row.status === "candidate") counts.candidate = row.n;
    else if (row.status === "archived") counts.archived = row.n;
    else counts.active += row.n;
  }
  return counts;
}

/**
 * Flat review-queue feed of machine-generated candidate concepts, ranked by how many
 * distinct jobs referenced each (strongest promotion signal first). Used by the
 * taxonomy review queue for bulk approve / archive.
 */
export function getTaxonomyCandidates(limit = 500): TaxonomyCandidateRecord[] {
  const allRows = getDatabase()
    .prepare("select id, label, parent_id from keyword_concepts")
    .all() as Array<{ id: string; label: string; parent_id: string | null }>;
  const byId = new Map(allRows.map((row) => [row.id, row]));
  const pathFor = (id: string): string[] => {
    const path: string[] = [];
    let current: string | null = id;
    const seen = new Set<string>();
    while (current && !seen.has(current)) {
      seen.add(current);
      const row = byId.get(current);
      if (!row) break;
      path.unshift(row.label);
      current = row.parent_id;
    }
    return path;
  };
  const rows = getDatabase()
    .prepare(
      `select
        keyword_concepts.id,
        keyword_concepts.label,
        (select count(distinct story_id) from story_keyword_concepts where story_keyword_concepts.concept_id = keyword_concepts.id) as story_count,
        (select count(distinct job_id) from job_keyword_concepts where job_keyword_concepts.concept_id = keyword_concepts.id) as job_count
       from keyword_concepts
       where status = 'candidate'
       order by job_count desc, label collate nocase asc
       limit @limit`
    )
    .all({ limit }) as Array<{ id: string; label: string; story_count: number; job_count: number }>;
  return rows.map((row) => ({
    id: row.id,
    label: row.label,
    path: pathFor(row.id),
    storyCount: row.story_count,
    jobCount: row.job_count
  }));
}

/** User approves a candidate (or a machine-promotion path) into the active taxonomy. */
export function promoteTaxonomyConcept(id: string) {
  promoteConceptWithAncestors(id, "user_approved", "user");
}

export function bulkArchiveTaxonomyConcepts(ids: string[]) {
  const stmt = getDatabase().prepare(
    "update keyword_concepts set status = 'archived', archived_at = current_timestamp, updated_at = current_timestamp where id = @id"
  );
  getDatabase().transaction(() => {
    for (const id of ids) {
      stmt.run({ id });
      logTaxonomyActivity("archived", id, null, { bulk: true }, "user");
    }
  })();
}

/**
 * Archives every candidate concept with no story links and fewer than the promotion
 * threshold of distinct jobs — the "clear the noise" action. Returns the count archived.
 */
export function archiveUnusedTaxonomyConcepts(): number {
  const rows = getDatabase()
    .prepare(
      `select id from keyword_concepts
       where status = 'candidate'
         and id not in (select distinct concept_id from story_keyword_concepts)
         and (select count(distinct job_id) from job_keyword_concepts j where j.concept_id = keyword_concepts.id) < @threshold`
    )
    .all({ threshold: CANDIDATE_JOB_PROMOTION_THRESHOLD }) as Array<{ id: string }>;
  bulkArchiveTaxonomyConcepts(rows.map((row) => row.id));
  return rows.length;
}

export function getTaxonomyActivity(limit = 20): TaxonomyActivityRecord[] {
  const rows = getDatabase()
    .prepare("select * from taxonomy_activity_log order by created_at desc limit @limit")
    .all({ limit }) as TaxonomyActivityRow[];
  return rows.map((row) => ({
    id: row.id,
    action: row.action,
    conceptId: row.concept_id,
    relatedId: row.related_id,
    details: parseJson<JsonValue>(row.details_json || "{}", {}),
    actor: row.actor,
    createdAt: row.created_at
  }));
}

function getDescendantConceptIds(id: string): string[] {
  const rows = getDatabase().prepare("select id from keyword_concepts where parent_id = @id").all({ id }) as Array<{ id: string }>;
  return rows.flatMap((row) => [row.id, ...getDescendantConceptIds(row.id)]);
}

function refreshDescendantDepths(parentId: string) {
  const parent = getDatabase().prepare("select id, depth from keyword_concepts where id = @id").get({ id: parentId }) as { id: string; depth: number } | undefined;
  if (!parent) return;
  const children = getDatabase().prepare("select id from keyword_concepts where parent_id = @id").all({ id: parentId }) as Array<{ id: string }>;
  for (const child of children) {
    const depth = Math.min(parent.depth + 1, TAXONOMY_MAX_DEPTH);
    getDatabase().prepare("update keyword_concepts set depth = @depth, updated_at = current_timestamp where id = @id").run({ id: child.id, depth });
    refreshDescendantDepths(child.id);
  }
}

export function saveTaxonomyConcept(input: TaxonomyConceptInput) {
  const label = input.label.trim();
  if (!label) return null;
  const parentId = input.parentId || null;
  const parentDepth = parentId ? getConceptDepth(parentId) : 1;
  if (parentDepth > TAXONOMY_MAX_DEPTH) {
    throw new Error(`Taxonomy depth cannot exceed ${TAXONOMY_MAX_DEPTH} levels.`);
  }

  if (!input.id) {
    const concept = ensureConcept(label, parentId, "user");
    ensureAlias(concept.id, label, "user", 1);
    if (input.description) {
      getDatabase()
        .prepare("update keyword_concepts set description = @description, updated_at = current_timestamp where id = @id")
        .run({ id: concept.id, description: input.description.trim() });
    }
    return concept.id;
  }

  const descendants = new Set(getDescendantConceptIds(input.id));
  if (parentId && (parentId === input.id || descendants.has(parentId))) {
    throw new Error("A taxonomy tag cannot be moved under itself or one of its children.");
  }

  getDatabase()
    .prepare(
      `update keyword_concepts
       set label = @label,
           normalized_label = @normalizedLabel,
           parent_id = @parentId,
           depth = @depth,
           description = @description,
           status = 'active',
           archived_at = null,
           updated_at = current_timestamp
       where id = @id`
    )
    .run({
      id: input.id,
      label,
      normalizedLabel: normalizeKeywordPhrase(label),
      parentId,
      depth: parentDepth,
      description: input.description?.trim() ?? ""
    });
  refreshDescendantDepths(input.id);
  ensureAlias(input.id, label, "user", 1);
  logTaxonomyActivity("updated", input.id, parentId, { label, parentId }, "user");
  return input.id;
}

export function archiveTaxonomyConcept(id: string) {
  getDatabase()
    .prepare("update keyword_concepts set status = 'archived', archived_at = current_timestamp, updated_at = current_timestamp where id = @id")
    .run({ id });
  logTaxonomyActivity("archived", id, null, {}, "user");
}

export function restoreTaxonomyConcept(id: string) {
  getDatabase()
    .prepare("update keyword_concepts set status = 'active', archived_at = null, updated_at = current_timestamp where id = @id")
    .run({ id });
  logTaxonomyActivity("restored", id, null, {}, "user");
}

export function addTaxonomyAlias(conceptId: string, rawPhrase: string) {
  ensureAlias(conceptId, rawPhrase, "user", 1);
  logTaxonomyActivity("alias_added", conceptId, null, { rawPhrase }, "user");
}

export function removeTaxonomyAlias(aliasId: string) {
  const row = getDatabase().prepare("select * from keyword_aliases where id = @aliasId").get({ aliasId }) as TaxonomyAliasRow | undefined;
  if (!row) return;
  getDatabase().prepare("delete from keyword_aliases where id = @aliasId").run({ aliasId });
  logTaxonomyActivity("alias_removed", row.concept_id, aliasId, { rawPhrase: row.raw_phrase }, "user");
}

export function mergeTaxonomyConcept(sourceId: string, targetId: string) {
  if (!sourceId || !targetId || sourceId === targetId) return;
  const source = getDatabase().prepare("select * from keyword_concepts where id = @sourceId").get({ sourceId }) as TaxonomyConceptRow | undefined;
  const target = getDatabase().prepare("select * from keyword_concepts where id = @targetId").get({ targetId }) as TaxonomyConceptRow | undefined;
  if (!source || !target) return;

  const aliases = getDatabase().prepare("select * from keyword_aliases where concept_id = @sourceId").all({ sourceId }) as TaxonomyAliasRow[];
  for (const alias of aliases) {
    ensureAlias(targetId, alias.raw_phrase, alias.source, alias.confidence);
  }

  const storyLinks = getDatabase().prepare("select * from story_keyword_concepts where concept_id = @sourceId").all({ sourceId }) as Array<{
    story_id: string;
    raw_keyword: string;
    normalized_keyword: string;
    source: string;
    confidence: number;
  }>;
  const storyStmt = getDatabase().prepare(
    `insert or ignore into story_keyword_concepts (story_id, raw_keyword, normalized_keyword, concept_id, source, confidence)
     values (@storyId, @rawKeyword, @normalizedKeyword, @targetId, @source, @confidence)`
  );
  for (const link of storyLinks) {
    storyStmt.run({
      storyId: link.story_id,
      rawKeyword: link.raw_keyword,
      normalizedKeyword: link.normalized_keyword,
      targetId,
      source: link.source,
      confidence: link.confidence
    });
  }

  const jobLinks = getDatabase().prepare("select * from job_keyword_concepts where concept_id = @sourceId").all({ sourceId }) as Array<{
    job_id: string;
    evaluation_id: string | null;
    raw_keyword: string;
    normalized_keyword: string;
    source: string;
    confidence: number;
  }>;
  const jobStmt = getDatabase().prepare(
    `insert or ignore into job_keyword_concepts (job_id, evaluation_id, raw_keyword, normalized_keyword, concept_id, source, confidence)
     values (@jobId, @evaluationId, @rawKeyword, @normalizedKeyword, @targetId, @source, @confidence)`
  );
  for (const link of jobLinks) {
    jobStmt.run({
      jobId: link.job_id,
      evaluationId: link.evaluation_id,
      rawKeyword: link.raw_keyword,
      normalizedKeyword: link.normalized_keyword,
      targetId,
      source: link.source,
      confidence: link.confidence
    });
  }

  getDatabase().prepare("delete from story_keyword_concepts where concept_id = @sourceId").run({ sourceId });
  getDatabase().prepare("delete from job_keyword_concepts where concept_id = @sourceId").run({ sourceId });
  getDatabase().prepare("delete from keyword_aliases where concept_id = @sourceId").run({ sourceId });
  archiveTaxonomyConcept(sourceId);
  logTaxonomyActivity("merged", targetId, sourceId, { sourceLabel: source.label, targetLabel: target.label }, "user");
}

/** Cap on how many of a job's extracted ATS keywords carry over as story tags. */
const EVALUATION_STORY_KEYWORD_TAG_LIMIT = 12;

/**
 * Replaces a job's auto-saved evaluation stories with a new set.
 * Legacy path: Fast Evaluation produces no stories, so nothing calls this for
 * newly evaluated jobs.
 * Called automatically after every LLM evaluation via runAndSaveJobWithAI.
 * Manually-added or voice-practice stories are never touched.
 *
 * Tags reuse the job's own ATS keywords (Block E) rather than a generic
 * fallback — same vocabulary on both sides is what lets autoMatchJobsForStory
 * connect a story back to *other* positions that share that keyword.
 */
export function autoSaveEvaluationStories(jobId: string, stories: StructuredStory[], jobKeywords: string[] = []) {
  const db = getDatabase();
  const tags = normalizeTags(
    {
      tags: jobKeywords,
      skills: [],
      themes: [],
      storyKind: "evaluation_suggestion"
    },
    EVALUATION_STORY_KEYWORD_TAG_LIMIT
  );
  const tagsJson = JSON.stringify(tags);

  db.transaction(() => {
    // Delete previously auto-saved stories for this job only
    db.prepare("delete from story_bank where source_job_id = @jobId and source_block_f = 'evaluation'").run({ jobId });
    const stmt = db.prepare(
      `insert into story_bank (
        id, title, situation, task, action, result, reflection,
        skills_json, themes_json, tags_json, source_job_id, source_block_f,
        story_kind, prompt_text, quality_status, quality_notes,
        last_evaluated_at, updated_at
      ) values (
        @id, @title, @situation, @task, @action, @result, @reflection,
        @tagsJson, @tagsJson, @tagsJson, @sourceJobId, 'evaluation',
        'evaluation_suggestion', @title, @qualityStatus, @qualityNotes,
        current_timestamp, current_timestamp
      )`
    );
    for (const story of stories) {
      const qualityStatus = story.result.trim() ? "ready" : "missing_result";
      const id = `eval-story-${jobId}-${randomUUID().slice(0, 8)}`;
      stmt.run({
        id,
        title: story.question,
        situation: story.situation,
        task: story.task,
        action: story.action,
        result: story.result,
        reflection: story.reflection,
        sourceJobId: jobId,
        tagsJson,
        qualityStatus,
        qualityNotes: qualityStatus === "missing_result" ? "Add a concrete outcome or impact before using this in an interview." : ""
      });
      linkStoryConcepts(id, tags, "job_evaluation_story");
    }
  })();
}

// ─── Company Research ─────────────────────────────────────────────────────────

type CompanyResearchRow = {
  id: string;
  job_id: string;
  company: string;
  ai_strategy: string;
  recent_movements: string;
  engineering_culture: string;
  technical_challenges: string;
  competitive_position: string;
  candidate_angle: string;
  provider_used: string;
  model_used: string;
  created_at: string;
};

function mapCompanyResearch(row: CompanyResearchRow): CompanyResearchRecord {
  return {
    id: row.id,
    jobId: row.job_id,
    company: row.company,
    aiStrategy: row.ai_strategy,
    recentMovements: row.recent_movements,
    engineeringCulture: row.engineering_culture,
    technicalChallenges: row.technical_challenges,
    competitivePosition: row.competitive_position,
    candidateAngle: row.candidate_angle,
    providerUsed: row.provider_used,
    modelUsed: row.model_used,
    createdAt: row.created_at
  };
}

export function getCompanyResearch(jobId: string): CompanyResearchRecord | null {
  const row = getDatabase().prepare("select * from company_research where job_id = @jobId").get({ jobId }) as CompanyResearchRow | undefined;
  return row ? mapCompanyResearch(row) : null;
}

export function saveCompanyResearch(input: CompanyResearchInput) {
  getDatabase()
    .prepare(
      `insert or replace into company_research (
        id, job_id, company, ai_strategy, recent_movements,
        engineering_culture, technical_challenges, competitive_position,
        candidate_angle, provider_used, model_used
      ) values (
        @id, @jobId, @company, @aiStrategy, @recentMovements,
        @engineeringCulture, @technicalChallenges, @competitivePosition,
        @candidateAngle, @providerUsed, @modelUsed
      )`
    )
    .run(input);
  logActivity("company_research", input.jobId, `Company research generated for ${input.company}`, {
    providerUsed: input.providerUsed,
    modelUsed: input.modelUsed
  });
}

// ─── Outreach Drafts ──────────────────────────────────────────────────────────

type OutreachDraftRow = {
  id: string;
  job_id: string;
  contact_type: string;
  message: string;
  char_count: number;
  status: string;
  provider_used: string;
  model_used: string;
  created_at: string;
};

function mapOutreachDraft(row: OutreachDraftRow): OutreachDraftRecord {
  return {
    id: row.id,
    jobId: row.job_id,
    contactType: row.contact_type as OutreachDraftRecord["contactType"],
    message: row.message,
    charCount: row.char_count,
    status: row.status,
    providerUsed: row.provider_used ?? "",
    modelUsed: row.model_used ?? "",
    createdAt: row.created_at
  };
}

export function getOutreachDrafts(jobId: string): OutreachDraftRecord[] {
  const rows = getDatabase().prepare("select * from outreach_drafts where job_id = @jobId order by created_at desc").all({ jobId }) as OutreachDraftRow[];
  return rows.map(mapOutreachDraft);
}

export function saveOutreachDraft(input: OutreachDraftInput) {
  getDatabase()
    .prepare(
      `insert or replace into outreach_drafts (
        id, job_id, contact_type, message, char_count, provider_used, model_used
      ) values (
        @id, @jobId, @contactType, @message, @charCount, @providerUsed, @modelUsed
      )`
    )
    .run({ ...input, charCount: input.message.length, providerUsed: input.providerUsed ?? "", modelUsed: input.modelUsed ?? "" });
  logActivity("outreach", input.jobId, `Outreach draft saved for ${input.contactType}`, { charCount: input.message.length });
}

export function deleteOutreachDraftsForJob(jobId: string) {
  getDatabase().prepare("delete from outreach_drafts where job_id = @jobId").run({ jobId });
}

// ─── Writing Style Cache ──────────────────────────────────────────────────────

type WritingStyleRow = {
  id: string;
  tone_profile: string;
  sample_count: number;
  last_updated: string;
};

export function getWritingStyle(): WritingStyleRecord {
  const row = getDatabase().prepare("select * from writing_style_cache where id = 'singleton'").get() as WritingStyleRow | undefined;
  return {
    id: "singleton",
    toneProfile: row?.tone_profile ?? "",
    sampleCount: row?.sample_count ?? 0,
    lastUpdated: row?.last_updated ?? new Date().toISOString()
  };
}

export function saveWritingStyle(toneProfile: string, sampleCount: number) {
  getDatabase()
    .prepare(
      `update writing_style_cache set
        tone_profile = @toneProfile,
        sample_count = @sampleCount,
        last_updated = current_timestamp
      where id = 'singleton'`
    )
    .run({ toneProfile, sampleCount });
  logActivity("writing_style", "singleton", "Writing style cache updated", { sampleCount });
}

export function saveJobLiveness(id: string, status: string, reason: string, evidenceUrl = "", checkedAt = new Date().toISOString()) {
  const db = getDatabase();
  db.prepare(
    `update jobs set
      liveness_status = @status,
      liveness_checked_at = @checkedAt,
      liveness_reason = @reason,
      liveness_evidence_url = @evidenceUrl
    where id = @id`
  ).run({ id, status, reason, evidenceUrl, checkedAt });
  logActivity("job", id, `Liveness check: ${status}`, { reason });
}


export function setJobReviewStatus(id: string, status: "none" | "pending_review") {
  getDatabase()
    .prepare("update jobs set review_status = @status where id = @id")
    .run({ id, status });
}

export type ReviewQueueJob = {
  id: string;
  company: string;
  title: string;
  /** Why it is in the queue, in the words the Jobs page shows. */
  reason: "Posting not found yet" | "Short or missing description";
};

/** Active jobs waiting in the review queue, newest first. */
export function getReviewQueueJobs(): ReviewQueueJob[] {
  const rows = getDatabase()
    .prepare(
      `select id, coalesce(company, '') as company, coalesce(title, '') as title,
              coalesce(posting_resolution_status, '') as postingResolutionStatus
         from jobs
        where review_status = 'pending_review' and archived = 0
        order by first_seen_date desc, id`
    )
    .all() as Array<{ id: string; company: string; title: string; postingResolutionStatus: string }>;
  return rows.map((row) => ({
    id: row.id,
    company: row.company,
    title: row.title,
    reason: row.postingResolutionStatus === "needs_resolution" ? "Posting not found yet" : "Short or missing description",
  }));
}

export function getReviewQueueCount(): number {
  const row = getDatabase()
    .prepare("select count(*) as n from jobs where review_status = 'pending_review' and archived = 0")
    .get() as { n: number };
  return row.n;
}

export function getScanSourceOverrides(): Record<string, boolean> {
  const rows = getDatabase()
    .prepare("select name, enabled from scan_source_overrides")
    .all() as Array<{ name: string; enabled: number }>;
  // Null prototype: source names are user data, and a company genuinely named
  // "constructor" (constructor.io) would otherwise resolve through
  // Object.prototype and yield a function instead of a boolean.
  const overrides: Record<string, boolean> = Object.create(null);
  for (const row of rows) overrides[row.name] = row.enabled === 1;
  return overrides;
}

export function setScanSourceEnabled(name: string, enabled: boolean) {
  // Lanes (Adzuna, Dice, Himalayas) are not governed by overrides; a "disabled"
  // row for one changed nothing but made the UI report the lane as off.
  if (!enabled && isScanLane(name)) return;
  getDatabase()
    .prepare(
      `insert or replace into scan_source_overrides (name, enabled, updated_at)
       values (@name, @enabled, current_timestamp)`
    )
    .run({ name, enabled: enabled ? 1 : 0 });
}

export type CustomScanSource = {
  name: string;
  careersUrl: string;
  api: string;
  enabled: boolean;
};

export function getCustomScanSources(): CustomScanSource[] {
  const rows = getDatabase()
    .prepare("select name, careers_url, api, enabled from scan_sources_custom order by name")
    .all() as Array<{ name: string; careers_url: string; api: string; enabled: number }>;
  return rows.map((r) => ({ name: r.name, careersUrl: r.careers_url, api: r.api, enabled: r.enabled === 1 }));
}

export function addCustomScanSource(name: string, careersUrl: string, api: string) {
  getDatabase()
    .prepare(
      `insert or replace into scan_sources_custom (name, careers_url, api, enabled)
       values (@name, @careersUrl, @api, 1)`
    )
    .run({ name, careersUrl, api });
}

export function deleteCustomScanSource(name: string) {
  getDatabase().prepare("delete from scan_sources_custom where name = @name").run({ name });
  getDatabase().prepare("delete from scan_source_overrides where name = @name").run({ name });
  getDatabase().prepare("delete from source_recheck_results where name = @name").run({ name });
}

/**
 * The newest error each source logged across every scan run, keyed by source name.
 *
 * This is the only surviving record of why a source was switched off: the Disable
 * button on a scan summary writes `enabled = 0` and nothing else. Settings → Cleanup
 * reads it to say "timed out on 12 Oct" instead of a bare "Disabled".
 */
export function getLatestScanErrorsBySource(): Map<string, SourceLastScanError> {
  const rows = getDatabase()
    .prepare(
      `select json_extract(e.value, '$.company') as company,
              json_extract(e.value, '$.error') as error,
              r.started_at as at
         from scan_runs r, json_each(r.errors_json) e
        where json_valid(r.errors_json)
        order by r.started_at desc, r.rowid desc`
    )
    .all() as Array<{ company: unknown; error: unknown; at: string }>;
  const latest = new Map<string, SourceLastScanError>();
  for (const row of rows) {
    if (typeof row.company !== "string" || typeof row.error !== "string") continue;
    if (!latest.has(row.company)) latest.set(row.company, { error: row.error, at: row.at });
  }
  return latest;
}

export function getSourceRecheckResults(): Map<string, SourceRecheckRecord> {
  const rows = getDatabase()
    .prepare("select name, status, job_count, error, checked_at from source_recheck_results")
    .all() as Array<{ name: string; status: string; job_count: number | null; error: string; checked_at: string }>;
  const results = new Map<string, SourceRecheckRecord>();
  for (const row of rows) {
    const status = row.status === "valid" || row.status === "dead" ? row.status : "unknown";
    results.set(row.name, {
      name: row.name,
      status,
      jobCount: row.job_count,
      ...(row.error ? { error: row.error } : {}),
      checkedAt: row.checked_at,
    });
  }
  return results;
}

/** Keeps only the newest verdict per source; a re-check replaces the last one. */
export function recordSourceRecheckResults(results: SourceRecheckRecord[]) {
  const db = getDatabase();
  const insert = db.prepare(
    `insert or replace into source_recheck_results (name, status, job_count, error, checked_at)
     values (@name, @status, @jobCount, @error, @checkedAt)`
  );
  db.transaction(() => {
    for (const r of results) {
      insert.run({ name: r.name, status: r.status, jobCount: r.jobCount, error: r.error ?? "", checkedAt: r.checkedAt });
    }
  })();
}

export function deleteAllCustomScanSources() {
  const db = getDatabase();
  const names = (db.prepare("select name from scan_sources_custom").all() as Array<{ name: string }>).map((r) => r.name);
  db.prepare("delete from scan_sources_custom").run();
  db.prepare("delete from source_recheck_results").run();
  if (names.length > 0) {
    // Remove overrides only for sources that were custom (not yaml)
    for (const name of names) {
      db.prepare("delete from scan_source_overrides where name = @name").run({ name });
    }
  }
}

export type CompanyProfile = {
  name: string;
  industry: string;
  tags: string[];
  updatedAt: string;
};

export function getCompanyProfiles(): Map<string, CompanyProfile> {
  const rows = getDatabase()
    .prepare("select name, industry, tags_json, updated_at from company_profiles order by name")
    .all() as Array<{ name: string; industry: string; tags_json: string; updated_at: string }>;
  return new Map(
    rows.map((r) => [r.name, { name: r.name, industry: r.industry, tags: parseJson<string[]>(r.tags_json), updatedAt: r.updated_at }])
  );
}

export function upsertCompanyProfile(name: string, industry: string): void {
  getDatabase()
    .prepare(
      // Targeted upsert, not `insert or replace`: the row also carries contact-search
      // metadata (domain, LinkedIn URL, Clay id) that this caller knows nothing about,
      // and a replace would silently reset all of it to defaults.
      `insert into company_profiles (name, industry, tags_json, updated_at)
       values (@name, @industry, '[]', current_timestamp)
       on conflict(name) do update set industry = excluded.industry, updated_at = current_timestamp`
    )
    .run({ name, industry });
}

export type CompanyContactMetadata = {
  domain: string;
  linkedinUrl: string;
  clayCompanyId: string;
  intelligenceSource: string;
};

export function getCompanyContactMetadata(name: string): CompanyContactMetadata | undefined {
  const row = getDatabase()
    .prepare("select domain, linkedin_url, clay_company_id, intelligence_source from company_profiles where name = @name")
    .get({ name }) as { domain: string; linkedin_url: string; clay_company_id: string; intelligence_source: string } | undefined;
  return row
    ? { domain: row.domain, linkedinUrl: row.linkedin_url, clayCompanyId: row.clay_company_id, intelligenceSource: row.intelligence_source }
    : undefined;
}

export function saveCompanyContactMetadata(name: string, patch: Partial<CompanyContactMetadata>): void {
  getDatabase()
    .prepare(
      `insert into company_profiles (name, industry, tags_json, domain, linkedin_url, clay_company_id, intelligence_source, intelligence_updated_at, updated_at)
       values (@name, '', '[]', @domain, @linkedinUrl, @clayCompanyId, @intelligenceSource, current_timestamp, current_timestamp)
       on conflict(name) do update set
         domain = case when @domain <> '' then @domain else company_profiles.domain end,
         linkedin_url = case when @linkedinUrl <> '' then @linkedinUrl else company_profiles.linkedin_url end,
         clay_company_id = case when @clayCompanyId <> '' then @clayCompanyId else company_profiles.clay_company_id end,
         intelligence_source = case when @intelligenceSource <> '' then @intelligenceSource else company_profiles.intelligence_source end,
         intelligence_updated_at = current_timestamp,
         updated_at = current_timestamp`
    )
    .run({
      name,
      domain: patch.domain ?? "",
      linkedinUrl: patch.linkedinUrl ?? "",
      clayCompanyId: patch.clayCompanyId ?? "",
      intelligenceSource: patch.intelligenceSource ?? "",
    });
}

export function syncCompanyProfilesFromYaml(companies: Array<{ name: string; industry?: string }>): void {
  const stmt = getDatabase().prepare(
    `insert or ignore into company_profiles (name, industry, tags_json, updated_at)
     values (@name, @industry, '[]', current_timestamp)`
  );
  for (const c of companies) {
    stmt.run({ name: c.name, industry: c.industry ?? "" });
  }
}

export function deleteJob(jobId: string) {
  const db = getDatabase();
  db.transaction(() => {
    db.prepare("delete from application_answer_drafts where job_id = @jobId").run({ jobId });
    db.prepare("delete from application_notes where job_id = @jobId").run({ jobId });
    db.prepare("delete from outreach_drafts where job_id = @jobId").run({ jobId });
    db.prepare("delete from company_research where job_id = @jobId").run({ jobId });
    db.prepare("delete from evaluation_feedback where job_id = @jobId").run({ jobId });
    db.prepare("delete from evaluations where job_id = @jobId").run({ jobId });
    db.prepare("delete from applications where job_id = @jobId").run({ jobId });
    db.prepare("delete from generated_documents where job_id = @jobId").run({ jobId });
    db.prepare("delete from job_gap_responses where job_id = @jobId").run({ jobId });
    db.prepare("update story_bank set source_job_id = null where source_job_id = @jobId").run({ jobId });
    db.prepare("delete from jobs where id = @jobId").run({ jobId });
  })();
}

export type PurgeJobsCriteria = {
  belowScore?: number;
  statuses?: string[];
  locationKeywords?: string[];
  excludeLocationKeywords?: string[];
  includeArchived?: boolean;
};

type PurgeCandidateJob = {
  fit_score: number;
  status: string;
  location: string;
  archived: number;
};

export function shouldPurgeJob(job: PurgeCandidateJob, criteria: PurgeJobsCriteria): boolean {
  if (criteria.belowScore !== undefined && job.fit_score >= criteria.belowScore) return false;
  if (criteria.statuses?.length) {
    const statusMatch = criteria.statuses.includes(job.status);
    const archivedMatch = criteria.includeArchived && job.archived === 1;
    if (!statusMatch && !archivedMatch) return false;
  }
  if (criteria.locationKeywords?.length) {
    const loc = job.location.toLowerCase();
    const isRemote = loc.includes("remote");
    const isLocal = criteria.locationKeywords.some((kw) => loc.includes(kw.toLowerCase()));
    if (isRemote || isLocal) return false;
  }
  return true;
}

export function purgeJobs(criteria: PurgeJobsCriteria): number {
  const db = getDatabase();
  let jobs = db.prepare("select id, fit_score, status, location, archived from jobs").all() as Array<{
    id: string;
    fit_score: number;
    status: string;
    location: string;
    archived: number;
  }>;

  jobs = jobs.filter((j) => shouldPurgeJob(j, criteria));

  for (const job of jobs) deleteJob(job.id);
  return jobs.length;
}

export function purgeAllArchivedJobs(): number {
  const db = getDatabase();
  const jobs = db.prepare("select id from jobs where archived = 1").all() as Array<{ id: string }>;
  for (const job of jobs) deleteJob(job.id);
  return jobs.length;
}

// ─── Title filters ────────────────────────────────────────────────────────────

type TitleFiltersRow = { positive_json: string; negative_json: string };

export function getTitleFilters(): { positive: string[]; negative: string[] } {
  const row = getDatabase()
    .prepare("select positive_json, negative_json from title_filters where id = 'singleton'")
    .get() as TitleFiltersRow | undefined;
  return {
    positive: parseJson<string[]>(row?.positive_json ?? "[]"),
    negative: parseJson<string[]>(row?.negative_json ?? "[]"),
  };
}

export function saveTitleFilters(positive: string[], negative: string[]) {
  getDatabase()
    .prepare(
      `update title_filters set
        positive_json = @positiveJson,
        negative_json = @negativeJson,
        updated_at = current_timestamp
      where id = 'singleton'`
    )
    .run({
      positiveJson: JSON.stringify(positive),
      negativeJson: JSON.stringify(negative),
    });
}

// ─── Job Gap Responses ────────────────────────────────────────────────────────

type JobGapResponseRow = {
  id: string;
  job_id: string;
  gap_text: string;
  raw_response: string;
  polished_response: string;
  source: string;
  quality_status: string;
  follow_up_question: string;
  assessment_json: string;
  assessed_at: string | null;
  created_at: string;
  updated_at: string;
};

function normalizeGapQualityStatus(value: string | undefined): JobGapResponseRecord["qualityStatus"] {
  return value === "needs_followup" ? "needs_followup" : "addressed";
}

function mapGapResponse(row: JobGapResponseRow): JobGapResponseRecord {
  return {
    id: row.id,
    jobId: row.job_id,
    gapText: row.gap_text,
    rawResponse: row.raw_response,
    polishedResponse: row.polished_response,
    source: row.source,
    qualityStatus: normalizeGapQualityStatus(row.quality_status),
    followUpQuestion: row.follow_up_question,
    assessment: parseJson<JsonValue>(row.assessment_json),
    assessedAt: row.assessed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function getJobGapResponses(jobId: string): JobGapResponseRecord[] {
  const rows = getDatabase()
    .prepare("select * from job_gap_responses where job_id = @jobId order by updated_at desc")
    .all({ jobId }) as JobGapResponseRow[];
  return rows.map(mapGapResponse);
}

export function saveJobGapResponse(input: JobGapResponseInput): void {
  const qualityStatus = input.qualityStatus ?? "addressed";
  const followUpQuestion = input.followUpQuestion ?? "";
  const assessmentJson = JSON.stringify(input.assessment ?? {});
  getDatabase()
    .prepare(
      `insert into job_gap_responses (
         id, job_id, gap_text, raw_response, polished_response, source,
         quality_status, follow_up_question, assessment_json, assessed_at, updated_at
       )
       values (
         @id, @jobId, @gapText, @rawResponse, @polishedResponse, 'user-added',
         @qualityStatus, @followUpQuestion, @assessmentJson, current_timestamp, current_timestamp
       )
       on conflict(job_id, gap_text) do update set
         raw_response = excluded.raw_response,
         polished_response = excluded.polished_response,
         quality_status = excluded.quality_status,
         follow_up_question = excluded.follow_up_question,
         assessment_json = excluded.assessment_json,
         assessed_at = excluded.assessed_at,
         updated_at = current_timestamp`
    )
    .run({ ...input, qualityStatus, followUpQuestion, assessmentJson });
  logActivity("gap_response", input.jobId, "Gap response saved", { gapText: input.gapText, qualityStatus });
}

export function deleteJobGapResponse(jobId: string, gapText: string): void {
  getDatabase()
    .prepare("delete from job_gap_responses where job_id = @jobId and gap_text = @gapText")
    .run({ jobId, gapText });
}

// ─── Profile Supplements ──────────────────────────────────────────────────────

type ProfileSupplementRow = {
  id: string;
  content: string;
  tags_json: string;
  quality_status: string;
  follow_up_question: string;
  assessment_json: string;
  assessed_at: string | null;
  created_at: string;
  updated_at: string;
};

export function getProfileSupplements(): ProfileSupplementRecord[] {
  const rows = getDatabase()
    .prepare("select * from profile_gap_supplements order by updated_at desc")
    .all() as ProfileSupplementRow[];
  return rows.map((r) => ({
    id: r.id,
    content: r.content,
    tags: parseJson<string[]>(r.tags_json),
    qualityStatus: normalizeGapQualityStatus(r.quality_status),
    followUpQuestion: r.follow_up_question,
    assessment: parseJson<JsonValue>(r.assessment_json),
    assessedAt: r.assessed_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));
}

export function saveProfileSupplement(input: ProfileSupplementInput): void {
  const qualityStatus = input.qualityStatus ?? "addressed";
  const followUpQuestion = input.followUpQuestion ?? "";
  const assessmentJson = JSON.stringify(input.assessment ?? {});
  getDatabase()
    .prepare(
      `insert into profile_gap_supplements (
         id, content, tags_json, quality_status, follow_up_question, assessment_json, assessed_at, updated_at
       )
       values (
         @id, @content, @tagsJson, @qualityStatus, @followUpQuestion, @assessmentJson, current_timestamp, current_timestamp
       )
       on conflict(id) do update set
         content = excluded.content,
         tags_json = excluded.tags_json,
         quality_status = excluded.quality_status,
         follow_up_question = excluded.follow_up_question,
         assessment_json = excluded.assessment_json,
         assessed_at = excluded.assessed_at,
         updated_at = current_timestamp`
    )
    .run({
      id: input.id,
      content: input.content,
      tagsJson: JSON.stringify(input.tags),
      qualityStatus,
      followUpQuestion,
      assessmentJson,
    });
  logActivity("profile_supplement", input.id, "Profile supplement saved", { qualityStatus });
}

export function deleteProfileSupplement(id: string): void {
  getDatabase().prepare("delete from profile_gap_supplements where id = @id").run({ id });
  logActivity("profile_supplement", id, "Profile supplement deleted", {});
}

// ─── Global Gap Evidence Bank ─────────────────────────────────────────────────

/**
 * Every job gap response across the whole pipeline. Used to build the global
 * backlog and to back-fill answers written before gap evidence went global.
 */
export function getAllJobGapResponses(): JobGapResponseRecord[] {
  const rows = getDatabase()
    .prepare("select * from job_gap_responses order by updated_at desc")
    .all() as JobGapResponseRow[];
  return rows.map(mapGapResponse);
}

/**
 * One row per distinct gap or red flag anywhere in the pipeline, merged with
 * whatever global answer exists for it.
 *
 * Answering a gap is a fact about the person, not about the requisition, so the
 * answer lives once in `profile_gap_supplements` keyed by `gapEvidenceId` and
 * every job that raises the same gap reads the same record.
 */
export function getGapEvidenceBacklog(): GapEvidenceEntry[] {
  const evaluations = getAllEvaluations();
  const jobRows = getDatabase()
    .prepare("select id, coalesce(title, 'Untitled role') as position, coalesce(company, 'Unknown company') as company from jobs")
    .all() as Array<{ id: string; position: string; company: string }>;
  const jobsById = new Map(jobRows.map((row) => [row.id, row]));

  const entries = new Map<string, GapEvidenceEntry>();

  function ensure(rawGapText: string): GapEvidenceEntry | null {
    const gapText = rawGapText.trim();
    // Sub-sentence fragments are evaluation noise, not answerable gaps.
    if (gapText.length <= 10) return null;
    let entry = entries.get(gapText);
    if (!entry) {
      entry = {
        gapText,
        status: "unanswered",
        content: "",
        followUpQuestion: "",
        followUpQuestions: [],
        supplementId: null,
        jobs: [],
        updatedAt: null,
      };
      entries.set(gapText, entry);
    }
    return entry;
  }

  // 1. Every gap and red flag an evaluation raised, with the roles that raised it.
  for (const evaluation of evaluations) {
    for (const gap of [...(evaluation.gaps ?? []), ...(evaluation.redFlags ?? [])]) {
      const entry = ensure(gap);
      if (!entry) continue;
      const job = jobsById.get(evaluation.jobId);
      if (job && !entry.jobs.some((j) => j.id === job.id)) entry.jobs.push(job);
    }
  }

  // 2. Answers written before evidence went global, so nothing already typed is lost.
  for (const response of getAllJobGapResponses()) {
    const entry = ensure(response.gapText);
    if (!entry) continue;
    const job = jobsById.get(response.jobId);
    if (job && !entry.jobs.some((j) => j.id === job.id)) entry.jobs.push(job);
    // getAllJobGapResponses is ordered newest-first, so the first hit wins.
    if (!entry.content) {
      entry.content = response.polishedResponse.trim() || response.rawResponse.trim();
      entry.status = response.qualityStatus;
      entry.followUpQuestion = response.followUpQuestion;
      entry.followUpQuestions = followUpQuestionsFromJson(response.assessment, response.followUpQuestion, entry.gapText);
      entry.updatedAt = response.updatedAt;
    }
  }

  // 3. The global bank is authoritative — it overwrites any job-level fallback.
  for (const supplement of getProfileSupplements()) {
    if (!supplement.tags.includes(GAP_EVIDENCE_TAG)) continue;
    const taggedGap = supplement.tags.find((tag) => tag !== GAP_EVIDENCE_TAG);
    if (!taggedGap) continue;
    const entry = ensure(taggedGap);
    if (!entry) continue;
    entry.content = supplement.content;
    entry.status = supplement.qualityStatus;
    entry.followUpQuestion = supplement.followUpQuestion;
    entry.followUpQuestions = followUpQuestionsFromJson(supplement.assessment, supplement.followUpQuestion, entry.gapText);
    entry.supplementId = supplement.id;
    entry.updatedAt = supplement.updatedAt;
  }

  const statusRank: Record<GapEvidenceStatus, number> = {
    needs_followup: 0,
    unanswered: 1,
    addressed: 2,
  };

  return Array.from(entries.values()).sort((a, b) => {
    const byStatus = statusRank[a.status] - statusRank[b.status];
    if (byStatus !== 0) return byStatus;
    // Within a status, gaps blocking the most roles come first.
    return b.jobs.length - a.jobs.length;
  });
}

function getProfileSupplementById(id: string): ProfileSupplementRecord | undefined {
  const row = getDatabase()
    .prepare("select * from profile_gap_supplements where id = @id")
    .get({ id }) as ProfileSupplementRow | undefined;
  if (!row) return undefined;
  return {
    id: row.id,
    content: row.content,
    tags: parseJson<string[]>(row.tags_json),
    qualityStatus: normalizeGapQualityStatus(row.quality_status),
    followUpQuestion: row.follow_up_question,
    assessment: parseJson<JsonValue>(row.assessment_json),
    assessedAt: row.assessed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Gap answers for one job, with the global evidence bank filled in behind them.
 *
 * A gap this job raised that the user already answered elsewhere resolves to
 * that saved answer automatically — they wrote it once and should not be asked
 * again.
 *
 * A job-specific answer wins over the bank, so tailoring a gap for one role
 * never leaks to the others. The exception is a job-specific answer still short
 * on detail: a finished bank answer beats an unfinished local one, otherwise
 * completing a gap in the Evidence bank would leave the job page showing the
 * stale draft it was meant to replace.
 */
export function getResolvedJobGapResponses(
  jobId: string,
  gapTexts: string[]
): Record<string, ResolvedGapResponse> {
  const resolved: Record<string, ResolvedGapResponse> = {};

  for (const response of getJobGapResponses(jobId)) {
    resolved[response.gapText] = {
      rawResponse: response.rawResponse,
      polishedResponse: response.polishedResponse,
      qualityStatus: response.qualityStatus,
      followUpQuestion: response.followUpQuestion,
      fromBank: false,
    };
  }

  for (const gapText of gapTexts) {
    const local = resolved[gapText];
    if (local?.qualityStatus === "addressed") continue;

    const supplement = getProfileSupplementById(gapEvidenceId(gapText));
    if (!supplement?.content.trim()) continue;
    if (local && supplement.qualityStatus !== "addressed") continue;

    resolved[gapText] = {
      rawResponse: supplement.content,
      polishedResponse: "",
      qualityStatus: supplement.qualityStatus,
      followUpQuestion: supplement.followUpQuestion,
      fromBank: true,
    };
  }

  return resolved;
}

/**
 * How many roles must raise the same gap before it is worth answering centrally.
 *
 * Evaluators phrase gaps per requisition, so exact-text matching collapses very
 * little and the raw unanswered pile runs to hundreds of one-off sentences.
 * Answering a gap only one role raised belongs on that job page; the bank is for
 * evidence that pays off more than once.
 */
export const RECURRING_GAP_MIN_ROLES = 2;

export function isRecurringGap(entry: GapEvidenceEntry): boolean {
  return entry.jobs.length >= RECURRING_GAP_MIN_ROLES;
}

/** Headline counts for the dashboard card and the evidence bank summary row. */
export function getGapEvidenceCounts(): GapEvidenceCounts {
  const backlog = getGapEvidenceBacklog();
  const unanswered = backlog.filter((entry) => entry.status === "unanswered");
  return {
    needsDetail: backlog.filter((entry) => entry.status === "needs_followup").length,
    recurringUnanswered: unanswered.filter(isRecurringGap).length,
    addressed: backlog.filter((entry) => entry.status === "addressed").length,
    totalUnanswered: unanswered.length,
  };
}

export function getDashboardActionQueue(): ActionQueueData {
  const jobs = getJobs();
  const applications = getApplications();

  const activeStatuses = new Set<string>(activeApplicationStatuses);
  const excludeFromApplyNext = new Set<ApplicationStatus>([
    ...activeApplicationStatuses,
    "Skipped",
    "Rejected",
  ]);

  const activePipelineJobIds = new Set(
    applications.filter((a) => activeStatuses.has(a.status)).map((a) => a.jobId),
  );

  const toApply = jobs
    .filter(
      (j) =>
        (j.recommendation === "Priority apply" || j.recommendation === "Strong apply") &&
        !excludeFromApplyNext.has(j.status as ApplicationStatus) &&
        !activePipelineJobIds.has(j.id),
    )
    .slice(0, 7);

  const recentlyApplied = applications
    .filter((a) => activeStatuses.has(a.status))
    .sort((a, b) => (b.appliedDate ?? "").localeCompare(a.appliedDate ?? ""))
    .slice(0, 7);

  return { toApply, recentlyApplied };
}

export function getJobSourceBreakdown(): { scanned: number; manual: number } {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const recentJobs = getJobs().filter((j) => j.firstSeenDate >= sevenDaysAgo);
  return recentJobs.reduce(
    (acc, j) => {
      if (j.source === "manual") acc.manual++;
      else acc.scanned++;
      return acc;
    },
    { scanned: 0, manual: 0 }
  );
}

// ─── Table saved filter presets (dashboard column filters) ─────────────────

export function getTableSavedFiltersPayload(tableKey: string): string | null {
  const row = getDatabase()
    .prepare("select payload_json from table_saved_filters where table_key = @tableKey")
    .get({ tableKey }) as { payload_json: string } | undefined;
  return row?.payload_json ?? null;
}

export function upsertTableSavedFiltersPayload(tableKey: string, payloadJson: string): void {
  getDatabase()
    .prepare(
      `insert into table_saved_filters (table_key, payload_json, updated_at)
       values (@tableKey, @payloadJson, current_timestamp)
       on conflict(table_key) do update set
         payload_json = excluded.payload_json,
         updated_at = current_timestamp`,
    )
    .run({ tableKey, payloadJson });
}
