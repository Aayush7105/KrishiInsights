import "server-only";
import { apiGet } from "./client";
import type {
  AnnualTrendsParams,
  CropPerformanceParams,
  CropRankingsParams,
  DistrictsParams,
  FiltersParams,
  RainfallCorrelationsParams,
  RainfallRegionsParams,
  RainfallTrendsParams,
  RecordsParams,
  SeasonsParams,
  StateDetailParams,
  StateLeaderboardParams,
} from "./types";

export function getOverview() {
  return apiGet("/api/v1/analytics/overview");
}

export function getAnnualTrends(query: AnnualTrendsParams = {}) {
  return apiGet("/api/v1/analytics/trends/annual", { query });
}

export function getSeasons(query: SeasonsParams = {}) {
  return apiGet("/api/v1/analytics/seasons", { query });
}

export function getCropRankings(query: CropRankingsParams = {}) {
  return apiGet("/api/v1/analytics/crops/rankings", { query });
}

export function getCropPerformance(cropId: number, query: CropPerformanceParams = {}) {
  return apiGet("/api/v1/analytics/crops/{crop_id}/performance", { path: { crop_id: cropId }, query });
}

export function getStateLeaderboard(query: StateLeaderboardParams = {}) {
  return apiGet("/api/v1/analytics/regions/states", { query });
}

export function getStateDetail(stateId: number, query: StateDetailParams = {}) {
  return apiGet("/api/v1/analytics/regions/states/{state_id}", { path: { state_id: stateId }, query });
}

export function getDistricts(query: DistrictsParams = {}) {
  return apiGet("/api/v1/analytics/regions/districts", { query });
}

export function getDiversity() {
  return apiGet("/api/v1/analytics/regions/diversity");
}

export function getRainfallTrends(query: RainfallTrendsParams = {}) {
  return apiGet("/api/v1/analytics/rainfall/trends", { query });
}

export function getRainfallRegions(query: RainfallRegionsParams = {}) {
  return apiGet("/api/v1/analytics/rainfall/regions", { query });
}

export function getRainfallCorrelations(query: RainfallCorrelationsParams = {}) {
  return apiGet("/api/v1/analytics/rainfall/correlations", { query });
}

export function getRecords(query: RecordsParams = {}) {
  return apiGet("/api/v1/agriculture/records", { query });
}

export function getFilters(query: FiltersParams = {}) {
  return apiGet("/api/v1/metadata/filters", { query });
}
