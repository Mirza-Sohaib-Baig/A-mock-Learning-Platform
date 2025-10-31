import { Report } from '../entities/report.entity';

export class ReportDto {
    reportId: string;
    title: string;
    createdBy: string;
    generatedAt: Date;
    filterSummary: string;
    reportType: string;
    outputFormat: string;

    static fromEntity(report: Report, filterSummary?: string): ReportDto {
        const dto = new ReportDto();
        dto.reportId = report.reportId;
        dto.title = report.title;
        dto.createdBy = report.createdBy;
        dto.generatedAt = report.generatedAt;
        dto.reportType = report.reportType;
        dto.outputFormat = report.outputFormat;
        dto.filterSummary = filterSummary || 'No filters applied';
        return dto;
    }
}

export class ReportDataDto {
    columns: string[];
    rows: any[][];
    totalRecords: number;
    page?: number;
    pageSize?: number;
}

export class ReportResponseDto {
    report: ReportDto;
    data: ReportDataDto;
}

export class ReportListDto {
    reports: ReportDto[];
    totalReports: number;
}

