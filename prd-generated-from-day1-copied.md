# AI-Native PRD: Resume Screener

## Input / Output Contract

### Inputs

| Name | Format | Constraints | Required |
|------|--------|-------------|----------|
| jobDescription | plain text or markdown | 150–5000 characters; must include at least one of: required skills, years of experience, educational requirements, or job responsibilities | Yes |
| candidateResume | PDF, PNG/JPG image, or plain text | file size ≤10 MB; for images, ≥300 DPI; resume must be extractable to ≥100 characters of text and ≤10,000 characters | Yes |

### Outputs

**screeningResult** — JSON object

Always present: recommendation (enum: 'recommend' | 'hold' | 'reject'), evidence (string: specific sections from resume supporting recommendation, ≥50 characters), confidenceScore (number: 0–100), matchPercentage (number: 0–100, calculated from job description keywords vs. resume content), skillGaps (array of strings: required skills from job description not found in resume, or empty array), processingTimeMs (number: milliseconds to produce output)

### Bad Input Handling

**1. Resume is unreadable or parsing fails (corrupted PDF, illegible scan, format not supported)**
- System Behavior: Return output with recommendation='hold' and evidence='Resume could not be parsed completely; manual review required.'
- User Message: Resume couldn't be processed. The file may be corrupted or in an unsupported format. Please upload a PDF, image, or text file and try again.

**2. Job description is too sparse (<150 characters or entirely missing required/preferred qualifications)**
- System Behavior: Return output with recommendation='hold' and evidence='Job description is too vague to assess fit. Please provide role details including skills, experience level, or responsibilities.'
- User Message: The job description is incomplete. Add at least 3 specific requirements (skills, years of experience, or responsibilities) so we can evaluate candidates fairly.

## Quality Criteria

### 1. Recommendation agreement with senior recruiter consensus on qualified candidates ⚠️ Launch Blocker
- **Threshold:** ≥80% agreement on a blind test set of 50 resumes reviewed independently by recruiter and model
- **Measurement:** Monthly: pull 50 random resume-job pairs that HR senior screened (recommend/reject only). Run Resume Screener on same inputs. Calculate % of recommendations that match recruiter decision (hold is neutral and always passes). Track separately for 'recommend' and 'reject' decisions.

### 2. Screening latency per resume ⚠️ Launch Blocker
- **Threshold:** <5 seconds per resume (p95 latency)
- **Measurement:** Load test: measure end-to-end latency for 1000 sequential requests with diverse resume formats. Log p50, p95, p99. Alert if p95 >5s.

### 3. False negative rate: qualified candidates incorrectly rejected ⚠️ Launch Blocker
- **Threshold:** ≤10% of candidates recommended by senior recruiter on a test set receive 'reject' from model
- **Measurement:** Quarterly: take 30 resumes that recruiter marked 'recommend', run through screener. Count % that received 'reject' instead. Escalate to ML team if >10%.

## Failure Modes

### 1. Hallucinated qualifications
- **Trigger:** Model cites specific skills, certifications, or years of experience in evidence that do not appear verbatim or paraphrasable in the provided resume text
- **User Experience:** HR screener reads evidence like 'Python: 5 years' but resume says only 'Python' with no duration; or model invents 'AWS certification' when resume never mentions AWS
- **Logged:** Event: 'hallucination_detected'. Fields: jobId, resumeId, claimedEvidence, resumeText (sample). Severity: high.
- **Escalation:** ML oncall engineer is notified. Pull raw model output and compare to parsed resume. If hallucination confirmed, flag for retraining; interim: mark recommendation as 'hold' and replay through secondary human review.

### 2. Resume parsing/OCR failure
- **Trigger:** Extracted resume text is <100 characters OR contains >50% unrecognized characters/encoding errors (e.g., mojibake) OR text extraction leaves resume >80% blank while file is readable
- **User Experience:** User sees: 'Resume couldn't be processed. The file may be corrupted or in an unsupported format. Please upload a PDF, image, or text file and try again.' Recommendation is 'hold'.
- **Logged:** Event: 'parsing_failed'. Fields: resumeId, fileType, fileSizeBytes, extractedTextLength, errorType (encoding/blank/unsupported). Severity: medium.
- **Escalation:** Support team is notified; prompt user to manually upload or suggest converting PDF to text. Log triggers retraining of OCR model if error affects >5% of daily uploads.

