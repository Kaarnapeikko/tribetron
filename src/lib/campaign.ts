import { campaignSchema, scenarioSchema } from './schemas';
import type { CampaignData } from './schemas';
import type { Campaign as CampaignInterface, Scenario } from './types';

export type FetchFn = (url: string) => Promise<Pick<Response, 'ok' | 'status' | 'json'>>;

export function campaignProgress(scenarios: readonly string[], current: string): number {
  if (scenarios.length < 1) return 0;
  const index = scenarios.indexOf(current);
  return index < 0 ? 0 : index / scenarios.length;
}

export class Campaign implements CampaignInterface {
  scenarios: string[] = [];
  currentScenario = '';
  loaded?: boolean;
  loadedScenario?: Scenario;

  constructor(data?: CampaignData) {
    if (data) {
      this.scenarios = data.scenarios;
      this.currentScenario = this.scenarios[0];
    }
  }

  advanceCampaign(): void {
    const index = this.scenarios.indexOf(this.currentScenario);
    if (index + 1 >= this.scenarios.length) throw new Error('Campaign over');
    this.currentScenario = this.scenarios[index + 1];
  }

  /** Fraction (0 to 1) of the scenarios already passed, so the current scenario counts as not yet done. */
  progress(): number {
    return campaignProgress(this.scenarios, this.currentScenario);
  }

  isCompleted(): boolean {
    return this.scenarios.indexOf(this.currentScenario) + 1 >= this.scenarios.length;
  }
}

let campaign: Campaign | undefined;

function resourceUrl(name: string, baseUrl?: string): string {
  return `${baseUrl ?? import.meta.env.BASE_URL}res/${name}.json`;
}

async function fetchJson(url: string, fetchFn?: FetchFn): Promise<unknown> {
  const response = await (fetchFn ?? fetch)(url);
  if (!response.ok) throw new Error(`Failed to load ${url}: ${response.status}`);
  return response.json();
}

export async function fetchCampaign(baseUrl?: string, fetchFn?: FetchFn): Promise<CampaignData> {
  return campaignSchema.parse(await fetchJson(resourceUrl('campaign', baseUrl), fetchFn));
}

export async function fetchScenario(
  name: string,
  baseUrl?: string,
  fetchFn?: FetchFn,
): Promise<Scenario> {
  return scenarioSchema.parse(await fetchJson(resourceUrl(name, baseUrl), fetchFn)) as Scenario;
}

export function createCampaign(data: CampaignData): Campaign {
  campaign = new Campaign(data);
  return campaign;
}

export function getCampaign(): Campaign | undefined {
  return campaign;
}

export function setLoadedScenario(scenario: Scenario): void {
  if (campaign) campaign.loadedScenario = scenario;
}

export function reset(): void {
  campaign = undefined;
}

export function loadCampaign(saved: { scenarios: string[]; currentScenario: string }): Campaign {
  campaign = new Campaign();
  campaign.scenarios = saved.scenarios;
  campaign.currentScenario = saved.currentScenario;
  campaign.loaded = true;
  return campaign;
}
