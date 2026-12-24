import { createClient } from '@supabase/supabase-js';
import type { SimulationRecord } from '../domain/simulation/record';
import type { Series, SimulationRepository } from './repository';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
/** null when not configured: the app then stays local (IndexedDB). */
export const supabase = url && key ? createClient(url, key) : null;

const ok = <T,>(r: { data: T; error: { message: string } | null }): T => {
  if (r.error) throw new Error(r.error.message);
  return r.data;
};
type Row<T> = { data: T };

export class SupabaseRepository implements SimulationRepository {
  private t = (name: 'series' | 'records') => supabase!.from(name);
  async createSeries(input: Omit<Series, 'id' | 'createdAt'>) {
    const s: Series = { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
    ok(await this.t('series').insert({ id: s.id, data: s }));
    return s;
  }
  async getSeries(id: string) {
    return (ok(await this.t('series').select('data').eq('id', id).maybeSingle()) as Row<Series> | null)?.data;
  }
  async listSeries() {
    return (ok(await this.t('series').select('data').order('data->>createdAt', { ascending: false })) as Row<Series>[]).map((r) => r.data);
  }
  async updateSeries(id: string, patch: Partial<Series>) {
    const current = await this.getSeries(id);
    if (current) ok(await this.t('series').update({ data: { ...current, ...patch } }).eq('id', id));
  }
  archiveSeries(id: string) { return this.updateSeries(id, { archived: true }); }
  async deleteSeries(id: string) { ok(await this.t('series').delete().eq('id', id)); }
  async deleteAllSeries() { ok(await this.t('series').delete().neq('id', '')); }
  async addRecord(seriesId: string, record: SimulationRecord) {
    ok(await this.t('records').insert({ id: crypto.randomUUID(), series_id: seriesId, data: record }));
  }
  async listRecords(seriesId: string) {
    return (ok(await this.t('records').select('data').eq('series_id', seriesId).order('data->>timestamp')) as Row<SimulationRecord>[]).map((r) => r.data);
  }
  async clearRecords(seriesId: string) { ok(await this.t('records').delete().eq('series_id', seriesId)); }
}
