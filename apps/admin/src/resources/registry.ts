import { archive, letters, messages, tasks } from '@/modules/admin';
import { albums, mediaCategories, news, pages, publications } from '@/modules/content';
import { budgets, expenses, financeCategories, revenues } from '@/modules/finance';
import { deadlines, decisions, indicators, meetings, policies } from '@/modules/governance';
import {
  beneficiaries,
  benefitRecords,
  foodDistributions,
  foodReceipts,
  foodSources,
  initiatives,
  volunteerParticipations,
  volunteers,
} from '@/modules/operations';
import { agreements, correspondence, partners, partnershipRequests } from '@/modules/partners';
import type { ResourceConfig } from './types';

export const RESOURCES: ResourceConfig[] = [
  initiatives,
  foodReceipts,
  foodDistributions,
  foodSources,
  beneficiaries,
  benefitRecords,
  volunteers,
  volunteerParticipations,
  partners,
  agreements,
  correspondence,
  partnershipRequests,
  revenues,
  expenses,
  budgets,
  financeCategories,
  meetings,
  decisions,
  policies,
  indicators,
  deadlines,
  tasks,
  letters,
  archive,
  messages,
  news,
  pages,
  publications,
  albums,
  mediaCategories,
];

export const RESOURCE_BY_KEY = new Map(RESOURCES.map((r) => [r.key, r]));
export const RESOURCE_BY_TABLE = new Map(RESOURCES.map((r) => [r.table as string, r]));
