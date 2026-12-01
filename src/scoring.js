// Scoring rules — documented here and in the README. Every rule cites the
// live schema field it reads (spike/evidence/*.schema.json). Only ONE field
// per intent is `scored` (on-chain verifiable); the rest is miner prose and is
// cited in the memo as a CLAIM, not a verified fact.
//
// Verdicts: LIST / REVIEW / REJECT.
//   REJECT — hard fail, never listable:
//     R1  SECURITY_REVIEW verdict == "Insecure"                       (processed enum)
//     R2  SANCTIONS_SCREENING matched == true                        (scored bool)
//   REVIEW — risk or uncertainty; a human must decide:
//     V1  SECURITY_REVIEW vulnerability_count > 0                    (scored number)
//     V2  SOCIAL_BOT_DETECTION verdict == "bot" | "likely_bot"      (processed enum)
//     V3  SOCIAL_BOT_DETECTION verdict == "inconclusive"             (uncertain evidence)
//     V4  CODE_REVIEW verdict == "Request changes" | "Comment"       (processed enum)
//     V5  Any intent errored / timed out / returned no scored field  (incomplete evidence)
//     V6  Any other conflicting or uncertain evidence
//   LIST — only when ALL of these hold:
//     security verdict == "Secure" AND vulnerability_count == 0
//     AND sanctions matched == false
//     AND social verdict == "human" | "likely_human"
//     AND code verdict == "Approve"
//     AND on-chain metric returned a scored balance_gwei
//     AND no intent errored.
//   The SMART_CONTRACT_AUDIT_GENERAL second opinion is query-only with no
//   schema: it is QUOTED in the memo and NEVER parsed or scored.

export function score(results) {
  const findings = [];
  const byIntent = Object.fromEntries(results.map((r) => [r.intent, r]));

  const add = (rule, level, intent, message, evidence) => {
    findings.push({ rule, level, intent, message, evidence });
  };

  const sec = byIntent.SECURITY_REVIEW_GENERAL;
  const sanc = byIntent.SANCTIONS_SCREENING_MATCH_GENERAL;
  const social = byIntent.SOCIAL_BOT_DETECTION_GENERAL;
  const code = byIntent.CODE_REVIEW_GENERAL;
  const onchain = byIntent.ONCHAIN_METRIC_VERIFY_GENERAL;
  const audit = byIntent.SMART_CONTRACT_AUDIT_GENERAL;

  // V5 — incomplete evidence first: an error anywhere blocks LIST.
  for (const r of results) {
    if (r.error || r.httpStatus !== 200) {
      add("V5", "REVIEW", r.intent, `Intent failed (${r.error || `HTTP ${r.httpStatus}`}); evidence incomplete.`, r.signalHash);
    }
  }

  // Live responses nest the scored fields under body.result; mock fixtures
  // put them on body directly. Unwrap once per intent.
  const res = (r) => (r?.body?.result && typeof r.body.result === "object" ? r.body.result : r?.body);

  // R1 / V1 — security review.
  if (sec && !sec.error && sec.body) {
    const verdict = res(sec).verdict;
    const count = res(sec).vulnerability_count;
    if (verdict === "Insecure") {
      add("R1", "REJECT", sec.intent, `Security review verdict is Insecure (vulnerability_count=${count ?? "?"}).`, sec.signalHash);
    } else if (typeof count === "number" && count > 0) {
      add("V1", "REVIEW", sec.intent, `Security review reports ${count} vulnerabilities (verdict=${verdict}).`, sec.signalHash);
    } else if (verdict === "Needs changes") {
      add("V1", "REVIEW", sec.intent, `Security review verdict is Needs changes.`, sec.signalHash);
    } else if (verdict === "Secure" && count === 0) {
      add("OK", "PASS", sec.intent, `Security review: Secure, 0 vulnerabilities.`, sec.signalHash);
    } else {
      add("V6", "REVIEW", sec.intent, `Security review returned an unrecognised verdict (${JSON.stringify(verdict)}).`, sec.signalHash);
    }
  }

  // R2 — sanctions.
  if (sanc && !sanc.error && sanc.body) {
    if (res(sanc).matched === true) {
      add("R2", "REJECT", sanc.intent, `Sanctions screening matched=true (match_score=${res(sanc).match_score ?? "?"}).`, sanc.signalHash);
    } else if (res(sanc).matched === false) {
      add("OK", "PASS", sanc.intent, `Sanctions screening: no match (match_score=${res(sanc).match_score ?? "?"}).`, sanc.signalHash);
    } else {
      add("V6", "REVIEW", sanc.intent, `Sanctions screening returned no clear matched value.`, sanc.signalHash);
    }
  }

  // V2 / V3 — social bot detection.
  if (social && !social.error && social.body) {
    const v = res(social).verdict;
    if (v === "bot" || v === "likely_bot") {
      add("V2", "REVIEW", social.intent, `Social account verdict is ${v} (bot_score=${res(social).bot_score ?? "?"}).`, social.signalHash);
    } else if (v === "inconclusive") {
      add("V3", "REVIEW", social.intent, `Social account verdict is inconclusive; contributor authenticity cannot be confirmed.`, social.signalHash);
    } else if (v === "human" || v === "likely_human") {
      add("OK", "PASS", social.intent, `Social account verdict is ${v}.`, social.signalHash);
    } else {
      add("V6", "REVIEW", social.intent, `Social bot detection returned an unrecognised verdict (${JSON.stringify(v)}).`, social.signalHash);
    }
  }

  // V4 — code review.
  if (code && !code.error && code.body) {
    const v = res(code).verdict;
    if (v === "Request changes") {
      add("V4", "REVIEW", code.intent, `Code review verdict is Request changes.`, code.signalHash);
    } else if (v === "Comment") {
      add("V4", "REVIEW", code.intent, `Code review verdict is Comment (not an approval).`, code.signalHash);
    } else if (v === "Approve") {
      add("OK", "PASS", code.intent, `Code review: Approve.`, code.signalHash);
    } else {
      add("V6", "REVIEW", code.intent, `Code review returned an unrecognised verdict (${JSON.stringify(v)}).`, code.signalHash);
    }
  }

  // On-chain metric: scored balance_gwei must be present for a LIST.
  if (onchain && !onchain.error && onchain.body) {
    if (typeof res(onchain).balance_gwei === "number") {
      add("OK", "PASS", onchain.intent, `On-chain balance verified at block ${res(onchain).block}: ${res(onchain).balance_gwei} gwei (scored field).`, onchain.signalHash);
    } else {
      add("V5", "REVIEW", onchain.intent, `On-chain metric returned no scored balance_gwei.`, onchain.signalHash);
    }
  }

  // Audit second opinion: quoted, never scored. Recorded as informational only.
  if (audit && !audit.error && audit.body) {
    const text = audit.body.result || audit.body.summary || JSON.stringify(audit.body);
    add("INFO", "INFO", audit.intent, `Second opinion (quoted, not scored): ${String(text).slice(0, 500)}`, audit.signalHash);
  }

  const hasReject = findings.some((f) => f.level === "REJECT");
  const hasReview = findings.some((f) => f.level === "REVIEW");
  const verdict = hasReject ? "REJECT" : hasReview ? "REVIEW" : "LIST";
  return { verdict, findings };
}
