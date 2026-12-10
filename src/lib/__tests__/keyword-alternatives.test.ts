import { describe, expect, it } from "vitest";
import { keywordAlternatives, keywordForWriter, presentWording } from "@/lib/documents/keyword-coverage";
import { buildKeywordStrategyBlock } from "@/lib/documents/llm-tailorer";
import { describeTopKeywords } from "@/lib/documents/resume-generator";
import { lintPart } from "@/lib/documents/resume-lint";
import type { ResumeTemplateInput } from "@/lib/documents/resume-template";
import type { JobKeywordSignal } from "@/lib/db/types";

const signal = (keyword: string): JobKeywordSignal => ({
  keyword,
  priority: "required",
  category: "methodology",
  source: "responsibility",
  rationale: "named in the posting",
});

describe("either/or job keywords", () => {
  it("splits a posting's choice into the phrases it stands for", () => {
    // Real phrases from postings the writer pasted in whole.
    expect(keywordAlternatives("Interaction or product design experience"))
      .toEqual(["Interaction design experience", "product design experience"]);
    expect(keywordAlternatives("B2B or enterprise SaaS")).toEqual(["B2B SaaS", "enterprise SaaS"]);
    expect(keywordAlternatives("executive or C-suite stakeholders"))
      .toEqual(["executive stakeholders", "C-suite stakeholders"]);
  });

  it("leaves alternatives that share no tail as written", () => {
    expect(keywordAlternatives("Design Lead or Head of Design")).toEqual(["Design Lead", "Head of Design"]);
    expect(keywordAlternatives("Figma or Sketch")).toEqual(["Figma", "Sketch"]);
    expect(keywordAlternatives("Bachelor's degree in Marketing or a related field"))
      .toEqual(["Bachelor's degree in Marketing", "a related field"]);
  });

  it("leaves a plain phrase alone, including words that merely contain 'or'", () => {
    expect(keywordAlternatives("design systems")).toEqual(["design systems"]);
    expect(keywordAlternatives("information architecture for orders")).toEqual(["information architecture for orders"]);
    expect(keywordForWriter("design systems")).toBe("design systems");
  });

  it("shows the writer separate choices and tells it not to copy the 'or'", () => {
    const shown = keywordForWriter("Interaction or product design experience");
    expect(shown).toContain("Interaction design experience / product design experience");
    expect(shown).toMatch(/never the posting's "or" wording/);
  });

  it("never lists the raw either/or phrase in the writer's keyword strategy", () => {
    const keyword = "Interaction or product design experience";
    const block = buildKeywordStrategyBlock([signal(keyword)], [keyword], [keyword]);
    expect(block).toContain("product design experience");
    expect(block).not.toContain(`- ${keyword} [`);
  });

  it("asks the writer to keep the alternative the text has, not the whole choice", () => {
    const text = "Led product design experience work across 800+ properties.";
    expect(presentWording(text, "Interaction or product design experience")).toBe("product design experience");
    expect(presentWording(text, "design systems")).toBe("design systems");
  });

  it("flags a line that pastes the posting's either/or wording", () => {
    const issues = lintPart(
      "role",
      ["Applied Interaction or product design experience to architect multi-brand UX patterns."],
      ["Interaction or product design experience"]
    );
    expect(issues.map((issue) => issue.rule)).toEqual(["copied-or-phrase"]);
    expect(issues[0].message).toContain('"product design experience"');
    expect(lintPart(
      "role",
      ["Architected multi-brand UX patterns, drawing on product design experience."],
      ["Interaction or product design experience"]
    ).map((issue) => issue.rule)).not.toContain("copied-or-phrase");
  });
});

const resume = (summary: string, skills: string[] = []): ResumeTemplateInput => ({
  name: "Test Candidate",
  headline: "Product Design Leader",
  contactItems: [],
  title: "",
  summary,
  impactHeading: "Impact",
  impactItems: [],
  experienceHeading: "Experience",
  experience: [],
  skillsHeading: "Skills",
  skills,
  recognitionHeading: "Recognition",
  recognition: [],
  extraSections: [],
  education: [],
});

describe("what the tailoring plan says about keywords", () => {
  it("reports only what the finished resume shows: added, already there, or missing", () => {
    // The old line listed the posting's top keywords as "inserted" whatever the writer did;
    // in real resumes two to seven of the eight were in none of them.
    const source = resume("Design leader who builds design systems.");
    const draft = resume("Design leader who builds design systems and runs usability testing.");
    const lines = describeTopKeywords(
      [signal("usability testing"), signal("design systems"), signal("conversion optimization")],
      source,
      draft
    );
    expect(lines).toEqual([
      "Top job keywords added: usability testing.",
      "Top job keywords already in the base resume: design systems.",
      "Top job keywords not in this resume: conversion optimization.",
    ]);
  });

  it("never says a keyword was added when the run changed nothing", () => {
    const same = resume("Design leader who builds design systems.");
    const lines = describeTopKeywords([signal("design systems"), signal("research agenda")], same, same);
    expect(lines.join(" ")).not.toMatch(/added/);
    expect(lines).toContain("Top job keywords not in this resume: research agenda.");
  });

  it("says so when the posting gave no keywords", () => {
    const same = resume("Design leader.");
    expect(describeTopKeywords([], same, same)).toEqual(["Top job keywords: none captured."]);
  });
});
