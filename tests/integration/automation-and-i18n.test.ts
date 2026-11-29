import { describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  buildIdempotencyKey,
  dispatchAutomationEvent
} from '@/services/automation.service';

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) => {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      return collectKeys(v as Record<string, unknown>, full);
    }
    return [full];
  });
}

describe('Localization Parity, Database RLS Coverage & Smart Automation', () => {
  it('maintains 100% translation key parity between English and Bahasa Indonesia', () => {
    const en = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'messages/en.json'), 'utf8')
    );
    const id = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'messages/id.json'), 'utf8')
    );

    const enKeys = collectKeys(en).sort();
    const idKeys = collectKeys(id).sort();
    expect(idKeys).toEqual(enKeys);
  });

  it('enables Row-Level Security on every single table defined in migration 0001', () => {
    const schemaSql = fs.readFileSync(
      path.resolve(process.cwd(), 'supabase/migrations/0001_initial_schema.sql'),
      'utf8'
    );
    const rlsSql = fs.readFileSync(
      path.resolve(process.cwd(), 'supabase/migrations/0002_rls_policies.sql'),
      'utf8'
    );

    const createdTables = [...schemaSql.matchAll(/CREATE TABLE public\.([a-z0-9_]+)/gi)].map(
      (m) => m[1]!
    );
    expect(createdTables.length).toBe(21);

    for (const tbl of createdTables) {
      expect(rlsSql).toContain(`ALTER TABLE public.${tbl} ENABLE ROW LEVEL SECURITY;`);
    }
  });

  it('builds deterministic idempotency keys and skips disabled automation rules', async () => {
    expect(
      buildIdempotencyKey('resume.uploaded', 'run_resume_analysis', 'ver-123')
    ).toBe('resume.uploaded:run_resume_analysis:ver-123');

    const mockSupabase = {
      from: vi.fn(() => ({
        select: () => ({
          eq: () => ({
            eq: () => ({
              eq: () => ({
                maybeSingle: async () => ({ data: { id: 'rule-1', is_enabled: false } })
              })
            })
          })
        })
      }))
    } as unknown as SupabaseClient;

    const result = await dispatchAutomationEvent({
      supabase: mockSupabase,
      userId: 'user-1',
      triggerEvent: 'resume.uploaded',
      actionType: 'run_resume_analysis',
      entityId: 'ver-123'
    });

    expect(result).toEqual({ executed: false, skippedReason: 'rule_disabled' });
  });
});
