import { mockHighRiskResult, mockMediumRiskResult, mockLowRiskResult, AnalysisResult } from '../mocks/analysisResult';
import { historyData } from '../mocks/historyData';
import { dashboardStats, recentActivity } from '../mocks/dashboardStats';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const mockResults = [mockHighRiskResult, mockMediumRiskResult, mockLowRiskResult];

export const analyzeContent = async (_input: string, _type: string): Promise<AnalysisResult> => {
  await delay(3000);
  const randomIndex = Math.floor(Math.random() * mockResults.length);
  return {
    ...mockResults[randomIndex],
    id: `result-${Date.now()}`,
    timestamp: new Date().toISOString(),
  };
};

export const getHistory = async (): Promise<AnalysisResult[]> => {
  await delay(500);
  return historyData;
};

export const getDashboardStats = async () => {
  await delay(300);
  return dashboardStats;
};

export const getRecentActivity = async () => {
  await delay(300);
  return recentActivity;
};
