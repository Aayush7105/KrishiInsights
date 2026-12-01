import type { components, paths } from "./schema";

export type Schemas = components["schemas"];

export type ApiPath = {
  [P in keyof paths]: paths[P]["get"] extends { responses: { 200: unknown } } ? P : never;
}[keyof paths];

type GetOperation<P extends ApiPath> = paths[P]["get"];

export type QueryOf<P extends ApiPath> = NonNullable<GetOperation<P>["parameters"]["query"]>;

export type ResponseOf<P extends ApiPath> = GetOperation<P>["responses"][200]["content"]["application/json"];

export type AnnualTrendsParams = QueryOf<"/api/v1/analytics/trends/annual">;
export type SeasonsParams = QueryOf<"/api/v1/analytics/seasons">;
export type CropRankingsParams = QueryOf<"/api/v1/analytics/crops/rankings">;
export type CropPerformanceParams = QueryOf<"/api/v1/analytics/crops/{crop_id}/performance">;
export type StateLeaderboardParams = QueryOf<"/api/v1/analytics/regions/states">;
export type StateDetailParams = QueryOf<"/api/v1/analytics/regions/states/{state_id}">;
export type DistrictsParams = QueryOf<"/api/v1/analytics/regions/districts">;
export type RainfallTrendsParams = QueryOf<"/api/v1/analytics/rainfall/trends">;
export type RainfallRegionsParams = QueryOf<"/api/v1/analytics/rainfall/regions">;
export type RainfallCorrelationsParams = QueryOf<"/api/v1/analytics/rainfall/correlations">;
export type RecordsParams = QueryOf<"/api/v1/agriculture/records">;
export type FiltersParams = QueryOf<"/api/v1/metadata/filters">;

export type OverviewResponse = Schemas["OverviewResponse"];
export type AnnualTrendsResponse = Schemas["AnnualTrendsResponse"];
export type AnnualTrendPoint = Schemas["AnnualTrendPoint"];
export type SeasonResponse = Schemas["SeasonResponse"];
export type SeasonSummary = Schemas["SeasonSummary"];
export type CropRankingsResponse = Schemas["CropRankingsResponse"];
export type CropRankingItem = Schemas["CropRankingItem"];
export type CropPerformanceResponse = Schemas["CropPerformanceResponse"];
export type StateListResponse = Schemas["StateListResponse"];
export type StateRankingItem = Schemas["StateRankingItem"];
export type StateDetailResponse = Schemas["StateDetailResponse"];
export type DistrictListResponse = Schemas["DistrictListResponse"];
export type DistrictRankingItem = Schemas["DistrictRankingItem"];
export type DiversityResponse = Schemas["DiversityResponse"];
export type DiversityItem = Schemas["DiversityItem"];
export type RainfallTrendsResponse = Schemas["RainfallTrendsResponse"];
export type RainfallTrendPoint = Schemas["RainfallTrendPoint"];
export type RainfallRegionsResponse = Schemas["RainfallRegionsResponse"];
export type RainfallRegionItem = Schemas["RainfallRegionItem"];
export type RainfallCorrelationsResponse = Schemas["RainfallCorrelationsResponse"];
export type AgriculturalRecordsResponse = Schemas["AgriculturalRecordsResponse"];
export type AgriculturalRecordItem = Schemas["AgriculturalRecordItem"];
export type MetadataFiltersResponse = Schemas["MetadataFiltersResponse"];
export type PaginationMeta = Schemas["PaginationMeta"];
