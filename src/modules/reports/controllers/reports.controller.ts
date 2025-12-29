import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator';
import {
  REPORT_PERMISSIONS,
  SYSTEM_PERMISSIONS,
} from '../../../common/constants/permissions.constants';
import { ReportsService } from '../services/reports.service';
import { GenerateReportDto } from '../dto/report-filters.dto';
import {
  ReportResponseDto,
  ReportListDto,
  ReportDataDto,
} from '../dto/report-response.dto';

@Controller('reports')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post('generate')
  @RequirePermissions(
    REPORT_PERMISSIONS.REPORT_CREATE,
    SYSTEM_PERMISSIONS.SUPERADMIN,
  )
  async generateReport(
    @Body() dto: GenerateReportDto,
    @Request() req,
  ): Promise<ReportResponseDto> {
    return this.reportsService.generateReport(dto, req.user.userId, req.user);
  }

  @Get()
  @RequirePermissions(
    REPORT_PERMISSIONS.REPORT_VIEW,
    SYSTEM_PERMISSIONS.SUPERADMIN,
  )
  async listReports(@Request() req): Promise<ReportListDto> {
    return this.reportsService.listReports(req.user.userId, req.user);
  }

  @Get(':reportId')
  @RequirePermissions(
    REPORT_PERMISSIONS.REPORT_VIEW,
    SYSTEM_PERMISSIONS.SUPERADMIN,
  )
  async getReport(
    @Param('reportId') reportId: string,
    @Request() req,
  ): Promise<ReportResponseDto> {
    return this.reportsService.getReportById(
      reportId,
      req.user.userId,
      req.user,
    );
  }

  @Get(':reportId/data')
  @RequirePermissions(
    REPORT_PERMISSIONS.REPORT_VIEW,
    SYSTEM_PERMISSIONS.SUPERADMIN,
  )
  async getReportData(
    @Param('reportId') reportId: string,
    @Request() req,
  ): Promise<ReportDataDto> {
    const result = await this.reportsService.getReportById(
      reportId,
      req.user.userId,
      req.user,
    );
    return result.data;
  }

  @Delete(':reportId')
  @RequirePermissions(
    REPORT_PERMISSIONS.REPORT_DELETE,
    SYSTEM_PERMISSIONS.SUPERADMIN,
  )
  async deleteReport(
    @Param('reportId') reportId: string,
    @Request() req,
  ): Promise<{ message: string }> {
    await this.reportsService.deleteReport(reportId, req.user.userId, req.user);
    return { message: 'Report deleted successfully' };
  }
}
