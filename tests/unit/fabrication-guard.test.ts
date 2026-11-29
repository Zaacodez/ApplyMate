import { describe, expect, it } from 'vitest';
import { detectFabricatedTokens } from '@/lib/scoring/fabrication-guard';

describe('Anti-Fabrication Guard', () => {
  const sourceResume = `
    Nadia Kusuma - Frontend Engineer at PayFlow ID (2022 - Present).
    Built Next.js and TypeScript checkout flows serving 180k monthly active users.
    Improved Largest Contentful Paint from 3.4s to 1.6s using React Server Components.
    Skills: TypeScript, React, Next.js, Tailwind CSS, PostgreSQL, Playwright.
  `;

  it('passes truthful rewrites that only improve phrasing of existing skills and metrics', () => {
    const rewrite =
      'Engineered high-traffic Next.js and TypeScript checkout experiences for 180k monthly active users, cutting Largest Contentful Paint from 3.4s to 1.6s.';
    const result = detectFabricatedTokens(sourceResume, rewrite);
    expect(result.hasPotentialFabrication).toBe(false);
    expect(result.flaggedTokens).toEqual([]);
    expect(result.flaggedMetrics).toEqual([]);
  });

  it('flags fabricated technologies and certifications absent from source resume', () => {
    const rewrite =
      'Architected Kubernetes clusters on AWS with OpenTelemetry tracing and Terraform modules.';
    const result = detectFabricatedTokens(sourceResume, rewrite);
    expect(result.hasPotentialFabrication).toBe(true);
    expect(result.flaggedTokens).toEqual(
      expect.arrayContaining(['kubernetes', 'aws', 'opentelemetry', 'terraform'])
    );
  });

  it('flags newly invented numerical percentages or dollar figures', () => {
    const rewrite = 'Increased merchant conversion rate by 45% and generated $2M in new revenue.';
    const result = detectFabricatedTokens(sourceResume, rewrite);
    expect(result.hasPotentialFabrication).toBe(true);
    expect(result.flaggedMetrics).toEqual(expect.arrayContaining(['45%', '$2m']));
  });
});