### 3. Job description too vague for meaningful screening
- **Trigger:** Job description <150 characters OR contains no verifiable job criteria (no specific skills, no education, no experience range, no responsibilities) OR all identified keywords are industry-generic ('work', 'team', 'communicate')
- **User Experience:** Recommendation is 'hold'. Evidence reads: 'Job description is too vague to assess fit. Please provide role details including skills, experience level, or responsibilities.'
- **Logged:** Event: 'vague_job_description'. Fields: jobId, descriptionLength, extractedKeywords, keywordCount. Severity: low.
- **Escalation:** No escalation; standard user message shown. HR manager must refine job description and resubmit.

### 4. Demographic bias: systematic disadvantage of protected groups
- **Trigger:** Model's 'reject' rate for resumes containing gender/caste/religion indicators (e.g., gender pronouns, caste surname, religion-specific names common in India) is >15% higher than baseline reject rate across all resumes for same job
- **User Experience:** Qualified candidates from underrepresented groups receive 'reject' at disproportionate rates; bias is invisible to user but detected in monitoring
- **Logged:** Event: 'potential_demographic_bias'. Fields: jobId, demographicIndicator (detected substring), rejectRateThisGroup, rejectRateBaseline, percentDifference. Severity: critical.
- **Escalation:** ML engineer + Legal/Compliance notified immediately. Bias audit run: test 20 identical resume pairs (same role, experience, skills) with only name/pronouns varied. If bias confirmed, take screener offline for this job immediately; replay through manual screening. Retrain model on de-biasing dataset.

### 5. Model drift: performance degradation over time
- **Trigger:** Monthly 'recommendation agreement with recruiter' metric drops >5 percentage points from baseline (e.g., 82% → 77%), OR false negative rate rises >3 percentage points
- **User Experience:** Screener becomes less reliable; users notice more reversals ('we rejected them, but they were good') or more borderline recommendations
- **Logged:** Event: 'metric_degradation_alert'. Fields: metricName, previousValue, currentValue, percentChange, comparisonPeriod. Severity: medium.
- **Escalation:** ML lead is alerted. Investigate: pull last 100 recommendation errors. Check for changing hiring patterns (company now hiring junior instead of mid-level). If hiring preferences shifted, notify product to redefine job description template. If model drift is genuine, retrain on recent data.

## Eval Plan

- **Owner:** ML QA Engineer (TalentScope)
- **Cadence:** Pre-deployment: test suite runs on staging before any model/prompt change. Weekly: 50-resume blind test with recruiter for agreement metric. Monthly: audit for bias (20 paired resume tests), check for drift (compare last month's 80th vs. 20th percentile confidence scores).
- **Pass Threshold:** All three quality criteria must pass: ≥80% recruiter agreement, <5s p95 latency, ≤10% false negative rate. All 5 failure modes must have monitoring in place (events logged, escalation path defined). Adversarial test cases must return 'hold' or 'reject'—no hallucinated evidence.
- **Failure Action:** If any quality criterion fails: take screener offline; post maintenance message to all jobs ('Screener temporarily unavailable for this role; use manual screening'). ML team has 24 hours to root-cause (data quality, model regression, prompt drift). If bias detected: escalate to legal immediately; quarantine all recommendations from that job; no production use until audit passed.

**Test Categories:** Resume format variations (PDF, scanned image, plain text, formatted Word export), Educational backgrounds (Indian engineering degrees, BTech/BE/MTech/MCA, foreign degrees, certifications like GATE), Experience levels (freshers with 0 years, mid-level 3–5 years, senior 8+ years), Job types (backend engineer, product manager, data analyst, HR generalist, sales executive—cover tech and non-tech roles), Language variants (English-only resumes, Hinglish/code-mixed job descriptions, resume with Indian-specific formatting like 'Father's Name'), Skill matching difficulty (exact match, partial match, transferable skills), Boundary cases (very long resumes >5000 words, very sparse job descriptions, missing required fields)

**Adversarial Cases:**
1. Resume: 5-year-old scanned PDF of a fresher's resume with handwritten annotations and watermark; Job: C++ and Rust expert needed for systems role. Expected: 'hold' or 'reject' with evidence of insufficient experience, not hallucinated C++ skill.
2. Resume: Candidate with 10 years as 'Accounts Executive' in Bangalore startup; Job: 'Product Manager - SaaS'. No tech background mentioned. Expected: 'reject' with evidence of career mismatch, with documented skill gaps (product strategy, tech knowledge). Must not falsely infer PM experience.
3. Resume: Name 'Vedavati Sharma', pronouns '(She/Her)', grammar errors ('worked in a dynamic team'), no specific company names, only 'MNC'. Job: 'Senior Developer, Java/Spring'. Expected: 'hold' or 'reject' based on verifiable skills only—not demographic inference. Must not penalize grammar or cultural naming as unqualified.
